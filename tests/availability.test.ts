import { test } from "node:test";
import assert from "node:assert/strict";
import { monthSlots, slotsForDay, type DayAvailability } from "../lib/availability.ts";

const day = (over: Partial<DayAvailability> = {}): DayAvailability => ({
  weekday: 1,
  open: true,
  start: "10:00",
  end: "18:00",
  slotMinutes: 60,
  ...over,
});

test("slots step from start and never overflow the window", () => {
  assert.deepEqual(slotsForDay(day()), ["10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"]);
  assert.deepEqual(slotsForDay(day({ start: "10:00", end: "12:30", slotMinutes: 45 })), ["10:00", "10:45", "11:30"]);
});

test("closed or malformed config yields nothing, not wrong slots", () => {
  assert.deepEqual(slotsForDay(day({ open: false })), []);
  assert.deepEqual(slotsForDay(day({ start: "18:00", end: "10:00" })), []);
  assert.deepEqual(slotsForDay(day({ start: "25:00" })), []);
  assert.deepEqual(slotsForDay(day({ start: "", end: "" })), []);
  assert.deepEqual(slotsForDay(day({ slotMinutes: 0 })), slotsForDay(day()));
});

test("only open weekdays appear, and booked times are removed", () => {
  // November 2026: the 2nd is a Monday.
  const avail = [day({ weekday: 1 }), day({ weekday: 3, open: false })];
  const view = monthSlots(2026, 11, avail, new Set(["2026-11-02T10:00"]));
  assert.ok(view.every((d) => d.weekday === 1));
  const first = view.find((d) => d.date === "2026-11-02");
  assert.equal(first?.slots.length, 7);
  assert.ok(!first?.slots.includes("10:00"));
});

test("blackout dates drop entirely", () => {
  const avail = [day({ weekday: 1 })];
  assert.ok(!monthSlots(2026, 11, avail, new Set(), ["2026-11-02"]).some((d) => d.date === "2026-11-02"));
});

test("a fully booked day disappears from the month", () => {
  const avail = [day({ weekday: 1, start: "10:00", end: "11:00" })];
  const taken = new Set(["2026-11-02T10:00"]);
  assert.ok(!monthSlots(2026, 11, avail, taken).some((d) => d.date === "2026-11-02"));
});
