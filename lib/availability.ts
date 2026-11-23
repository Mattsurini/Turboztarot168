import { requireNotion } from "./notion.ts";

/**
 * Booking availability lives in the Notion "ตารางว่าง (เว็บ)" data source.
 * Slots are derived, never stored: open weekday + window + step. Bangkok time
 * throughout — the business runs in one timezone, so naive HH:MM strings are
 * the honest representation.
 */
export type DayAvailability = {
  weekday: number;
  open: boolean;
  start: string;
  end: string;
  slotMinutes: number;
};

export type Slot = { date: string; time: string; label: string };

const DEFAULT: DayAvailability = { weekday: 0, open: false, start: "10:00", end: "18:00", slotMinutes: 60 };

function toMin(hhmm: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!m) return -1;
  const h = Number(m[1]);
  const mi = Number(m[2]);
  return h > 23 || mi > 59 ? -1 : h * 60 + mi;
}

/** Parse "10:00" windows; invalid config yields no slots rather than wrong ones. */
export function slotsForDay(day: DayAvailability): string[] {
  const start = toMin(day.start);
  const end = toMin(day.end);
  if (!day.open || start < 0 || end < 0 || end <= start) return [];
  const step = day.slotMinutes > 0 ? day.slotMinutes : 60;
  const out: string[] = [];
  for (let t = start; t + step <= end; t += step) {
    out.push(`${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`);
  }
  return out;
}

export async function getAvailability(): Promise<DayAvailability[]> {
  if (!process.env.NOTION_AVAILABILITY_DB) return [0, 1, 2, 3, 4, 5, 6].map((w) => ({ ...DEFAULT, weekday: w }));
  const client = requireNotion();
  const res = await client.dataSources.query({
    data_source_id: process.env.NOTION_AVAILABILITY_DB || "",
    page_size: 20,
  });
  const rows: DayAvailability[] = [];
  for (const r of res.results) {
    if (r.object !== "page" || !("properties" in r)) continue;
    const p = r.properties as Record<string, { number?: number | null; checkbox?: boolean; rich_text?: { plain_text: string }[] }>;
    const text = (k: string) => (p[k]?.rich_text ?? []).map((t) => t.plain_text).join("");
    rows.push({
      weekday: p.weekday?.number ?? 0,
      open: p.open?.checkbox ?? false,
      start: text("start_time") || "10:00",
      end: text("end_time") || "18:00",
      slotMinutes: p.slot_minutes?.number ?? 60,
    });
  }
  return [0, 1, 2, 3, 4, 5, 6].map((w) => rows.find((r) => r.weekday === w) ?? { ...DEFAULT, weekday: w });
}

export type MonthView = { date: string; weekday: number; slots: string[] }[];

/** Days of a month (YYYY-MM) that have open slots, minus already-booked ones. */
export function monthSlots(
  year: number,
  month: number,
  availability: DayAvailability[],
  taken: Set<string>,
  blackout: string[] = []
): MonthView {
  const out: MonthView = [];
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate();
  for (let d = 1; d <= days; d++) {
    const date = `${year}-${String(month).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
    if (blackout.includes(date)) continue;
    const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
    const day = availability.find((a) => a.weekday === weekday);
    if (!day?.open) continue;
    const slots = slotsForDay(day).filter((t) => !taken.has(`${date}T${t}`));
    if (slots.length) out.push({ date, weekday, slots });
  }
  return out;
}
