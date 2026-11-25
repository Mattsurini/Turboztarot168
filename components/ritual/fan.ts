/**
 * Pure fan geometry for the ritual card spread. Kept free of React/DOM so it is
 * unit-testable: given a viewport width it returns the layered half-circle the
 * 78 cards open into. Visual only — never feeds the server draw.
 */
export type FanCard = { x: number; y: number; rotate: number };
export type FanLayer = { count: number; cards: FanCard[]; pivotLift: number };

/** Breakpoints confirmed in planning: 1 layer ≥1024, 2 layers 640–1023, 3 layers <640. */
export function layerCount(widthPx: number): number {
  if (widthPx >= 1024) return 1;
  if (widthPx >= 640) return 2;
  return 3;
}

/** Arc span (deg) for a row of `n` cards — wider for dense rows so it reads as one fan. */
function spanFor(n: number): number {
  if (n >= 60) return 150;
  if (n >= 30) return 125;
  return 105;
}

const DEG = Math.PI / 180;

/**
 * Split the full deck into `layerCount(widthPx)` rows, each a half-circle opening
 * upward from a shared pivot (bottom-centre). Higher rows are smaller and lifted
 * so they stack like a reader's overlapping hands. y is negative = above pivot.
 * The radius is clamped to the viewport so the outermost cards never spill past
 * the screen edges on phones.
 */
export function fanLayout(widthPx: number, total = 78): FanLayer[] {
  const layers = layerCount(widthPx);
  const per = Math.ceil(total / layers);
  const out: FanLayer[] = [];
  for (let l = 0; l < layers; l++) {
    const count = l === layers - 1 ? total - per * l : per;
    const span = spanFor(count) * DEG;
    const cardW = widthPx >= 1024 ? 96 : 84;
    const cardH = cardW * 1.5;
    const halfDiag = Math.hypot(cardW / 2, cardH / 2);
    // furthest a rotated card corner may reach: half the screen minus margin and the card's own half-diagonal
    const maxReach = (widthPx - 16) / 2 - halfDiag;
    const radius = Math.min(250 - l * 26, maxReach / Math.sin(span / 2));
    const cards: FanCard[] = [];
    for (let i = 0; i < count; i++) {
      const t = count === 1 ? 0.5 : i / (count - 1);
      const a = -span / 2 + span * t;
      cards.push({ x: radius * Math.sin(a), y: -radius * Math.cos(a), rotate: a / DEG });
    }
    out.push({ count, cards, pivotLift: l * 30 });
  }
  return out;
}

/**
 * Horizontal row of the picked cards, centred above the fan. The gap is clamped
 * so a 5-card spread still fits narrow phones (cards are ~84–104px wide).
 */
export function rowSlot(index: number, total: number, widthPx: number): { x: number; y: number } {
  const cardW = widthPx >= 1024 ? 104 : 84;
  const base = widthPx >= 1024 ? 170 : widthPx >= 640 ? 130 : 92;
  const maxSpan = widthPx - cardW - 24; // keep the row inside the viewport with margin
  const gap = Math.min(base, Math.max(56, maxSpan / Math.max(total - 1, 1)));
  const x = (index - (total - 1) / 2) * gap;
  // y is relative to the stage centre; the row sits well above the fan
  return { x, y: widthPx < 640 ? -170 : -150 };
}
