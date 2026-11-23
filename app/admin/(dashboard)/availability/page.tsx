import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/admin";
import { getAdminAvailability } from "@/lib/tarot/admin-data";
import AvailabilityManager from "../AvailabilityManager";
import ConfigBanner from "../ConfigBanner";

export const dynamic = "force-dynamic";

export default async function AdminAvailabilityPage() {
  if (!(await getAdminUser())) redirect("/admin/login");
  const rows = await getAdminAvailability();
  return (
    <>
      <ConfigBanner label="ตารางว่าง" configured={Boolean(process.env.NOTION_AVAILABILITY_DB)} />
      <AvailabilityManager rows={rows} />
    </>
  );
}
