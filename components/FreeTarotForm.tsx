"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CATEGORIES } from "@/lib/tarot/categories";
import type { SpreadId } from "@/lib/tarot/spread.ts";
import TarotRitual from "./ritual/TarotRitual";

const MODES: { id: SpreadId; name: string; desc: string; count: string }[] = [
  { id: "one", name: "ไพ่ใบเดียว", desc: "คำตอบสั้น ตรงประเด็น เหมาะกับคำถามที่ยังไม่ซับซ้อน", count: "1 ใบ" },
  { id: "three", name: "ไพ่สามใบ", desc: "อดีต ปัจจุบัน อนาคต เล่าเป็นเรื่องเดียวที่โยงกันครบ", count: "3 ใบ" },
  { id: "soulmate", name: "เช็กเนื้อคู่", desc: "ห้าใบ เจาะตัวตน รูปลักษณ์ จุดพบ จังหวะ และสัญญาณรู้จัก", count: "5 ใบ" },
];

export default function FreeTarotForm() {
  const [spread, setSpread] = useState<SpreadId>("three");
  const [category, setCategory] = useState<string>("love");
  const [question, setQuestion] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [quotaErr, setQuotaErr] = useState(false);
  const [inRitual, setInRitual] = useState(false);
  const quotaRequested = useRef(false);

  useEffect(() => {
    // StrictMode replays effects in dev; one visitor mount needs one quota read.
    if (quotaRequested.current) return;
    quotaRequested.current = true;
    fetch("/api/quota")
      .then((r): Promise<{ remaining: number } | null> => (r.ok ? r.json() : Promise.resolve(null)))
      .then((d) => {
        if (d && typeof d.remaining === "number") setRemaining(d.remaining);
        else setQuotaErr(true);
      })
      .catch(() => setQuotaErr(true));
  }, []);

  const hint = useMemo(
    () =>
      spread === "soulmate"
        ? "ไพ่เช็กเนื้อคู่จะอ่านเรื่องความรักเป็นหลัก — ตัวตน รูปลักษณ์ จุดพบ จังหวะ และสัญญาณรู้จัก"
        : CATEGORIES.find((c) => c.id === category)?.hint ?? "",
    [category, spread]
  );

  if (inRitual) {
    return (
      <TarotRitual
        spread={spread}
        category={category}
        question={question}
        onExit={() => setInRitual(false)}
      />
    );
  }

  return (
    <form
      className="taro-form"
      onSubmit={(e) => {
        e.preventDefault();
        setInRitual(true);
      }}
    >
      <fieldset className="taro-field">
        <legend>เลือกการเปิดไพ่</legend>
        <div className="taro-modes">
          {MODES.map((m) => (
            <label key={m.id} className={`taro-mode ${spread === m.id ? "is-on" : ""}`}>
              <input
                type="radio"
                name="spread"
                value={m.id}
                checked={spread === m.id}
                onChange={() => {
                  setSpread(m.id);
                  if (m.id === "soulmate") setCategory("love");
                }}
              />
              <span className="taro-mode__count">{m.count}</span>
              <span className="taro-mode__name">{m.name}</span>
              <span className="taro-mode__desc">{m.desc}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className="taro-field">
        <legend>ถามเรื่องอะไร</legend>
        <div className="taro-cats">
          {CATEGORIES.map((c) => (
            <label
              key={c.id}
              className={`taro-cat ${category === c.id ? "is-on" : ""} ${spread === "soulmate" && c.id !== "love" ? "is-off" : ""}`}
            >
              <input
                type="radio"
                name="category"
                value={c.id}
                checked={category === c.id}
              disabled={spread === "soulmate" && c.id !== "love"}
                onChange={() => setCategory(c.id)}
              />
              {c.name}
            </label>
          ))}
        </div>
        <p className="taro-hint">{hint}</p>
      </fieldset>

      <div className="taro-field">
        <label htmlFor="q">คำถาม (ไม่บังคับ)</label>
        <textarea
          id="q"
          value={question}
          maxLength={500}
          rows={3}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="เช่น เรากับเขาจะไปต่อได้ไหม / ควรรับงานใหม่นี้หรือเปล่า"
        />
        <p className="taro-hint">{question.length}/500 — ถ้าไม่ใส่ พี่หมอจะอ่านภาพรวมของหมวดที่เลือก</p>
      </div>

      <button
        type="button"
        className="btn btn--gold taro-submit"
        disabled={(remaining !== null && remaining === 0) || quotaErr}
        onClick={() => setInRitual(true)}
      >
        สับไพ่และเปิดคำทำนาย
      </button>
      <p className="taro-hint taro-quota" role="status">
        {remaining !== null
          ? remaining > 0
            ? `วันนี้เหลือ ${remaining} ครั้งจาก 3 ครั้ง`
            : "วันนี้ใช้ครบ 3 ครั้งแล้ว รีเซ็ตเที่ยงคืนเวลาไทย"
          : quotaErr
            ? "โหลดโควตาไม่ได้ ลองรีเฟรชหน้านี้"
            : "ฟรี 3 ครั้ง/วัน"}
      </p>
    </form>
  );
}
