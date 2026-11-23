import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/admin";
import { getAdminAvailability, getAdminCards, getAdminReadings } from "@/lib/tarot/admin-data";
import { db } from "@/lib/db";
import { aiConfigured } from "@/lib/tarot/ai";
import AiPanel from "../AiPanel";
import ConfigBanner from "../ConfigBanner";

export const dynamic = "force-dynamic";

export default async function AdminAiPage() {
  if (!(await getAdminUser())) redirect("/admin/login");

  let readings: Awaited<ReturnType<typeof getAdminReadings>> = [];
  let dbError = "";
  try {
    readings = await getAdminReadings(db());
  } catch (e) {
    dbError = (e as Error).message;
  }

  return (
    <>
      <ConfigBanner label="AI" configured={aiConfigured()} />
      {!aiConfigured() && (
        <p className="admin-notice">
          <strong>AI ยังไม่ตั้งค่า</strong> — ระบบจะอ่านจากคลังความหมายในฐานข้อมูลไปก่อน
          ตั้ง <code>AI_API_KEY</code> (และถ้าต้องการเปลี่ยนค่าย ตั้ง <code>AI_BASE_URL</code> /{" "}
          <code>AI_MODEL</code>) แล้วรีสตาร์ต
        </p>
      )}
      {dbError && <p className="admin-notice">อ่านบันทึกคำทำนายไม่ได้: {dbError}</p>}
      <AiPanel readings={readings} aiReady={aiConfigured()} />
    </>
  );
}
