"use client";

import { useState } from "react";

/** One-tap feedback; submitting twice is harmless (same reading id). */
export default function Feedback({ readingId }: { readingId: string }) {
  const [sent, setSent] = useState(false);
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

  if (sent) return <p className="taro-hint">ขอบคุณสำหรับความคิดเห็นครับ 🙏</p>;

  return (
    <div className="taro-feedback">
      <p>คำทำนายนี้ตรงกับที่รู้สึกไหม</p>
      <div className="taro-feedback__row">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" onClick={() => send(n)} disabled={busy} aria-label={`ให้ ${n} ดาว`}>
            {"★".repeat(n)}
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
