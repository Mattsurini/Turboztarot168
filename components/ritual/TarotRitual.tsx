"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DECK } from "@/lib/tarot/deck/index.ts";
import { SPREADS, type SpreadId } from "@/lib/tarot/spread.ts";
import { shuffle } from "@/lib/tarot/shuffle.ts";
import { fanLayout, rowSlot } from "./fan";

type Stage = "shuffle" | "cut" | "fan" | "picking" | "posting";
// Cards stay face-down for the whole ceremony — reveal happens on the result page.
type Picked = { slug: string; name: string };

const EASE = [0.22, 1, 0.36, 1] as const;

/**
 * The ceremony between the form and /api/reading: shuffle (user-driven, repeat
 * until satisfied) -> one cut -> 78-card half-circle fan -> 2-tap picks. The
 * picked slugs (in place order) are sent to the server, which builds the
 * reading from exactly those cards; orientation is derived server-side from the
 * reading id so a re-render reproduces the same reading.
 */
export default function TarotRitual({
  spread,
  category,
  question,
  onExit,
}: {
  spread: SpreadId;
  category: string;
  question: string;
  onExit: () => void;
}) {
  const router = useRouter();
  const reduced = useReducedMotion() === true;
  const stageRef = useRef<HTMLDivElement>(null);
  const postingRef = useRef(false);
  const count = SPREADS[spread].count;
  const [stage, setStage] = useState<Stage>("shuffle");
  const [width, setWidth] = useState(0);
  const [shuffles, setShuffles] = useState(0);
  const [cut, setCut] = useState(false);
  const [picked, setPicked] = useState<Picked[]>([]);
  const [held, setHeld] = useState<{ slug: string; name: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const measure = () => setWidth(window.innerWidth);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  // On desktop the fan arc can sit below the fold after the cut; bring it into view.
  useEffect(() => {
    if (stage === "fan" && !reduced) stageRef.current?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [stage, reduced]);

  // True random: every back is shuffled with the browser CSPRNG before any pick.
  const backPool = useMemo(() => {
    const buf = new Uint32Array(1);
    const random = () => crypto.getRandomValues(buf)[0] / 4294967296;
    return shuffle(DECK.map((c) => ({ slug: c.slug, name: c.name })), random);
  }, []);
  const layers = useMemo(() => (width ? fanLayout(width, backPool.length) : []), [width, backPool]);

  const postIdRef = useRef("");
  const [postSlugs, setPostSlugs] = useState<string[]>([]);

  async function post(slugs: string[], retry = false) {
    if (postingRef.current && !retry) return;
    postingRef.current = true;
    setStage("posting");
    setBusy(true);
    setError("");
    const id =
      retry && postIdRef.current
        ? postIdRef.current
        : globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    postIdRef.current = id;
    setPostSlugs(slugs);
    try {
      const res = await fetch("/api/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, spread, category, question: question.trim(), picks: slugs }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(
          data.error === "quota"
            ? "วันนี้ใช้ครบ 3 ครั้งแล้ว พรุ่งนี้รีเซ็ตใหม่ตอนเที่ยงคืน (เวลาไทย)"
            : data.error === "rate"
              ? "กดเร็วเกินไปนิด รอสักครู่แล้วลองอีกครั้ง"
              : "ระบบขัดข้องชั่วคราว ยังไม่ถูกหักโควตาของคุณ"
        );
        postingRef.current = false;
        setBusy(false);
        setStage("fan");
        return;
      }
      router.push(`/free/result/${id}`);
    } catch {
      setError("เชื่อมต่อไม่ได้ ลองอีกครั้ง");
      postingRef.current = false;
      setBusy(false);
      setStage("fan");
    }
  }

  function tapFanCard(card: { slug: string; name: string }, disabled: boolean) {
    if (disabled || busy || held || picked.length >= count) return;
    if (stage !== "fan" && stage !== "picking") return;
    setStage("picking");
    setHeld({ slug: card.slug, name: card.name });
  }

  function placeHeld() {
    if (!held || postingRef.current || picked.length >= count) return;
    const next = [...picked, held];
    setPicked(next);
    setHeld(null);
    if (next.length === count) void post(next.map((p) => p.slug));
  }

  const hint =
    stage === "shuffle"
      ? "กดสับไพ่จนพอใจ แล้วกดตัดไพ่"
      : stage === "cut"
        ? "กดที่กองไพ่เพื่อตัด"
        : stage === "fan" || stage === "picking"
          ? `แตะเลือกไพ่ ${picked.length + 1}/${count} — แตะอีกครั้งเพื่อวางลงตำแหน่ง`
          : "AI กำลังอ่านไพ่… อาจใช้เวลาสักครู่ กรุณาอย่ารีเฟรชหน้า";

  return (
    <div className={`taro-ritual taro-ritual--${stage}`}>
      <p className="taro-ritual__hint" aria-live="polite">
        {error ? (
          " "
        ) : (
          <>
            {stage === "posting" && <span className="taro-spinner" aria-hidden="true" />}
            {hint}
          </>
        )}
      </p>
      <p className="taro-fairness">สุ่มจริงทุกใบ · ไม่คัดเฉพาะไพ่ดี</p>

      <div className="taro-ritual__stage" ref={stageRef}>
        {stage === "shuffle" && (
          <ShuffleDeck shuffles={shuffles} reduced={reduced} onShuffle={() => setShuffles((n) => n + 1)} />
        )}
        {(stage === "cut" || stage === "fan" || stage === "picking" || stage === "posting") && (
          <CutDeck
            cut={cut}
            reduced={reduced}
            onCut={() => {
              setCut(true);
              setStage("fan");
            }}
            showCutStack={stage === "cut"}
          >
            {stage !== "cut" && width > 0 && (
              <div className="taro-fan" role="group" aria-label={`เลือกไพ่ ${count} ใบ`}>
                {layers.map((layer, l) => (
                  <div key={l} className="taro-fan__layer" style={{ transform: `translateY(${-layer.pivotLift}px)` }}>
                    {layer.cards.map((pos, i) => {
                      const card = backPool[l * layer.count + i];
                      const isPicked = picked.some((p) => p.slug === card.slug);
                      const isHeld = held?.slug === card.slug;
                      const off = isPicked || isHeld;
                      return (
                        <button
                          key={card.slug}
                          type="button"
                          className={`taro-fan__card ${off ? "is-off" : ""}`}
                          style={{
                            transform: `translate(${pos.x}px, ${pos.y}px) rotate(${pos.rotate}deg)`,
                            zIndex: l * 100 + 10,
                          }}
                          disabled={off || stage === "posting"}
                          onClick={() => tapFanCard(card, off)}
                          aria-label={`ไพ่หลังที่ ${l * layer.count + i + 1}`}
                        >
                          <CardBack />
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </CutDeck>
        )}

        {/* picked row */}
        <div className="taro-ritual__row" style={{ height: 96 }}>
          {width > 0 &&
            picked.map((c, i) => {
              const s = rowSlot(i, count, width);
              return (
                <motion.figure
                  key={`${c.slug}-${i}`}
                  className="taro-ritual__pick"
                  initial={reduced ? { opacity: 0 } : { y: 140, opacity: 0, scale: 0.6 }}
                  animate={{ x: s.x, y: s.y, opacity: 1, scale: 1 }}
                  transition={reduced ? { duration: 0 } : { duration: 0.5, ease: EASE }}
                >
                  <div className="taro-ritual__pickcard">
                    <CardBack />
                  </div>
                  <figcaption>{SPREADS[spread].positions[i]?.title ?? ""}</figcaption>
                </motion.figure>
              );
            })}
        </div>

        {/* held card centre */}
        <AnimatePresence>
          {held && stage === "picking" && (
            <motion.button
              type="button"
              className="taro-ritual__held"
              initial={reduced ? { opacity: 0, x: "-50%", y: "-50%" } : { y: "-20%", opacity: 0, scale: 0.8, x: "-50%" }}
              animate={{ x: "-50%", y: "-50%", opacity: 1, scale: 1 }}
              exit={reduced ? { opacity: 0, x: "-50%", y: "-50%" } : { y: "-60%", opacity: 0, scale: 0.6, x: "-50%" }}
              transition={{ duration: reduced ? 0 : 0.45, ease: EASE }}
              onClick={placeHeld}
              aria-label={`วางไพ่ลงตำแหน่ง ${picked.length + 1}`}
            >
              <div className="taro-ritual__pickcard">
                <CardBack />
              </div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {error && (
        <div className="taro-error" role="alert">
          <p>{error}</p>
          {postSlugs.length > 0 && (
            <button
              type="button"
              className="btn btn--gold"
              disabled={busy}
              onClick={() => void post(postSlugs, true)}
            >
              ลองส่งอีกครั้ง
            </button>
          )}
        </div>
      )}

      <div className="taro-ritual__acts">
        {stage === "shuffle" && (
          <>
            <button className="btn btn--gold" onClick={() => setShuffles((n) => n + 1)}>
              สับไพ่
            </button>
            <button className="btn" disabled={shuffles === 0} onClick={() => setStage("cut")}>
              ตัดไพ่
            </button>
          </>
        )}
        {stage === "cut" && (
          <button className="btn btn--gold" onClick={() => { setCut(true); setStage("fan"); }}>
            ตัดกอง
          </button>
        )}
        {(stage === "fan" || stage === "picking" || stage === "posting") && (
          <button className="btn" onClick={onExit} disabled={busy}>
            กลับไปเลือกใหม่
          </button>
        )}
      </div>
    </div>
  );
}

function CardBack() {
  return <span className="taro-cardback" aria-hidden />;
}

function ShuffleDeck({ shuffles, reduced, onShuffle }: { shuffles: number; reduced: boolean; onShuffle: () => void }) {
  return (
    <div className="taro-ritual__deck" aria-label={`สับไพ่ (${shuffles} รอบ)`}>
      <motion.div
        key={shuffles}
        className="taro-ritual__stack"
        initial={reduced ? { opacity: 0 } : { y: -140, rotate: -18, opacity: 0 }}
        animate={{ y: 0, rotate: 0, opacity: 1 }}
        transition={reduced ? { duration: 0 } : { duration: 0.5, ease: EASE }}
      >
        {[0, 1, 2].map((i) => (
          <div key={i} className="taro-ritual__backcard">
            <CardBack />
          </div>
        ))}
      </motion.div>
      {/* invisible trigger so the deck itself invites the tap */}
      <button type="button" className="taro-ritual__decktap" onClick={onShuffle} aria-label="สับไพ่" />
    </div>
  );
}

function CutDeck({
  cut,
  reduced,
  onCut,
  showCutStack,
  children,
}: {
  cut: boolean;
  reduced: boolean;
  onCut: () => void;
  showCutStack: boolean;
  children: React.ReactNode;
}) {
  // Before the cut: one clickable stack. After: the split halves re-stack, then the fan opens.
  if (!cut && showCutStack) {
    return (
      <div className="taro-ritual__deck">
        <button
          type="button"
          className="taro-ritual__stack taro-ritual__stack--cuttable"
          onClick={onCut}
          aria-label="ตัดกองไพ่"
        >
          {[0, 1, 2].map((i) => (
            <div key={i} className="taro-ritual__backcard">
              <CardBack />
            </div>
          ))}
        </button>
      </div>
    );
  }
  return (
    <motion.div
      className="taro-ritual__postcut"
      initial={reduced ? { opacity: 0 } : { scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={reduced ? { duration: 0 } : { duration: 0.6, ease: EASE }}
    >
      {children}
    </motion.div>
  );
}
