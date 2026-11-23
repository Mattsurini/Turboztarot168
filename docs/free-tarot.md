# Free tarot engine

Everything added for `/free`, the AI layer, and booking slots. Read
`docs/adr/0002-free-tarot-and-slots.md` first — it records why availability is
derived rather than synced to Google Calendar.

## Layout

| Path | What it is |
|---|---|
| `lib/tarot/deck/*.ts` | The 78-card RWS deck with Thai meanings, in code. Typechecked, no network. |
| `lib/tarot/spread.ts` | Spread definitions, seeded shuffle, DB-only reading renderer. |
| `lib/tarot/prompts.ts` | System prompt, user-template builder, Zod response schema, `PROMPT_VERSION`. |
| `lib/tarot/ai.ts` | Provider adapter (any OpenAI-compatible endpoint), retry, JSON extraction. |
| `lib/tarot/engine.ts` | Reservation → draw → interpret → store. Refund only on total failure. |
| `lib/tarot/visitor.ts` | Anonymous visitor id (Secure HttpOnly cookie) → HMAC hash. |
| `lib/quota.ts` | 3/day per visitor, Bangkok day, atomic reserve, refund, rate limiter. |
| `lib/availability.ts` | Slot derivation from the Notion weekday grid. |
| `lib/tarot/admin-data.ts` | Admin reads for cards / prompts / availability / readings. |
| `app/free/**` | `/free` and `/free/result/[id]`. |
| `app/api/{reading,quota,feedback,booking,availability,share}` | Route handlers. |
| `app/admin/(dashboard)/{cards,ai,availability}` | Admin screens. |
| `public/cards/*.webp` | 78 PD card images, 400px, ~6.4 MB total (see `docs/card-images.md`). |
| `migrations/0001_init.sql` | D1 schema: readings, feedback, rate. |
| `scripts/seed-cards.mts` | Seeds/updates the 78 cards into Notion. Idempotent by slug. |
| `scripts/seed-availability.mts` | Seeds the 7 weekday availability rows. |

## Free quota

3 readings per visitor per day, shared across one-card, three-card and soulmate.
Day boundary is `Asia/Bangkok`. No registration: a random id goes into a Secure
HttpOnly cookie (`tz_vid`), and only its HMAC is stored. Reservation is a single
`INSERT … SELECT … WHERE (count < 3) RETURNING id`, so two concurrent requests
cannot both take the last slot, and re-posting the same reading id is idempotent.
A unit is refunded only when no reading at all could be produced.

Note: D1 reports `changes: 0` for `INSERT … SELECT`. The reservation uses
`RETURNING`, not the change count — there is a regression test for this.

## AI layer

Set `AI_API_KEY` (plus optional `AI_BASE_URL`, `AI_MODEL` — default DeepSeek).
Without a key the app is fully functional: readings come from the card meanings in
`lib/tarot/deck` and `/admin` shows "AI ยังไม่ตั้งค่า".

The model must return the `ReadingSchema` JSON. Two attempts, 40s timeout each,
then the database reading. Prompts live in `lib/tarot/prompts.ts` (versioned with
`PROMPT_VERSION`, stored on every reading); the Notion `พรอมป์ AI (เว็บ)` data
source is where the reader can draft replacements before they are moved into code.

## Availability and booking

Notion `ตารางว่าง (เว็บ)`: one row per weekday with `open`, `start_time`,
`end_time`, `slot_minutes`, `blackout`. Slots are derived on read; nothing is
stored per slot. Times are naive `HH:MM` on the assumption of a single timezone
(`Asia/Bangkok`), which is what this business actually operates in.

Submitting a slot writes a booking row with status `รอตรวจสอบ`. The public
calendar excludes that status, so an unconfirmed request is invisible. It does
still block its slot — `/api/availability` reads `getBookingsAll`, so nobody can
take a time that is awaiting a decision. Confirmation stays in LINE.

## Migrations

```bash
npm run db:migrate:local          # local miniflare sqlite
wrangler d1 migrations apply turboztarot168-db --remote   # production
```

Replace the placeholder `database_id` in `wrangler.jsonc` with the id from
`wrangler d1 create turboztarot168-db` before deploying.

## Seeding Notion

```bash
node --experimental-strip-types scripts/seed-cards.mts
node --experimental-strip-types scripts/seed-availability.mts
```

Both are idempotent: they match on slug / weekday label and update instead of
inserting duplicates.

## Checks

```bash
npm test        # node:test — quota, deck, prompts, availability
npm run typecheck
npm run lint
npm run build
```

## Known limitations

- 156 Thai interpretations were drafted for this build. They are usable, but the
  reader should pass over them once for tone and theological accuracy — admin
  editing exists for exactly that.
- Card images in the share image are omitted: `next/og` blocks fetching this
  site's own origin (SSRF guard). The share card shows names and orientations.
- `/free` reads the deck from code. Notion card rows exist for admin editing, but
  the runtime does not yet read overrides from them — wiring that is the next step
  if the reader starts rewriting meanings.
- No streaming: readings arrive as one validated JSON response.
- Rate limits are per-IP fixed windows in D1, not Cloudflare WAF rules.
