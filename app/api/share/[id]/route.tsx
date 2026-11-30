import { ImageResponse } from "next/og";
import { loadReading } from "@/lib/tarot/engine";
import { categoryName } from "@/lib/tarot/categories";
import { cardBySlug } from "@/lib/tarot/deck";
import { analyzeSpread } from "@/lib/tarot/reading-view.ts";

export const runtime = "nodejs";
export const size = { width: 1080, height: 1350 };
export const contentType = "image/png";

/**
 * Share card: brand, the cards drawn with their orientations, and a one-line
 * summary. Never the question text or any visitor id — a share must not leak
 * what the person asked. Card art is left out on purpose: next/og fetches images
 * over the network and its SSRF guard blocks this site's own origin.
 */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reading = await loadReading(id);
  if (!reading) return new Response("not found", { status: 404 });

  const gold = "#c5973f";
  const ivory = "#f4ede1";
  const dim = "#8d7d68";
  const line = reading.summary.length > 130 ? `${reading.summary.slice(0, 127)}…` : reading.summary;
  const pattern = analyzeSpread(
    reading.cards.flatMap((c) => {
      const card = cardBySlug.get(c.slug);
      return card
        ? [{ slug: card.slug, name: card.name, keywords: card.keywords, num: card.num, suit: card.suit, arcana: card.arcana }]
        : [];
    })
  ).patterns[0];
  const patternLine = pattern.length > 110 ? `${pattern.slice(0, 107)}…` : pattern;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "linear-gradient(160deg,#0b0b0d 0%,#17130f 55%,#0b0b0d 100%)",
          padding: 72,
          color: ivory,
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", fontSize: 38, letterSpacing: 7, color: gold }}>TURBOZTAROT</div>
          <div style={{ display: "flex", fontSize: 26, color: dim }}>
            {categoryName(reading.category)} · {reading.cards.length} ใบ
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          {reading.cards.map((c, i) => (
            <div
              key={c.slug}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 20,
                borderLeft: `3px solid ${c.isReversed ? "#8b0000" : gold}`,
                paddingLeft: 22,
              }}
            >
              <div style={{ display: "flex", fontSize: 20, color: dim, width: 156 }}>{c.position}</div>
              <div style={{ display: "flex", fontSize: 30, color: ivory }}>
                {cardBySlug.get(c.slug)?.nameEn ?? c.name}
                {c.isReversed ? " · กลับหัว" : ""}
              </div>
              <div style={{ display: "flex", fontSize: 18, color: dim, marginLeft: "auto" }}>
                {String(i + 1).padStart(2, "0")}
              </div>
            </div>
          ))}
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ display: "flex", fontSize: 24, lineHeight: 1.5, color: gold }}>รูปแบบสำรับ: {patternLine}</div>
          <div style={{ display: "flex", fontSize: 32, lineHeight: 1.5, color: ivory }}>{line}</div>
          <div style={{ display: "flex", fontSize: 22, color: dim }}>
            เปิดไพ่ฟรีที่ Turboztarot · คำทำนายเชิงสัญลักษณ์ ไม่ใช่คำยืนยันอนาคต
          </div>
        </div>
      </div>
    ),
    size
  );
}
