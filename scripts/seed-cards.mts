// One-off: seed the 78 cards from lib/tarot/deck into the Notion "ไพ่ (เว็บ)"
// data source so the admin can edit meanings. Idempotent by slug.
import { readFileSync } from "node:fs";
import { DECK } from "../lib/tarot/deck/index.ts";

const key = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
  .match(/NOTION_API_KEY=(.*)/)![1]
  .trim();
const H = {
  Authorization: "Bearer " + key,
  "Notion-Version": "2025-09-03",
  "Content-Type": "application/json",
};
const DS = "42160f08-01b5-81e5-922e-000b5d385f5c"; // ไพ่ (เว็บ)

const rt = (s: string) => ({ rich_text: [{ type: "text", text: { content: s.slice(0, 1900) } }] });

async function existing(): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  let cursor: string | undefined;
  do {
    const r = await fetch(`https://api.notion.com/v1/data_sources/${DS}/query`, {
      method: "POST",
      headers: H,
      body: JSON.stringify({ page_size: 100, start_cursor: cursor }),
    });
    const j = (await r.json()) as {
      results?: { id: string; properties: Record<string, { rich_text?: { plain_text: string }[] }> }[];
      has_more?: boolean;
      next_cursor?: string;
    };
    for (const p of j.results ?? []) {
      const slug = (p.properties.slug?.rich_text ?? []).map((t) => t.plain_text).join("");
      if (slug) map.set(slug, p.id);
    }
    cursor = j.has_more ? j.next_cursor : undefined;
  } while (cursor);
  return map;
}

const known = await existing();
console.log("existing rows:", known.size);
let created = 0;

for (const [i, c] of DECK.entries()) {
  const properties = {
    Name: { title: [{ type: "text", text: { content: `${c.name} (${c.nameEn})` } }] },
    slug: rt(c.slug),
    arcana: { select: { name: c.arcana } },
    suit: { select: { name: c.suit } },
    num: { number: c.num },
    keywords: rt(c.keywords),
    upright: rt(c.upright),
    reversed: rt(c.reversed),
    image: { url: `/cards/${c.slug}.webp` },
    order: { number: i + 1 },
    active: { checkbox: true },
  };
  const pageId = known.get(c.slug);
  const r = pageId
    ? await fetch(`https://api.notion.com/v1/pages/${pageId}`, {
        method: "PATCH",
        headers: H,
        body: JSON.stringify({ properties }),
      })
    : await fetch("https://api.notion.com/v1/pages", {
        method: "POST",
        headers: H,
        body: JSON.stringify({ parent: { data_source_id: DS }, properties }),
      });
  if (!r.ok) {
    console.log("FAIL", c.slug, r.status, (await r.text()).slice(0, 160));
    continue;
  }
  if (!pageId) created++;
  if ((i + 1) % 20 === 0) console.log(`${i + 1}/78`);
}

console.log("deck:", DECK.length, "created:", created, "updated:", DECK.length - created);
