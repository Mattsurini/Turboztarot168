"use client";

import { useState, useTransition } from "react";
import { updateAvailability } from "../actions";
import type { AdminAvailability } from "@/lib/tarot/admin-data";

/** Weekly slot grid. One row per weekday; slots are derived from window + step. */
export default function AvailabilityManager({ rows }: { rows: AdminAvailability[] }) {
  const [message, setMessage] = useState("");
  const [pending, startTransition] = useTransition();

  function save(e: React.FormEvent<HTMLFormElement>, row: AdminAvailability) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("id", row.id);
    startTransition(async () => {
      const r = await updateAvailability(fd);
      setMessage(r.ok ? `บันทึก ${row.name} แล้ว ✓` : `ข้อผิดพลาด: ${r.error}`);
    });
  }

  return (
    <div>
      <h2 className="admin-h2">ตารางว่างรายสัปดาห์</h2>
      <p className="admin-hint">
        ช่วงเวลาที่เปิดให้ลูกค้าเลือก = ตั้งแต่เวลาเริ่มถึงสิ้นสุด แบ่งทุก N นาที ·
        ลูกค้าส่งคำขอเข้ามาเป็นสถานะ “รอตรวจสอบ” แล้วพี่หมอยืนยันที่หน้าคิว
      </p>
      {message && <p className="admin-hint">{message}</p>}

      <div className="admin-list">
        {rows.map((row) => (
          <form key={row.id} onSubmit={(e) => save(e, row)} className="admin-row admin-form">
            <header>
              <strong>{row.name}</strong>
              <span className="admin-tag">วัน {row.weekday}</span>
            </header>
            <div className="admin-grid4">
              <label className="admin-check">
                <input type="checkbox" name="open" defaultChecked={row.open} /> เปิดรับคิว
              </label>
              <label>
                เริ่ม
                <input name="start" defaultValue={row.start} placeholder="10:00" pattern="\d{1,2}:\d{2}" />
              </label>
              <label>
                สิ้นสุด
                <input name="end" defaultValue={row.end} placeholder="18:00" pattern="\d{1,2}:\d{2}" />
              </label>
              <label>
                ต่อช่วง (นาที)
                <input name="slotMinutes" type="number" min={15} max={240} defaultValue={row.slotMinutes} />
              </label>
            </div>
            <label>
              วันปิดพิเศษ (YYYY-MM-DD คั่นด้วยจุลภาค)
              <input name="blackout" defaultValue={row.blackout} placeholder="2026-12-31, 2027-01-01" />
            </label>
            <button className="btn btn--gold" disabled={pending}>บันทึก</button>
          </form>
        ))}
        {!rows.length && <p className="admin-hint">ยังไม่มีแถวตารางว่าง — ตั้งค่า NOTION_AVAILABILITY_DB ก่อน</p>}
      </div>
    </div>
  );
}
