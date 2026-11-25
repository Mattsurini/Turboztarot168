import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { loadReading } from "@/lib/tarot/engine";
import { categoryName } from "@/lib/tarot/categories";
import { cardBySlug } from "@/lib/tarot/deck";
import Feedback from "@/components/Feedback";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "ผลคำทำนาย",
  robots: { index: false, follow: false },
};

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reading = await loadReading(id);
  if (!reading) notFound();

  return (
    <section className="section">
      <div className="wrap taro-result">
        <p className="hero__eyebrow">หมวด {categoryName(reading.category)} · {reading.cards.length} ใบ</p>
        <h1 className="display-latin taro-result__title">คำทำนายของคุณ</h1>
        {reading.question && <blockquote className="taro-question">“{reading.question}”</blockquote>}

        <div className="taro-cards">
          {reading.cards.map((c) => (
            <figure key={c.slug} className="taro-cardf">
              <div className={`taro-cardimg ${c.isReversed ? "is-rev" : ""}`}>
                <Image
                  src={`/cards/${c.slug}.webp`}
                  alt={`${cardBySlug.get(c.slug)?.nameEn ?? c.name}${c.isReversed ? " กลับหัว" : ""}`}
                  width={200}
                  height={335}
                  sizes="(max-width: 640px) 45vw, 200px"
                />
              </div>
              <figcaption>
                <span className="taro-cardpos">{c.position}</span>
                <strong>{cardBySlug.get(c.slug)?.nameEn ?? c.name}</strong>
                {c.isReversed && <em> ไพ่กลับหัว</em>}
              </figcaption>
            </figure>
          ))}
        </div>

        <div className="taro-summary">
          <h2>ภาพรวม</h2>
          <p>{reading.summary}</p>
        </div>

        <div className="taro-sections">
          {reading.sections.map((s, i) => (
            <article key={i} className="taro-section">
              <h3>{s.title}</h3>
              <p>{s.body}</p>
            </article>
          ))}
        </div>

        {reading.soulmate && (
          <div className="taro-soul">
            <h2>โปรไฟล์เนื้อคู่</h2>
            <dl>
              <div><dt>ตัวตนและใจ</dt><dd>{reading.soulmate.profile}</dd></div>
              <div><dt>จังหวะเวลา</dt><dd>{reading.soulmate.timing}</dd></div>
              <div><dt>สัญญาณรู้จัก</dt><dd>{reading.soulmate.recognition}</dd></div>
            </dl>
          </div>
        )}

        <div className="taro-advice">
          <h2>สิ่งที่พี่หมออยากบอก</h2>
          <p>{reading.advice}</p>
        </div>

        <Feedback readingId={reading.id} />

        <div className="taro-result__acts">
          <Link className="btn btn--gold" href="/free">เปิดไพ่อีกครั้ง</Link>
          <a className="btn btn--line" href={`/api/share/${reading.id}`} download>
            บันทึกภาพแชร์
          </a>
          <Link className="btn btn--ghost" href="/services">จองคิวอ่านเจาะลึก</Link>
        </div>

        <p className="taro-note">
          ผลนี้อ่านจากไพ่ที่คุณเปิด ไม่ใช่คำพยากรณ์ที่รับประกันอนาคต —
          ใช้เป็นกระจกส่องใจ แล้วตัดสินใจด้วยตัวเองเสมอ
          {reading.source === "db" && ` (คำทำนายนี้มาจากคลังความหมายของเว็บ${reading.spread === "soulmate" ? " · ยังไม่มีโปรไฟล์เนื้อคู่รวม เพราะระบบ AI ไม่ทำงานในรอบนี้" : ""})`}
        </p>
      </div>
    </section>
  );
}
