"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/lib/tarot/categories";
import type { SpreadId } from "@/lib/tarot/spread.ts";

const MODES: { id: SpreadId; name: string; desc: string; count: string }[] = [
  { id: "one", name: "ไพ่ใบเดียว", desc: "คำตอบสั้น ตรงประเด็น เหมาะกับคำถามที่ยังไม่ซับซ้อน", count: "1 ใบ" },
  { id: "three", name: "ไพ่สามใบ", desc: "อดีต ปัจจุบัน อนาคต เล่าเป็นเรื่องเดียวที่โยงกันครบ", count: "3 ใบ" },
  { id: "soulmate", name: "เช็กเนื้อคู่", desc: "ห้าใบ เจาะตัวตน รูปลักษณ์ จุดพบ จังหวะ และสัญญาณรู้จัก", count: "5 ใบ" },
];

export default function FreeTarotForm() {
  const router = useRouter();
  const [spread, setSpread] = useState<SpreadId>("three");
  const [category, setCategory] = useState<string>("love");
  const [question, setQuestion] = useState("");
  const [remaining, setRemaining] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/quota")
      .then((r): Promise<{ remaining: number } | null> => (r.ok ? r.json() : Promise.resolve(null)))
      .then((d) => d && setRemaining(d.remaining))
      .catch(() => {});
  }, []);

  const hint = useMemo(
    () => CATEGORIES.find((c) => c.id === category)?.hint ?? "",
    [category]
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    const id =
      globalThis.crypto?.randomUUID?.() ??
      `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    try {
      const res = await fetch("/api/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, spread, category, question: question.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(
          data.error === "quota"
            ? "วันนี้ใช้ครบ 3 ครั้งแล้ว พรุ่งนี้รีเซ็ตใหม่ตอนเที่ยงคืน (เวลาไทย)"
            : data.error === "rate"
              ? "กดเร็วเกินไปนิด รอสักครู่แล้วลองอีกครั้ง"
              : "ระบบขัดข้องชั่วคราว ยังไม่ถูกหักโควตาของคุณ ลองอีกครั้งได้เลย"
        );
        setBusy(false);
        return;
      }
      router.push(`/free/result/${id}`);
    } catch {
      setError("เชื่อมต่อไม่ได้ ลองอีกครั้ง");
      setBusy(false);
    }
  }

  return (
    <form className="taro-form" onSubmit={submit}>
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
                onChange={() => setSpread(m.id)}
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
            <label key={c.id} className={`taro-cat ${category === c.id ? "is-on" : ""}`}>
              <input
                type="radio"
                name="category"
                value={c.id}
                checked={category === c.id}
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

      {error && <p className="taro-error" role="alert">{error}</p>}

      <button className="btn btn--gold taro-submit" disabled={busy}>
        {busy ? "กำลังสับไพ่และอ่านให้…" : "สับไพ่และเปิดคำทำนาย"}
      </button>
      <p className="taro-hint taro-quota">
        {remaining === null
          ? "ฟรี 3 ครั้ง/วัน"
          : remaining > 0
            ? `วันนี้เหลือ ${remaining} ครั้งจาก 3 ครั้ง`
            : "วันนี้ใช้ครบ 3 ครั้งแล้ว รีเซ็ตเที่ยงคืนเวลาไทย"}
      </p>
    </form>
  );
}
