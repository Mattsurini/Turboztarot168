export type Suit = "wands" | "cups" | "swords" | "pentacles" | "none";

export type Card = {
  slug: string;
  name: string;
  nameEn: string;
  arcana: "major" | "minor";
  suit: Suit;
  num: number;
  keywords: string;
  upright: string;
  reversed: string;
};

/** [slug, name, nameEn, suit, num, keywords, upright, reversed] */
export type CardRow = [string, string, string, Suit, number, string, string, string];
