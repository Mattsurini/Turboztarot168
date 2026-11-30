"use client";

import { useState } from "react";

const RATINGS = [
  [1, "ไม่โดน"],
  [3, "พอได้"],
  [5, "โดนมาก"],
] as const;

/** One-tap feedback; submitting twice is harmless (same reading id). */
export default function Feedback({ readingId }: { readingId: string }) {
  const [sent, setSent] = useState(false);
  const [closed, setClosed] = useState(false);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  async function send(rating: number) {
    if (busy || sent) return;
    setBusy(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ readingId, rating, comment }),
      });
      if (res.ok) setSent(true);
    } finally {
      setBusy(false);
    }
  }

  if (closed) return null;
  if (sent) return <p className="taro-hint">ขอบคุณสำหรับความคิดเห็นครับ 🙏</p>;

  return (
    <div className="taro-feedback">
      <button type="button" className="taro-feedback__close" onClick={() => setClosed(true)} aria-label="ปิดกล่องฟีดแบ็ก">
        ×
      </button>
      <p>คำทำนายนี้โดนไหม?</p>
      <div className="taro-feedback__row">
        {RATINGS.map(([rating, label]) => (
          <button key={rating} type="button" onClick={() => send(rating)} disabled={busy} aria-label={label}>
            {label}
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        maxLength={300}
        rows={2}
        onChange={(e) => setComment(e.target.value)}
        placeholder="อยากบอกอะไรเพิ่มไหม (ไม่บังคับ)"
      />
    </div>
  );
}
