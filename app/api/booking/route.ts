import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { hit } from "@/lib/quota";
import { createRow, getBookingsAll } from "@/lib/notion-data";

export const runtime = "nodejs";

const Schema = z.object({
  name: z.string().min(1).max(40),
  service: z.string().max(120),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  note: z.string().max(300).optional().default(""),
});

/**
 * A slot request, not a booking: it lands in Notion as รอตรวจสอบ, which the
 * public calendar hides. พี่หมอ confirms by moving it to รับคิวแล้ว in admin.
 */
export async function POST(req: Request) {
  const ip =
    req.headers.get("cf-connecting-ip")?.replace(/[^0-9a-f:.]/gi, "") ||
    req.headers.get("x-forwarded-for")?.split(",")[0]?.replace(/[^0-9a-f:.]/gi, "") ||
    "local";
  try {
    const r = await hit(db(), `booking:${ip}`, 5);
    if (!r.ok) return NextResponse.json({ error: "rate" }, { status: 429 });
  } catch (e) {
    console.error("[booking] rate check failed:", (e as Error).message);
  }

  const parsed = Schema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "bad-input" }, { status: 400 });
  const { name, service, date, time, note } = parsed.data;

  // Reject a slot someone already took between page load and submit.
  // Bangkok offset on the wire: Notion treats a bare datetime as UTC, which
  // would shift every slot 7 hours when the calendar formats it.
  const scheduled = `${date}T${time}:00+07:00`;
  try {
    const bookings = (await getBookingsAll()) as {
      scheduled_at: string | null;
      status: string;
    }[];
    const clash = bookings.some(
      (b) =>
        b.scheduled_at &&
        String(b.scheduled_at).slice(0, 16).replace(" ", "T") === `${date}T${time}` &&
        b.status !== "ส่งคำทำนายแล้ว"
    );
    if (clash) return NextResponse.json({ error: "taken" }, { status: 409 });

    await createRow("bookings", {
      name,
      service_name: service,
      scheduled_at: scheduled,
      status: "รอตรวจสอบ",
    });
  } catch (e) {
    console.error("[booking] create failed:", (e as Error).message);
    return NextResponse.json({ error: "failed" }, { status: 502 });
  }

  return NextResponse.json({ ok: true, scheduled, note });
}
