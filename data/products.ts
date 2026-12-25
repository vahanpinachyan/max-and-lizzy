import "server-only";
import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/db";
import type { Product, ProductImage, AgeRange, Category, ProductListing } from "@/types";
import type { Locale } from "@/lib/i18n/locales";
import type { Product as DbProduct } from "@prisma/client";
import { getRatingsMap } from "@/lib/reviews";
import { MATERIAL_GROUPS, productMaterialGroups } from "@/lib/materials";
import { PRODUCTS_CACHE_TAG, CACHE_SECONDS } from "@/lib/cache-tags";
import { activeSalePercent, salePriceFor } from "@/lib/pricing";

// Product data now lives in the database (see prisma/schema.prisma) so it
// can be managed from /admin instead of requiring a code change + deploy
// for every stock update or new toy. This file keeps the same function
// names the rest of the app already calls, so only two things changed at
// each call site: add `await`, and pass the current `locale`.
function pick(locale: Locale, en: string, hy: string | null, ru: string | null): string {
  if (locale === "hy") return hy || en;
  if (locale === "ru") return ru || en;
  return en;
}

/**
 * The columns a listing row carries: every product column except the heavy
 * text ones /shop never renders. Derived from DbProduct rather than written
 * out, so a new column is available here the moment Prisma knows about it.
 */
type DbListingRow = Omit<
  DbProduct,
  "description" | "descriptionHy" | "descriptionRu" | "safetyInfo"
>;

function mapListing(row: DbListingRow, locale: Locale): ProductListing {
  // A scheduled sale is applied here, on read, rather than being written into
  // priceAmd. This is the single place the rest of the app gets a price from —
  // product pages, cards, the cart, and checkout-validation.ts, which
  // re-derives what the customer is actually charged server-side instead of
  // trusting the basket. Discounting here therefore reaches the charge too; a
  // display-only discount would show a sale price and bill the full one.
  //
  // It is also recomputed per request. The cached fetchers above cache the raw
  // rows, not this mapping, so a sale still starts and ends on its boundary
  // rather than whenever the cache happens to turn over.
  const scheduledPercent = activeSalePercent(row);
  const onSale = scheduledPercent !== null;
  const effectivePrice = onSale ? salePriceFor(row, scheduledPercent) : row.priceAmd;
  // While a scheduled sale runs, the regular price is what gets struck
  // through, which is what already drives the "-X%" badge on a product card.
  const effectiveCompareAt = onSale
    ? (row.compareAtPriceAmd ?? row.priceAmd)
    : (row.compareAtPriceAmd ?? undefined);

  return {
    slug: row.slug,
    name: pick(locale, row.name, row.nameHy, row.nameRu),
    shortDescription: pick(locale, row.shortDescription, row.shortDescriptionHy, row.shortDescriptionRu),
    priceAmd: effectivePrice,
    compareAtPriceAmd: effectiveCompareAt,
    category: row.category as Category,
    subcategory: row.subcategory,
    ageRange: row.ageRange as AgeRange,
    materials: JSON.parse(row.materials),
    brand: row.brand,
    images: JSON.parse(row.images) as ProductImage[],
    inStock: row.inStock,
    sku: row.sku,
    featured: row.featured,
    bestseller: row.bestseller,
    newArrival: row.newArrival,
    onSale: row.onSale,
    relatedSlugs: row.relatedSlugs ? JSON.parse(row.relatedSlugs) : undefined,
    dimensions: row.dimensions ?? undefined,
    weightGrams: row.weightGrams ?? undefined,
    careInstructions: row.careInstructions ?? undefined,
    countryOfOrigin: row.countryOfOrigin ?? undefined,
    packageContents: row.packageContents ?? undefined,
    assemblyRequired: row.assemblyRequired ?? undefined,
    assemblyNote: row.assemblyNote ?? undefined,
    supervisionNote: row.supervisionNote ?? undefined,
    warranty: row.warranty ?? undefined,
    pickBy: (row.pickBy as "max" | "lizzy" | null) ?? undefined,
    pickNote: pick(locale, row.pickNote ?? "", row.pickNoteHy, row.pickNoteRu) || undefined,
  };
}

