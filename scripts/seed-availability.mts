// One-off: seed the weekly availability grid (Mon–Sat 10:00–18:00, Sun closed).
// Idempotent by Name (weekday label).
import { readFileSync } from "node:fs";

const key = readFileSync(new URL("../.env.local", import.meta.url), "utf8")
  .match(/NOTION_API_KEY=(.*)/)![1]
  .trim();
const H = {
  Authorization: "Bearer " + key,
  "Notion-Version": "2025-09-03",
  "Content-Type": "application/json",
};
const DS = "42160f08-01b5-81e2-aeb9-000b220d0533"; // ตารางว่าง (เว็บ)
const NAMES = ["อาทิตย์", "จันทร์", "อังคาร", "พุธ", "พฤหัสบดี", "ศุกร์", "เสาร์"];

const rt = (s: string) => ({ rich_text: [{ type: "text", text: { content: s } }] });

const known = new Map<string, string>();
const q = await fetch(`https://api.notion.com/v1/data_sources/${DS}/query`, {
  method: "POST",
  headers: H,
  body: JSON.stringify({ page_size: 20 }),
});
const jq = (await q.json()) as { results?: { id: string; properties: Record<string, { title?: { plain_text: string }[] }> }[] };
for (const p of jq.results ?? []) {
  const t = (p.properties.Name?.title ?? []).map((x) => x.plain_text).join("");
  if (t) known.set(t, p.id);
}

let created = 0;
for (const [weekday, label] of NAMES.entries()) {
  const properties = {
    Name: { title: [{ type: "text", text: { content: label } }] },
    weekday: { number: weekday },
    open: { checkbox: weekday !== 0 },
    start_time: rt("10:00"),
    end_time: rt("18:00"),
    slot_minutes: { number: 60 },
  };
  const id = known.get(label);
  const r = id
    ? await fetch(`https://api.notion.com/v1/pages/${id}`, { method: "PATCH", headers: H, body: JSON.stringify({ properties }) })
    : await fetch("https://api.notion.com/v1/pages", {
        method: "POST",
        headers: H,
        body: JSON.stringify({ parent: { data_source_id: DS }, properties }),
      });
  if (!r.ok) console.log("FAIL", label, r.status, (await r.text()).slice(0, 140));
  else if (!id) created++;
}
console.log("availability rows: created", created, "updated", NAMES.length - created);
