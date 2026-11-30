import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { loadReading } from "@/lib/tarot/engine";
import { categoryName } from "@/lib/tarot/categories";
import { cardBySlug } from "@/lib/tarot/deck";
import { analyzeSpread, shortKeywords, type ViewCard } from "@/lib/tarot/reading-view";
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

  const viewCards: ViewCard[] = reading.cards.flatMap((c) => {
    const card = cardBySlug.get(c.slug);
    return card
      ? [{ slug: card.slug, name: card.name, keywords: card.keywords, num: card.num, suit: card.suit, arcana: card.arcana }]
      : [];
  });
  const analysis = analyzeSpread(viewCards);
  const quick = reading.cards
    .map((c) => {
      const card = cardBySlug.get(c.slug);
      return card ? shortKeywords(card) : c.name;
    })
    .join(" · ");
  const modeLine =
    reading.source === "db"
      ? "โหมดผู้มาเยือน: คำทำนายนี้มาจากความหมายพื้นฐานของไพ่"
      : "โหมดผู้มาเยือน: คำทำนายนี้สร้างด้วย AI จากความหมายพื้นฐานของไพ่";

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
                  loading="eager"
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

        <div className="taro-reading-grid">
          <div className="taro-reading">
            <h2 className="taro-reading__head">คำทำนาย</h2>

            <div className="taro-quick">
              <span>สรุปสั้นๆ</span>
              <p>{quick}</p>
            </div>

            <div className="taro-sections">
              {reading.sections.map((s, i) => (
                <article key={i} className="taro-section">
                  <h3>{s.title}</h3>
                  <p>{s.body}</p>
                </article>
              ))}
            </div>

            <div className="taro-overview">
              <h3>ภาพรวมสำรับ</h3>
              <p>{analysis.patterns.join(" ")}</p>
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

            <p className="taro-mode">{modeLine}</p>
            <Feedback readingId={reading.id} />
          </div>

          <aside className="taro-why">
            <h2 className="taro-why__head"><span aria-hidden="true">◎</span> ทำไมถึงอ่านแบบนี้</h2>

            <h3>ไพ่แต่ละตำแหน่ง</h3>
            <ul className="taro-why__cards">
              {reading.cards.map((c) => {
                const card = cardBySlug.get(c.slug);
                return (
                  <li key={c.slug}>
                    <span className="taro-why__pos">{c.position}</span>
                    <strong>{card?.name ?? c.name}</strong>
                    <span className="taro-pill">{card ? shortKeywords(card) : c.name}</span>
                  </li>
                );
              })}
            </ul>

            <h3>รูปแบบของทั้งสำรับ</h3>
            <ul className="taro-why__patterns">
              {analysis.patterns.map((p, i) => <li key={i}>{p}</li>)}
            </ul>
          </aside>
        </div>

        <div className="taro-result__acts">
          <Link className="btn btn--gold" href="/free">สุ่มใหม่</Link>
          <a className="btn btn--line" href={`/api/share/${reading.id}`} download>
            บันทึกภาพแชร์
          </a>
          <Link className="btn btn--ghost" href="/services">จองคิวอ่านเจาะลึก</Link>
        </div>

        <p className="taro-note">
          ผลนี้อ่านจากไพ่ที่คุณเปิด ไม่ใช่คำพยากรณ์ที่รับประกันอนาคต —
          ใช้เป็นกระจกส่องใจ แล้วตัดสินใจด้วยตัวเองเสมอ
        </p>
      </div>
    </section>
  );
}
