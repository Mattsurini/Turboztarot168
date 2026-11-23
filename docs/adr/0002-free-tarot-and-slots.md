# ADR-0002 — Free tarot, availability slots, and private booking requests

Supersedes the parts of ADR-0001 that said this business has no concept of a free
slot and that the public calendar may show every customer nickname.

**Status**: accepted (2026-11-24)

## Context

ADR-0001 kept the web as a doorway: customers booked in LINE, the reader recorded
every queue entry by hand in admin, and the public calendar read live from Notion
showing unfinished queues. It explicitly rejected Google Calendar and an
availability model, on the grounds that the reader takes any day and announces
rest days on Instagram.

The product brief for this phase asks for selectable booking slots, a free 78-card
tarot engine with an AI layer, a five-card soulmate reading, and a private path for
customer data. Two of those contradict ADR-0001 directly. The rest are additions
ADR-0001 never considered.

## Decision

1. **Availability is derived, not stored.** Notion "ตารางว่าง (เว็บ)" holds one row
   per weekday: open flag, start, end, slot step, blackout dates. Slots are
   computed on read (`lib/availability.ts`). No Google Calendar, no OAuth, no second
   source of truth. The reader's real schedule stays the only authority — the grid
   is an opening-hours template, not a calendar integration.
2. **A slot request is not a booking.** Submitting the form writes a Notion row with
   status `รอตรวจสอบ`. The public calendar (`getBookingsForCalendar`) excludes that
   status, so a request is invisible until the reader promotes it to `รับคิวแล้ว`.
   Confirmation still happens in LINE, as ADR-0001 required.
3. **`รอตรวจสอบ` joins the status cycle**, ahead of `รับคิวแล้ว`. Admin shows four
   statuses; the existing legacy mappings (รอ / ยืนยันแล้ว / เสร็จสิ้น) are untouched.
4. **Pending requests still block their slot.** `/api/availability` reads
   `getBookingsAll`, not the public calendar, so two visitors cannot claim the same
   time while the reader is deciding.
5. **Nicknames stay public on the queue calendar.** The reader already accepted
   this in ADR-0001 and reconfirmed it for this phase. What changed instead is that
   unconfirmed requests never reach the public calendar at all.
6. **Per-visitor state lives in D1, authored content in Notion.** Quota
   reservations, reading results, feedback and rate counters are high-write and go
   to D1 (`migrations/0001_init.sql`). Cards, spreads, prompts, availability,
   articles, services and bookings stay in Notion where the reader can edit them.
7. **Card art is public-domain 1909 RWS only** (`docs/card-images.md`). Modern
   recolourings are still in copyright and must not be substituted.
8. **The AI layer is an adapter with a database fallback.** Any OpenAI-compatible
   endpoint via `AI_BASE_URL` / `AI_MODEL` / `AI_API_KEY`, Zod-validated JSON, two
   attempts, then the stitched card meanings. A missing key is a supported state,
   not an error: admin shows "AI ยังไม่ตั้งค่า" and readings are served from the
   knowledge base.

## Consequences

- The reader now has two places to work: Notion's own UI (content) and `/admin`
  (queue, cards, availability, readings log).
- The public queue calendar hides a status the admin shows, so a request that never
  gets promoted silently holds a slot. Admin needs the `รอตรวจสอบ` status visible —
  which it is, first in the dropdown.
- Three free readings per visitor per Bangkok day, shared across one-card,
  three-card and soulmate. Refunds only when nothing at all could be produced.
- Deploying requires a real D1 `database_id` in `wrangler.jsonc` and
  `wrangler d1 migrations apply` (or the `db:migrate:local` script for local runs).