function mapProduct(row: DbProduct, locale: Locale): Product {
  return {
    ...mapListing(row, locale),
    description: pick(locale, row.description, row.descriptionHy, row.descriptionRu),
    safetyInfo: JSON.parse(row.safetyInfo),
  };
}

// Merges rating/reviewCount (computed from the Review table) onto already-
// mapped products with a single grouped query, instead of one query per card.
async function attachRatings<T extends { slug: string }>(products: T[]): Promise<T[]> {
  if (products.length === 0) return products;
  const ratings = await getRatingsMap(products.map((p) => p.slug));
  return products.map((p) => {
    const r = ratings.get(p.slug);
    return { ...p, rating: r?.average ?? null, reviewCount: r?.count ?? 0 };
  });
}

// Cached row fetchers. These sit under the exported accessors below so that
// callers keep the same signatures — only the database round trip is cached,
// and the locale mapping still runs per request on the cached rows.
//
// Careful with Date columns: unstable_cache serializes what it stores, so
// every Date comes back as an ISO string after the first request, while
// TypeScript still types it as Date. createdAt/updatedAt are only ever used
// for SQL ordering, so they are harmless — but the sale window columns are
// read, and comparing a Date against one of those strings coerces it to NaN,
// which makes every comparison false. That shipped once as a sale that could
// never end. activeSalePercent in lib/pricing.ts normalises both forms;
// anything else added here that reads a Date must do the same, or convert it
// inside the cached function.
//
// There is deliberately no cached reader for the full catalogue with its
// descriptions attached. That row set serialises to 1.97MB against the 2MB
// ceiling for a single data cache entry, so caching it would fail silently and
// go on failing as products are added. /shop, the only page that wanted it,
// reads cachedListingRows below instead; the per-slug and per-category entries
// cover the 700+ product pages that crawlers actually hammer.
const cachedProductRow = unstable_cache(
  async (slug: string) => prisma.product.findUnique({ where: { slug } }),
  ["product-row"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: CACHE_SECONDS },
);

const cachedCategoryRows = unstable_cache(
  async (category: string) => prisma.product.findMany({ where: { category }, orderBy: { createdAt: "asc" } }),
  ["product-rows-by-category"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: CACHE_SECONDS },
);

const cachedFlaggedRows = unstable_cache(
  async (flag: "featured" | "bestseller") =>
    prisma.product.findMany({ where: { [flag]: true }, orderBy: { createdAt: "asc" } }),
  ["product-rows-by-flag"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: CACHE_SECONDS },
);

const cachedRowsBySlugs = unstable_cache(
  async (slugs: string[]) => prisma.product.findMany({ where: { slug: { in: slugs } } }),
  ["product-rows-by-slugs"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: CACHE_SECONDS },
);

// Keyed on the category alone rather than on the exclusion list, so the whole
// catalogue shares two entries instead of one per product. The slugs to skip
// are filtered out in memory below — same result, far fewer cache entries.
const cachedRelatedCandidates = unstable_cache(
  async (category: string | null) =>
    prisma.product.findMany({
      where: category === null ? {} : { category },
      select: RELATED_SELECT,
    }),
  ["related-candidates"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: CACHE_SECONDS },
);

const cachedMaterialRows = unstable_cache(
  async () => prisma.product.findMany({ select: { materials: true } }),
  ["product-materials"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: CACHE_SECONDS },
);

const cachedBrandRows = unstable_cache(
  async () => prisma.product.findMany({ select: { brand: true }, distinct: ["brand"] }),
  ["product-brands"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: CACHE_SECONDS },
);

/**
 * Every product, minus the columns the shop listing never renders.
 *
 * This is the cached counterpart to getAllProducts, and the reason /shop no
 * longer touches the database on every view. Prisma's `omit` is used rather
 * than an explicit `select` so a column added later is included here without
 * anyone remembering to add it — only the four heavy text columns are named,
 * and they are the ones ProductListing drops.
 *
 * The size is the whole point: the full row set is 1.97MB against a 2MB
 * ceiling for one data cache entry, so caching it would have failed silently
 * and gone on failing as the catalogue grew. Without the descriptions it is
 * 0.96MB.
 */
