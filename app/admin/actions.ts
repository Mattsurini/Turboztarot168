"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  checkAdminPassword,
  createAdminSession,
  destroyAdminSession,
  getAdminUser,
} from "@/lib/admin";
import {
  createRow,
  deleteRow,
  updateRow,
  SERVICE_TABLES,
} from "@/lib/notion-data";
import { requireNotion } from "@/lib/notion";
import { localInputToBangkokISO } from "@/lib/format";

/*
 * Admin mutations. Every action re-verifies the admin session cookie before
 * touching Notion; the service-role key / database writes are server-only.
 */

type Result = { ok: boolean; error?: string };

/** Map Notion API bloat to a short, actionable Thai message for the reader. */
function friendlyError(e: unknown): string {
  const msg = String((e as Error)?.message ?? e);
  if (msg.includes("ยังไม่ได้ตั้งค่า Notion database ID"))
    return "ระบบยังไม่ได้ตั้งค่าฐานข้อมูล — แจ้งผู้ดูแล";
  if (msg.includes("failed validation") || msg.includes("should be defined"))
    return "บันทึกไม่สำเร็จ — ติดต่อผู้ดูแลว่าฐานข้อมูลยังตั้งค่าไม่ครบ";
  if (msg.includes("Unauthorized") || msg.includes("401"))
    return "ไม่ได้รับอนุญาตให้เข้าถึงฐานข้อมูล — แจ้งผู้ดูแล";
  return msg;
}

async function requireAdmin(): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getAdminUser();
  if (!user) return { ok: false, error: "ไม่มีสิทธิ์เข้าถึง ต้องเข้าสู่ระบบเป็นผู้ดูแล" };
  return { ok: true };
}

// ---------- Auth ----------

