import { redirect } from "next/navigation";
import { getAdminUser } from "@/lib/admin";
import { getAdminCards } from "@/lib/tarot/admin-data";
import CardsManager from "../CardsManager";
import ConfigBanner from "../ConfigBanner";

export const dynamic = "force-dynamic";

export default async function AdminCardsPage() {
  if (!(await getAdminUser())) redirect("/admin/login");
  const cards = await getAdminCards();
  return (
    <>
      <ConfigBanner label="ไพ่" configured={Boolean(process.env.NOTION_CARDS_DB)} />
      <CardsManager cards={cards} />
    </>
  );
}
