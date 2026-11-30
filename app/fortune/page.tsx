import type { Metadata } from "next";
import FortuneCard from "@/components/FortuneCard";
import { siteCanonical } from "@/lib/site";

export const metadata: Metadata = {
  title: "ดูดวงพื้นฐาน ดวงวันนี้ และความเข้ากัน",
  description:
    "กรอกวันเกิดดูราศี นักษัตรจีน วันเกิด เลขประจำตัว ดวงประจำวัน และความเข้ากันของดวง",
  alternates: { canonical: siteCanonical("/fortune") },
};

export default function FortunePage() {
  return (
    <>
      <section className="hero hero--page">
        <div className="halo"></div>
        <p className="hero__eyebrow">ราศี · นักษัตร · ดวงประจำวัน</p>
        <h1 className="display-latin" style={{ fontSize: 64 }}>
          ดูดวงพื้นฐาน
        </h1>
        <p className="hero__sub" style={{ maxWidth: 720 }}>
          กรอกวันเกิดดูราศี นักษัตรจีน วันเกิด เลขประจำตัว พร้อมดวงประจำวันและความเข้ากัน
        </p>
      </section>
      <section className="section">
        <div className="wrap">
          <FortuneCard />
          <p className="taro-note">
            ข้อมูลดวงเป็นการอ่านเชิงสัญลักษณ์เพื่อช่วยทบทวนตัวเอง ไม่ใช่คำยืนยันอนาคต
          </p>
        </div>
      </section>
    </>
  );
}
