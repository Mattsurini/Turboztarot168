import { requireNotion } from "../notion.ts";
import type { Db } from "../db";

/**
 * Admin reads for the tarot data sources. Separate from lib/tarot/deck (the
 * runtime deck): the admin list is the source of truth for editing, and shows
 * inactive rows the runtime ignores.
 */
export type AdminCard = {
  id: string;
  slug: string;
  name: string;
  keywords: string;
  upright: string;
  reversed: string;
  suit: string;
  active: boolean;
};

export type AdminPrompt = {
  id: string;
  name: string;
  key: string;
  version: number;
  active: boolean;
  system: string;
  userTemplate: string;
};

export type AdminAvailability = {
  id: string;
  name: string;
  weekday: number;
  open: boolean;
  start: string;
  end: string;
  slotMinutes: number;
  blackout: string;
};

type Props = Record<
  string,
  {
    title?: { plain_text: string }[];
    rich_text?: { plain_text: string }[];
    number?: number | null;
    checkbox?: boolean;
    select?: { name: string } | null;
  }
>;

function text(p: Props, k: string): string {
  return (p[k]?.rich_text ?? []).map((t) => t.plain_text).join("");
}

async function query(ds: string | undefined): Promise<{ id: string; properties: Props }[]> {
  if (!ds) return [];
  const res = await requireNotion().dataSources.query({ data_source_id: ds, page_size: 100 });
  return res.results.flatMap((r) =>
    r.object === "page" && "properties" in r
      ? [{ id: r.id, properties: r.properties as Props }]
      : []
  );
}

export async function getAdminCards(): Promise<AdminCard[]> {
  const rows = await query(process.env.NOTION_CARDS_DB);
  return rows.map(({ id, properties: p }) => ({
    id,
    slug: text(p, "slug"),
    name: (p.Name?.title ?? []).map((t) => t.plain_text).join(""),
    keywords: text(p, "keywords"),
    upright: text(p, "upright"),
    reversed: text(p, "reversed"),
    suit: p.suit?.select?.name ?? "",
    active: p.active?.checkbox ?? true,
  }));
}

export async function getAdminPrompts(): Promise<AdminPrompt[]> {
  const rows = await query(process.env.NOTION_PROMPTS_DB);
  return rows.map(({ id, properties: p }) => ({
    id,
    name: (p.Name?.title ?? []).map((t) => t.plain_text).join(""),
    key: text(p, "key"),
    version: p.version?.number ?? 1,
    active: p.active?.checkbox ?? true,
    system: text(p, "system"),
    userTemplate: text(p, "user_template"),
  }));
}

export async function getAdminAvailability(): Promise<AdminAvailability[]> {
  const rows = await query(process.env.NOTION_AVAILABILITY_DB);
  return rows
    .map(({ id, properties: p }) => ({
      id,
      name: (p.Name?.title ?? []).map((t) => t.plain_text).join(""),
      weekday: p.weekday?.number ?? 0,
      open: p.open?.checkbox ?? false,
      start: text(p, "start_time"),
      end: text(p, "end_time"),
      slotMinutes: p.slot_minutes?.number ?? 60,
      blackout: text(p, "blackout"),
    }))
    .sort((a, b) => a.weekday - b.weekday);
}

export type AdminReading = {
  id: string;
  kind: string;
  day: string;
  status: string;
  source: string | null;
  created_at: string;
  rating: number | null;
  comment: string | null;
};

/** Readings + feedback from D1. Never returns the visitor hash — admins do not need it. */
export async function getAdminReadings(db: Db): Promise<AdminReading[]> {
  // D1's .all() resolves to { results: [...] }, not a bare array.
  const res = await db
    .prepare(
      `SELECT r.id, r.kind, r.day, r.status, r.source, r.created_at,
              f.rating, f.comment
       FROM readings r LEFT JOIN feedback f ON f.reading_id = r.id
       ORDER BY r.created_at DESC LIMIT 200`
    )
    .bind()
    .all<AdminReading>();
  return res.results ?? [];
}
