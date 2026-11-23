"use client";

import { useEffect, useMemo, useState } from "react";
import { lineOaUrl, isLineConfigured } from "@/lib/site";
import type { Service } from "@/lib/types";

type MonthView = { date: string; weekday: number; slots: string[] }[];

const TH_MONTHS = ["มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน", "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม"];
const TH_DAYS = ["อา", "จ", "อ", "พ", "พฤ", "ศ", "ส"];

/**
 * Slot picker over the Notion availability grid. Submitting records a request
 * (status รอตรวจสอบ) and then hands off to LINE for confirmation.
 */
export default function BookingSlots({ services }: { services: Service[] }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState<MonthView>([]);
  const [picked, setPicked] = useState<{ date: string; time: string } | null>(null);
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [name, setName] = useState("");
  const [note, setNote] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch(`/api/availability?year=${year}&month=${month}`)
      .then((r): Promise<{ days: MonthView }> => (r.ok ? r.json() : Promise.resolve({ days: [] })))
      .then((d) => alive && setView(d.days ?? []))
      .catch(() => alive && setView([]))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [year, month]);

  const byDate = useMemo(() => new Map(view.map((d) => [d.date, d.slots])), [view]);
  const selectedService = services.find((s) => s.id === serviceId);

  function shift(delta: number) {
    const m = month + delta;
    if (m < 1) {
      setMonth(12);
      setYear(year - 1);
    } else if (m > 12) {
      setMonth(1);
      setYear(year + 1);
    } else setMonth(m);
    setPicked(null);
  }

  function firstDay() {
    return new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  }

  function daysInMonth() {
    return new Date(Date.UTC(year, month, 0)).getUTCDate();
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !picked) return;
    setErr("");
    setMsg("");
    setBusy(true);
    try {
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          service: selectedService?.name ?? "",
          date: picked.date,
          time: picked.time,
          note: note.trim(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setErr(
          data.error === "taken"
            ? "ช่วงเวลานี้เพิ่งถูกจองไปแล้ว เลือกเวลาอื่นนะครับ"
            : data.error === "rate"
              ? "ส่งคำขอถี่เกินไป รอสักครู่แล้วลองใหม่"
              : "ส่งคำขอไม่สำเร็จ ลองอีกครั้ง หรือทัก LINE โดยตรง"
        );
        setBusy(false);
        return;
      }
      setMsg(`ส่งคำขอคิว ${picked.date} เวลา ${picked.time} แล้ว — กดปุ่ม LINE ด้านล่างเพื่อยืนยันกับพี่หมอ`);
      setPicked(null);
      setView((v) => v.map((d) => (d.date === picked.date ? { ...d, slots: d.slots.filter((t) => t !== picked.time) } : d)));
      setBusy(false);
    } catch {
      setErr("เชื่อมต่อไม่ได้ ลองอีกครั้ง");
      setBusy(false);
    }
  }

  const cells: (number | null)[] = [...Array(firstDay()).fill(null), ...Array.from({ length: daysInMonth() }, (_, i) => i + 1)];

  return (
    <div className="slots">
      <div className="slots__head">
        <button type="button" className="btn btn--ghost" onClick={() => shift(-1)} aria-label="เดือนก่อนหน้า">‹</button>
        <h2 className="slots__month">{TH_MONTHS[month - 1]} {year + 543}</h2>
        <button type="button" className="btn btn--ghost" onClick={() => shift(1)} aria-label="เดือนถัดไป">›</button>
      </div>

      <div className="slots__dow" aria-hidden="true">
        {TH_DAYS.map((d) => <span key={d}>{d}</span>)}
      </div>

      <div className="slots__grid" role="grid" aria-label="วันที่มีคิวว่าง">
        {cells.map((day, i) => {
          if (day === null) return <span key={`b${i}`} className="slots__pad" />;
          const date = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const open = byDate.get(date) ?? [];
          return (
            <button
              key={date}
              type="button"
              className={`slots__day ${open.length ? "is-open" : ""} ${picked?.date === date ? "is-picked" : ""}`}
              disabled={!open.length}
              onClick={() => setPicked({ date, time: open[0] })}
              aria-label={`${day} ${TH_MONTHS[month - 1]} ${open.length ? `${open.length} ช่วงเวลาว่าง` : "ปิด"}`}
            >
              <span className="slots__num">{day}</span>
              {open.length > 0 && <span className="slots__dot" aria-hidden="true" />}
            </button>
          );
        })}
      </div>

      {loading && <p className="slots__hint">กำลังโหลดตารางว่าง…</p>}
      {!loading && !view.length && (
        <p className="slots__hint">เดือนนี้ยังไม่มีช่วงเปิดรับคิว — ทัก LINE เพื่อนัดวันเองได้เลยครับ</p>
      )}

      {picked && (
        <form className="slots__form" onSubmit={submit}>
          <p className="slots__picked">
            วันที่ {picked.date} · เวลา{" "}
            <select
              value={picked.time}
              onChange={(e) => setPicked({ ...picked, time: e.target.value })}
              aria-label="เลือกเวลา"
            >
              {(byDate.get(picked.date) ?? []).map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </p>

          <label>
            บริการ
            <select value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
              {services.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.price})</option>)}
            </select>
          </label>

          <label>
            ชื่อที่ให้เรียก (ชื่อเล่นพอ)
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required />
          </label>

          <label>
            หมายเหตุ (ไม่บังคับ)
            <input value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} placeholder="เช่น สะดวกเลทได้นิดหน่อย" />
          </label>

          {err && <p className="taro-error" role="alert">{err}</p>}
          <button className="btn btn--gold" disabled={busy}>{busy ? "กำลังส่ง…" : "ส่งคำขอคิว"}</button>
        </form>
      )}

      {msg && (
        <div className="slots__done" role="status">
          <p>{msg}</p>
          <a className="btn btn--line" href={lineOaUrl(`สวัสดีค่ะ/ครับ ขอจองคิว ${selectedService?.name ?? ""} วันที่ ${msg.match(/\d{4}-\d{2}-\d{2}/)?.[0] ?? ""} ชื่อ ${name}`)}>
            {isLineConfigured() ? "ยืนยันผ่าน LINE" : "ตั้งค่า LINE OA ก่อนใช้งาน"}
          </a>
        </div>
      )}
    </div>
  );
}