const cachedListingRows = unstable_cache(
  async () =>
    prisma.product.findMany({
      omit: { description: true, descriptionHy: true, descriptionRu: true, safetyInfo: true },
      orderBy: { createdAt: "asc" },
    }),
  ["product-listing-rows"],
  { tags: [PRODUCTS_CACHE_TAG], revalidate: CACHE_SECONDS },
);

export async function getProductListings(locale: Locale = "en"): Promise<ProductListing[]> {
  const rows = await cachedListingRows();
  return attachRatings(rows.map((r) => mapListing(r, locale)));
}

export async function getAllProductSlugs(): Promise<string[]> {
  const rows = await prisma.product.findMany({ select: { slug: true } });
  return rows.map((r) => r.slug);
}

/**
 * Slug and image sources for every product, for the image sitemap.
 *
 * Two columns rather than getProductListings(): that still reads 42 columns
 * and then runs a second query for ratings, none of which a sitemap needs.
 *
 * Left uncached for the same reason as getAllProductSlugs: the only caller is
 * app/sitemap.ts, which already revalidates hourly, so this runs at most once
 * an hour and a second cache layer underneath would buy nothing. That matters
 * here — see lib/cache-tags.ts on why keeping the database asleep is what the
 * caching is for.
 *
 * Ordered by slug so the sitemap is stable between regenerations rather than
 * reshuffling whenever the database feels like returning rows differently.
 */
export async function getProductSitemapImages(): Promise<{ slug: string; images: string[] }[]> {
  const rows = await prisma.product.findMany({
    select: { slug: true, images: true },
    orderBy: { slug: "asc" },
  });
  return rows.map((row) => ({
    slug: row.slug,
    images: (JSON.parse(row.images) as ProductImage[]).map((image) => image.src),
  }));
}

export async function getProduct(slug: string, locale: Locale = "en"): Promise<Product | undefined> {
  const row = await cachedProductRow(slug);
  if (!row) return undefined;
  const [withRating] = await attachRatings([mapProduct(row, locale)]);
  return withRating;
}

export async function getProductsBySlugs(slugs: string[], locale: Locale = "en"): Promise<Product[]> {
  if (slugs.length === 0) return [];
  const rows = await cachedRowsBySlugs(slugs);
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  // Preserve the caller's slug order (matters for related-products and
  // wishlist display order) rather than whatever order the DB returns.
  const products = slugs
    .map((s) => bySlug.get(s))
    .filter((r): r is DbProduct => Boolean(r))
    .map((r) => mapProduct(r, locale));
  return attachRatings(products);
}

export async function getProductsByCategory(category: string, locale: Locale = "en"): Promise<Product[]> {
  const rows = await cachedCategoryRows(category);
  return attachRatings(rows.map((r) => mapProduct(r, locale)));
}

export async function getFeaturedProducts(locale: Locale = "en"): Promise<Product[]> {
  const rows = await cachedFlaggedRows("featured");
  return attachRatings(rows.map((r) => mapProduct(r, locale)));
}

export async function getBestsellers(locale: Locale = "en"): Promise<Product[]> {
  const rows = await cachedFlaggedRows("bestseller");
  return attachRatings(rows.map((r) => mapProduct(r, locale)));
}

// "You might also like". Only the original hand-curated products carry
// relatedSlugs; everything imported via /admin CSV has none, so without a
// fallback the section disappears on almost the whole catalogue. Curated
// slugs still win and keep their order — we only top the list up to RELATED_COUNT.
const RELATED_COUNT = 4;
const AGE_ORDER: readonly string[] = ["0-3", "3-6", "6-12"];
// At most this many suggestions from one product family, so a lift-out puzzle
// doesn't recommend three more lift-out puzzles.
const MAX_PER_FAMILY = 2;

type RelatedCandidate = {
  slug: string;
  name: string;
  priceAmd: number;
  category: string;
  subcategory: string;
  ageRange: string;
  brand: string;
  inStock: boolean;
  bestseller: boolean;
  featured: boolean;
};

// Groups near-identical products ("Goki Inlay Puzzle, Africa" / ", Space") by
// the first few words of the untranslated name, which is the part that repeats.
function familyKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(" ")
    .slice(0, 3)
    .join(" ");
}