export async function loginAction(formData: FormData): Promise<Result> {
  const username = String(formData.get("username") || "");
  const password = String(formData.get("password") || "");
  if (username !== (process.env.NEXT_PUBLIC_ADMIN_USERNAME || "turboz")) {
    return { ok: false, error: "ชื่อผู้ใช้ไม่ถูกต้อง" };
  }
  if (!checkAdminPassword(password)) {
    return { ok: false, error: "รหัสผ่านไม่ถูกต้อง" };
  }
  try {
    await createAdminSession();
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  redirect("/admin");
}

export async function logoutAction(): Promise<Result> {
  await destroyAdminSession();
  redirect("/admin/login");
}

// ---------- Services ----------

export async function upsertService(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  const id = formData.get("id") as string | null;
  const row = {
    table: String(formData.get("table") || "").trim(),
    name: String(formData.get("name") || "").trim(),
    short_desc: String(formData.get("short_desc") || "").trim(),
    description: String(formData.get("description") || "").trim(),
    due: String(formData.get("due") || "").trim(),
    price: Number(formData.get("price") || 0),
    duration_min: Number(formData.get("duration_min") || 45),
    order: Number(formData.get("order") || 0),
    active: formData.get("active") === "on",
  };
  if (!row.name) return { ok: false, error: "ต้องกรอกชื่อบริการ" };
  if (!id && !SERVICE_TABLES.includes(row.table))
    return { ok: false, error: "กรุณาเลือกตารางบริการ" };
  try {
    if (id) await updateRow("services", id, row);
    else await createRow("services", row);
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/");
  revalidatePath("/services");
  return { ok: true };
}

export async function deleteService(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  try {
    await deleteRow(String(formData.get("id")));
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/services");
  return { ok: true };
}

// ---------- Categories ----------

export async function upsertCategory(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  const id = formData.get("id") as string | null;
  const row = {
    name: String(formData.get("name") || "").trim(),
    slug: String(formData.get("slug") || "").trim(),
  };
  if (!row.slug || !row.name) return { ok: false, error: "ต้องกรอกชื่อและ slug" };
  try {
    if (id) await updateRow("categories", id, row);
    else await createRow("categories", row);
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/articles");
  return { ok: true };
}

export async function deleteCategory(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  try {
    await deleteRow(String(formData.get("id")));
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/articles");
  return { ok: true };
}

// ---------- Articles ----------

export async function upsertArticle(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  const id = formData.get("id") as string | null;
  const row = {
    slug: String(formData.get("slug") || "").trim(),
    title: String(formData.get("title") || "").trim(),
    excerpt: String(formData.get("excerpt") || "").trim(),
    content: String(formData.get("content") || "").trim(),
    cover_image: String(formData.get("cover_image") || "").trim() || null,
    category_id: (String(formData.get("category_id") || "") || null) as string | null,
  };
  if (!row.slug || !row.title) return { ok: false, error: "ต้องกรอกชื่อและ slug" };
  try {
    if (id) await updateRow("articles", id, row);
    else await createRow("articles", row);
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/articles");
  revalidatePath(`/articles/${row.slug}`);
  return { ok: true };
}

export async function deleteArticle(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  try {
    await deleteRow(String(formData.get("id")));
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/articles");
  return { ok: true };
}

// ---------- Queue / bookings ----------

export async function addBooking(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  const row = {
    name: String(formData.get("name") || "").trim(),
    service_name: String(formData.get("service_name") || "").trim(),
    scheduled_at: localInputToBangkokISO(String(formData.get("scheduled_at") || "")),
    status: String(formData.get("status") || "รับคิวแล้ว"),
  };
  if (!row.name) return { ok: false, error: "ต้องกรอกชื่อลูกค้า" };
  try {
    await createRow("bookings", row);
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/admin/queue");
  return { ok: true };
}

export async function setBookingStatus(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  try {
    await updateRow("bookings", String(formData.get("id")), {
      status: String(formData.get("status") || "รับคิวแล้ว"),
    });
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/admin/queue");
  return { ok: true };
}

export async function deleteBooking(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  try {
    await deleteRow(String(formData.get("id")));
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/admin/queue");
  return { ok: true };
}

// ---------- Tarot admin ----------

const rt = (v: unknown) => [{ type: "text" as const, text: { content: String(v ?? "").slice(0, 1900) } }];

/** Update one card's Thai meanings. Only the editable fields are sent. */
export async function updateCard(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, error: "ไม่พบไพ่ที่ต้องการแก้" };
  try {
    await requireNotion().pages.update({
      page_id: id,
      properties: {
        keywords: { rich_text: rt(formData.get("keywords")) },
        upright: { rich_text: rt(formData.get("upright")) },
        reversed: { rich_text: rt(formData.get("reversed")) },
        active: { checkbox: formData.get("active") === "on" },
      },
    } as never);
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/admin/cards");
  return { ok: true };
}

/** Weekly availability grid. Slots are derived on read, so only the window is stored. */
export async function updateAvailability(formData: FormData): Promise<Result> {
  const guard = await requireAdmin();
  if (!guard.ok) return guard;
  const id = String(formData.get("id") ?? "");
  if (!id) return { ok: false, error: "ไม่พบแถวตารางว่าง" };
  const hhmm = /^\d{1,2}:\d{2}$/;
  const start = String(formData.get("start") ?? "");
  const end = String(formData.get("end") ?? "");
  if (!hhmm.test(start) || !hhmm.test(end))
    return { ok: false, error: "เวลาเริ่ม/สิ้นสุดต้องเป็นรูปแบบ HH:MM" };
  try {
    await requireNotion().pages.update({
      page_id: id,
      properties: {
        open: { checkbox: formData.get("open") === "on" },
        start_time: { rich_text: rt(start) },
        end_time: { rich_text: rt(end) },
        slot_minutes: { number: Math.min(240, Math.max(15, Number(formData.get("slotMinutes")) || 60)) },
        blackout: { rich_text: rt(formData.get("blackout")) },
      },
    } as never);
  } catch (e) {
    return { ok: false, error: friendlyError(e) };
  }
  revalidatePath("/admin/availability");
  return { ok: true };
}
