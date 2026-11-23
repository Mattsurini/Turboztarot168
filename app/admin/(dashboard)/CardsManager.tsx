"use client";

import { useState, useTransition } from "react";
import { updateCard } from "../actions";
import type { AdminCard } from "@/lib/tarot/admin-data";

/** Card meanings editor. Saving writes straight to the Notion "ไพ่ (เว็บ)" row. */
export default function CardsManager({ cards }: { cards: AdminCard[] }) {
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();
  const [filter, setFilter] = useState("");

  const shown = cards.filter(
    (c) =>
      !filter ||
      c.name.includes(filter) ||
      c.slug.includes(filter.toLowerCase()) ||
      c.suit.includes(filter.toLowerCase())
  );

  function save(e: React.FormEvent<HTMLFormElement>, card: AdminCard) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("id", card.id);
    startTransition(async () => {
      const r = await updateCard(fd);
      setMessage(r.ok ? `บันทึก ${card.name} แล้ว ✓` : `ข้อผิดพลาด: ${r.error}`);
      if (r.ok) setEditing(null);
    });
  }

  return (
    <div>
      <h2 className="admin-h2">ไพ่และความหมาย ({cards.length} ใบ)</h2>
      <p className="admin-hint">
        แก้ความหมายได้ที่นี่ ระบบอ่านชุดนี้ทันทีในคำทำนายถัดไป · หน้าเว็บใช้สำรับในโค้ดเป็นค่าตั้งต้น
        ถ้าที่นี่ว่าง
      </p>
      {message && <p className="admin-hint">{message}</p>}

      <input
        className="admin-input"
        placeholder="ค้นหา ชื่อ / slug / ชุดไพ่"
        value={filter}
        onChange={(e) => setFilter(e.target.value)}
      />

      <div className="admin-list">
        {shown.map((c) => (
          <article key={c.id} className="admin-row">
            <header>
              <strong>{c.name || c.slug}</strong>
              <span className="admin-tag">{c.suit || "major"}</span>
              {!c.active && <span className="admin-tag">ปิดใช้</span>}
              <button
                type="button"
                className="btn--del"
                onClick={() => setEditing(editing === c.id ? null : c.id)}
              >
                {editing === c.id ? "ปิด" : "แก้ไข"}
              </button>
            </header>

            {editing === c.id ? (
              <form onSubmit={(e) => save(e, c)} className="admin-form">
                <label>
                  คีย์เวิร์ด
                  <input name="keywords" defaultValue={c.keywords} maxLength={200} />
                </label>
                <label>
                  ความหมายไพ่ตั้ง
                  <textarea name="upright" defaultValue={c.upright} rows={4} maxLength={1200} />
                </label>
                <label>
                  ความหมายไพ่กลับหัว
                  <textarea name="reversed" defaultValue={c.reversed} rows={4} maxLength={1200} />
                </label>
                <label className="admin-check">
                  <input type="checkbox" name="active" defaultChecked={c.active} /> เปิดใช้
                </label>
                <button className="btn btn--gold" disabled={pending}>บันทึก</button>
              </form>
            ) : (
              <p className="admin-hint admin-clamp">{c.upright}</p>
            )}
          </article>
        ))}
        {!shown.length && <p className="admin-hint">ไม่พบไพ่ที่ค้นหา</p>}
      </div>
    </div>
  );
}
