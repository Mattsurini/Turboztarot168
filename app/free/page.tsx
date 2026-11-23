import type { Metadata } from "next";
import Link from "next/link";
import FreeTarotForm from "@/components/FreeTarotForm";
import { siteCanonical } from "@/lib/site";

export const metadata: Metadata = {
  title: "ดูดวงไพ่ทาโรต์ฟรี",
  description:
    "เปิดไพ่ทาโรต์ Rider-Waite-Smith ฟรี 3 ครั้งต่อวัน เลือกไพ่ใบเดียว ไพ่สามใบ หรือเช็กเนื้อคู่ พร้อมคำทำนายภาษาไทยจากพี่หมอ",
  alternates: { canonical: siteCanonical("/free") },
};

export default function FreePage() {
  return (
    <>
      <section className="hero hero--page">
        <div className="halo"></div>
        <p className="hero__eyebrow">ไพ่ทาโรต์ 78 ใบ · ฟรี 3 ครั้ง/วัน</p>
        <h1 className="display-latin" style={{ fontSize: 64 }}>
          เปิดไพ่ฟรี
        </h1>
        <p className="hero__sub" style={{ maxWidth: 720 }}>
          เลือกวิธีเปิดไพ่และหมวดคำถาม พี่หมอจะอ่านให้ทั้งสำรับเป็นเรื่องเดียว
          แล้วสรุปสิ่งที่ควรทำต่อให้ด้วย
        </p>
      </section>

      <section className="section">
        <div className="wrap">
          <FreeTarotForm />
          <p className="taro-note">
            คำทำนายเป็นการอ่านเชิงสัญลักษณ์เพื่อช่วยทบทวนตัวเอง ไม่ใช่คำยืนยันอนาคต
            และไม่ใช่คำแนะนำทางการแพทย์ การเงิน หรือกฎหมาย — เรื่องใหญ่จริง ๆ ควรปรึกษาผู้เชี่ยวชาญ
            หรือจองคิวอ่านแบบเจาะลึกกับพี่หมอที่{" "}
            <Link href="/services">หน้าบริการ</Link>
          </p>
        </div>
      </section>
    </>
  );
}
