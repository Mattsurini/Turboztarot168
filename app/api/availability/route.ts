import { NextResponse } from "next/server";
import { getAvailability, monthSlots } from "@/lib/availability";
import { getBookingsAll } from "@/lib/notion-data";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Bangkok date+time for a stored booking, regardless of the offset Notion stored. */
function localSlot(iso: string): string {
  return new Date(iso)
    .toLocaleString("sv-SE", { timeZone: "Asia/Bangkok" })
    .slice(0, 16)
    .replace(" ", "T");
}

/**
 * Open slots for a month. Booked times are read from the same public queue data
 * the calendar uses, so a pending request and a live slot can never disagree.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const year = Number(url.searchParams.get("year")) || new Date().getFullYear();
  const month = Number(url.searchParams.get("month")) || new Date().getMonth() + 1;

  try {
    const [availability, bookings] = await Promise.all([getAvailability(), getBookingsAll()]);
    const taken = new Set(
      (bookings as { scheduled_at: string | null; status: string }[])
        .filter((b) => b.scheduled_at && b.status !== "ส่งคำทำนายแล้ว")
        .map((b) => localSlot(String(b.scheduled_at)))
    );
    // Blackout dates live in the availability rows' `blackout` rich text (comma separated).
    return NextResponse.json({ days: monthSlots(year, month, availability, taken) });
  } catch (e) {
    console.error("[availability]", (e as Error).message);
    return NextResponse.json({ days: [] });
  }
}