function relatedScore(base: RelatedCandidate, other: RelatedCandidate): number {
  let score = 0;
  if (other.subcategory === base.subcategory) score += 100;
  else if (other.category === base.category) score += 40;

  const baseAge = AGE_ORDER.indexOf(base.ageRange);
  const otherAge = AGE_ORDER.indexOf(other.ageRange);
  if (baseAge !== -1 && otherAge !== -1) {
    const gap = Math.abs(baseAge - otherAge);
    score += gap === 0 ? 30 : gap === 1 ? 12 : 0;
  }

  if (other.brand === base.brand) score += 10;

  // Log ratio so the penalty is scale-free: a 4x difference in either
  // direction scores 0, which keeps a 140,000 AMD pedal car out of the
  // suggestions under a 400 AMD sliding puzzle.
  if (base.priceAmd > 0 && other.priceAmd > 0) {
    const ratio = Math.abs(Math.log(other.priceAmd / base.priceAmd));
    score += Math.max(0, 40 * (1 - ratio / Math.log(4)));
  }

  if (other.inStock) score += 15;
  if (other.bestseller) score += 6;
  if (other.featured) score += 4;
  return score;
}

const RELATED_SELECT = {
  slug: true,
  name: true,
  priceAmd: true,
  category: true,
  subcategory: true,
  ageRange: true,
  brand: true,
  inStock: true,
  bestseller: true,
  featured: true,
} as const;

async function computeRelatedSlugs(product: Product, exclude: string[], take: number): Promise<string[]> {
  if (take <= 0) return [];
  const skip = new Set([product.slug, ...exclude]);

  // Same category first (at most a few hundred narrow rows); widen to the
  // whole catalogue only if that isn't enough to fill the row.
  let rows: RelatedCandidate[] = (await cachedRelatedCandidates(product.category)).filter(
    (r) => !skip.has(r.slug),
  );
  if (rows.length < take) {
    rows = (await cachedRelatedCandidates(null)).filter((r) => !skip.has(r.slug));
  }

  const base: RelatedCandidate = {
    slug: product.slug,
    name: product.name,
    priceAmd: product.priceAmd,
    category: product.category,
    subcategory: product.subcategory,
    ageRange: product.ageRange,
    brand: product.brand,
    inStock: product.inStock,
    bestseller: product.bestseller ?? false,
    featured: product.featured ?? false,
  };

  const ranked = rows
    .map((row) => ({ row, score: relatedScore(base, row) }))
    // Slug breaks ties so the row is stable between requests and deploys.
    .sort((a, b) => b.score - a.score || a.row.slug.localeCompare(b.row.slug));

  const picked: string[] = [];
  const familyCount = new Map<string, number>();
  for (const pass of [MAX_PER_FAMILY, Infinity]) {
    for (const { row } of ranked) {
      if (picked.length >= take) break;
      if (picked.includes(row.slug)) continue;
      const key = familyKey(row.name);
      const used = familyCount.get(key) ?? 0;
      if (used >= pass) continue;
      familyCount.set(key, used + 1);
      picked.push(row.slug);
    }
    if (picked.length >= take) break;
  }
  return picked;
}

export async function getRelatedProducts(product: Product, locale: Locale = "en"): Promise<Product[]> {
  const curated = (product.relatedSlugs ?? []).filter((s) => s !== product.slug);
  const computed = await computeRelatedSlugs(product, curated, RELATED_COUNT - curated.length);
  const slugs = [...curated, ...computed].slice(0, RELATED_COUNT);
  if (slugs.length === 0) return [];
  return getProductsBySlugs(slugs, locale);
}

// Returns the filter groups in use, not the raw strings. The raw values are
// specific free text ("Food-grade silicone", "Natural hide drumhead") that
// reads well on a product page but makes a useless facet — 56 distinct values,
// half of them on a single product. See lib/materials.ts.
export async function getAllMaterials(): Promise<string[]> {
  const rows = await cachedMaterialRows();
  const set = new Set<string>();
  rows.forEach((r) => productMaterialGroups(JSON.parse(r.materials) as string[]).forEach((g) => set.add(g)));
  return MATERIAL_GROUPS.filter((g) => set.has(g));
}

export async function getAllBrands(): Promise<string[]> {
  const rows = await cachedBrandRows();
  return rows.map((r) => r.brand).sort();
}
