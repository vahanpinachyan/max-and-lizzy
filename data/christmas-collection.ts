import type { Locale } from "@/lib/i18n/locales";
import type { Product } from "@/types";
import { getProductsBySlugs, getBestsellers, getFeaturedProducts } from "@/data/products";

/**
 * What goes in the Christmas Collection.
 *
 * The shop's own list, given by article number and looked up in the
 * catalogue. To change it, add or remove a slug below and nothing else; the
 * order here is the order they appear on the page.
 *
 * Sixteen of the numbers the shop sent are not in the catalogue and so are
 * not here: 12236, 14135, 14136, 14151, 14167, 14168, 14175, 15555, 15570,
 * 51491, 58718, 59961, 59964, 61883, 80314 and 80601.
 *
 * A slug that no longer exists is skipped rather than breaking the page, and
 * if that leaves the collection short, bestsellers and featured products fill
 * the gap — so the page is never empty in front of a customer, whatever
 * happens to the catalogue.
 */
/**
 * The order is merchandising, not arithmetic.
 *
 * It used to follow the article numbers the shop sent, which opened the
 * collection with the 60,000 and the 85,000 piece — on a phone those two are
 * the entire first screen. The median toy here is 12,800 and twenty of the
 * thirty are under 15,000, so that opening told every visitor the opposite of
 * the truth about what the collection costs.
 *
 * Now it opens on Father Christmas and the small, giftable toys, keeps the
 * nativity figures together, and builds to the rocking horses, ride-ons and
 * the pedal car at the end — a crescendo for whoever keeps scrolling rather
 * than a wall for everyone who doesn't. The trailing comment on each line is
 * the article number; prices are the ones in the catalogue when this order
 * was set, and are here to make the shape of the list legible, not to be
 * read as current.
 */
export const CHRISTMAS_PICKS = [
  // Christmas itself, and the small things, first.
  "holztiger-father-christmas", // 80318 · 8,800
  "goki-humming-top-forest-friends", // 53780 · 5,800
  "holztiger-angel-with-star", // 80288 · 6,000
  "goki-kaleidoscope-with-melody", // 14156 · 7,500
  "goki-doctors-case", // 51009 · 13,800
  "goki-music-box-ballerina-with-drawer", // 15566 · 14,500
  "holztiger-baby-jesus-in-manger", // 80310 · 8,200
  "goki-humming-top-lifestyle-mallow", // 53797 · 9,400
  "goki-dolls-house-living-room-set", // 51904 · 12,800
  "goki-kaleidoscope-large-with-rotating-chamber", // 14057 · 5,200
  // The rest of the nativity, kept together.
  "holztiger-archangel", // 80299 · 7,900
  "holztiger-shepherd-with-staff", // 80316 · 8,200
  "holztiger-king", // 80237 · 8,000
  "holztiger-queen", // 80238 · 8,000
  "holztiger-joseph", // 80297 · 8,200
  "holztiger-noahs-wife", // 80345 · 8,200
  // Stocking fillers and the middle of the range.
  "goki-telescope-pirates", // 60714 · 4,000
  "goki-kaleidoscope-pirates", // 60861 · 3,800
  "goki-dolls-house-furniture-childrens-room", // 51905 · 12,800
  "goki-dolls-furniture-childrens-room", // 51953 · 13,500
  "goki-crocodile-music-station", // 61854 · 19,500
  "goki-activity-cube", // 58735 · 24,000
  // The presents that get wrapped last and opened first.
  "goki-portable-dollhouse-eco", // 51458 · 37,000
  "rocking-motorcycle", // 53837 · 38,000
  "wooden-rocking-horse", // 53933 · 39,500
  "goki-tiny-house-hygge", // 51477 · 60,000
  "ride-on-vehicle-blue", // 14166 · 69,000
  "goki-ride-on-car-black", // 14164 · 69,000
  "goki-dolls-house-3-floors", // 51957 · 85,000
  "goki-pedal-car-red-1938", // 14062 · 140,000
] as const;

/**
 * Price bands for the collection.
 *
 * "What can I get for ten thousand?" is the question a present-buyer is
 * actually asking, and the catalogue answers it well — most of the collection
 * sits under 15,000. The boundaries are round numbers in dram rather than
 * quantiles of the current list, so the bands mean the same thing to a
 * shopper from one week to the next even as stock changes.
 *
 * `id` goes in the URL (`/shop/christmas?price=under-10000`) so a band is a
 * link the shop can send someone, not a setting they have to find.
 */
export const CHRISTMAS_PRICE_BANDS = [
  { id: "under-10000", minAmd: 0, maxAmd: 10_000 },
  { id: "10000-25000", minAmd: 10_000, maxAmd: 25_000 },
  { id: "over-25000", minAmd: 25_000, maxAmd: Infinity },
] as const;

export type ChristmasPriceBandId = (typeof CHRISTMAS_PRICE_BANDS)[number]["id"];

export function isChristmasPriceBandId(value: unknown): value is ChristmasPriceBandId {
  return CHRISTMAS_PRICE_BANDS.some((band) => band.id === value);
}

/**
 * Upper bound is exclusive, so a toy at exactly 10,000 lands in the middle
 * band and never in two bands at once.
 */
export function inChristmasPriceBand(product: Product, bandId: ChristmasPriceBandId): boolean {
  const band = CHRISTMAS_PRICE_BANDS.find((b) => b.id === bandId);
  if (!band) return true;
  return product.priceAmd >= band.minAmd && product.priceAmd < band.maxAmd;
}

/** How few products are too few to call it a collection. */
const MIN_PRODUCTS = 6;

export async function getChristmasProducts(locale: Locale = "en"): Promise<Product[]> {
  const picked = await getProductsBySlugs([...CHRISTMAS_PICKS], locale);
  if (picked.length >= MIN_PRODUCTS) return picked;

  const seen = new Set(picked.map((p) => p.slug));
  const [bestsellers, featured] = await Promise.all([
    getBestsellers(locale),
    getFeaturedProducts(locale),
  ]);

  const filler = [...bestsellers, ...featured].filter((p) => {
    if (seen.has(p.slug)) return false;
    seen.add(p.slug);
    return true;
  });

  return [...picked, ...filler].slice(0, CHRISTMAS_PICKS.length);
}
