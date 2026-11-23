"use client";

import { useState } from "react";
import type { AdminReading } from "@/lib/tarot/admin-data";

/** Readings log + feedback. Read-only: nothing here mutates a visitor's data. */
export default function AiPanel({ readings, aiReady }: { readings: AdminReading[]; aiReady: boolean }) {
  const [tab, setTab] = useState<"log" | "feedback">("log");
  const rated = readings.filter((r) => r.rating !== null);
  const avg = rated.length ? rated.reduce((s, r) => s + (r.rating ?? 0), 0) / rated.length : 0;

  return (
    <div>
      <h2 className="admin-h2">AI และบันทึกคำทำนาย</h2>
      <p className="admin-hint">
        สถานะผู้ให้บริการ: {aiReady ? "ตั้งค่าแล้ว (ใช้ AI อ่าน)" : "ยังไม่ตั้งค่า (อ่านจากคลังความหมาย)"} ·
        ทั้งหมด {readings.length} รายการ · คะแนนเฉลี่ย {rated.length ? avg.toFixed(1) : "—"} ({rated.length} ความเห็น)
      </p>

      <div className="admin-tabs" role="tablist">
        <button
          role="tab"
          aria-selected={tab === "log"}
          className={tab === "log" ? "is-active" : ""}
          onClick={() => setTab("log")}
        >
          บันทึกคำทำนาย
        </button>
        <button
          role="tab"
          aria-selected={tab === "feedback"}
          className={tab === "feedback" ? "is-active" : ""}
          onClick={() => setTab("feedback")}
        >
          ความคิดเห็น ({rated.length})
        </button>
      </div>

      {tab === "log" && (
        <table className="admin-table">
          <thead>
            <tr>
              <th>เวลา</th>
              <th>แบบ</th>
              <th>สถานะ</th>
              <th>ที่มา</th>
              <th>คะแนน</th>
            </tr>
          </thead>
          <tbody>
            {readings.map((r) => (
              <tr key={r.id}>
                <td>{new Date(r.created_at).toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })}</td>
                <td>{r.kind}</td>
                <td>{r.status}</td>
                <td>{r.source === "ai" ? "AI" : r.source === "db" ? "คลังความหมาย" : "—"}</td>
                <td>{r.rating ?? "—"}</td>
              </tr>
            ))}
            {!readings.length && (
              <tr>
                <td colSpan={5}>ยังไม่มีคำทำนายที่บันทึกไว้</td>
              </tr>
            )}
          </tbody>
        </table>
      )}

      {tab === "feedback" && (
        <div className="admin-list">
          {rated.map((r) => (
            <article key={r.id} className="admin-row">
              <header>
                <strong>{"★".repeat(r.rating ?? 0)}</strong>
                <span className="admin-tag">{r.kind}</span>
              </header>
              {r.comment ? <p>{r.comment}</p> : <p className="admin-hint">ไม่ได้เขียนความเห็น</p>}
            </article>
          ))}
          {!rated.length && <p className="admin-hint">ยังไม่มีความคิดเห็น</p>}
        </div>
      )}
    </div>
  );
}
