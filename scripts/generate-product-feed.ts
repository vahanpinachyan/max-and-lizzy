/**
 * Builds the product feed that OpenAI's Business Hub accepts, from the live
 * catalogue in the database.
 *
 * Why this exists
 * ---------------
 * When ChatGPT answers a question about this shop it needs a picture of a toy.
 * Nothing on this site tells it which toys are ours, so it reaches for whatever
 * well-indexed toy image it can find — which has repeatedly meant a competitor's
 * branded product shot. A feed is the one channel that hands OpenAI our own
 * products, prices, stock and photography directly, instead of hoping a crawler
 * infers them.
 *
 * Field names, the availability values and the price format below come from
 * OpenAI's published schema at developers.openai.com/commerce/specs/feed.
 * Do not rename a column to match Google Merchant Center: the two specs differ
 * deliberately (item_id not id, url not link, in_stock not "in stock").
 *
 * Run it with:  npx tsx scripts/generate-product-feed.ts
 * Output lands in feeds/ (git-ignored — regenerate rather than commit it).
 */
import { PrismaClient } from "@prisma/client";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { activeSalePercent, salePriceFor } from "../lib/pricing";
import { site } from "../data/site";

// Armenian dram. The spec carries currency inside the price string ("11800 AMD")
// and has no separate currency column.
const CURRENCY = "AMD";

// Where we sell. NOTE: OpenAI's spec says the shared feed format currently
// covers US, CA and MX, and that other markets need OpenAI to confirm the
// integration first. "AM" is the truthful value; it may be rejected until
// Armenia is enabled on the account. Do not swap it for "US" to get past a
// validator — that would misstate where the shop ships from.
const TARGET_COUNTRIES = ["AM"];

/**
 * The feed always describes the live site. In local development
 * NEXT_PUBLIC_SITE_URL points at localhost, and taking it would publish 709
 * unreachable URLs and 709 unreachable images — the exact failure the feed is
 * meant to fix. Anything that is not a public https origin falls back to the
 * canonical domain.
 */
const SITE_URL = site.url.startsWith("https://") ? site.url : "https://maxandlizzy.com";

const OUT_DIR = path.join(process.cwd(), "feeds");

/** Absolute, as the spec requires — relative paths are rejected. */
function absolute(src: string): string {
  return src.startsWith("http") ? src : `${SITE_URL}${src}`;
}

/** Plain text on one line. The spec asks for plain text, max ~5000 chars. */
function plain(text: string, max: number): string {
  const flat = text.replace(/\s+/g, " ").trim();
  return flat.length <= max ? flat : `${flat.slice(0, max - 1).trimEnd()}…`;
}

/**
 * The regular price and, when something is actually discounted today, the
 * price a customer pays right now.
 *
 * Two things can discount a product and they stack in one direction only: a
 * compare-at price set by hand, and a scheduled percentage sale. lib/pricing.ts
 * is the same code the product page and checkout use, so the feed cannot drift
 * from what the shop charges. The spec requires sale_price to be strictly below
 * price, so anything not genuinely discounted gets price alone.
 */
function pricing(row: {
  priceAmd: number;
  compareAtPriceAmd: number | null;
  salePercent: number | null;
  saleStartsAt: Date | string | null;
  saleEndsAt: Date | string | null;
}): { price: string; sale_price?: string } {
  const scheduled = activeSalePercent(row);
  const current = scheduled === null ? row.priceAmd : salePriceFor(row, scheduled);
  const list = row.compareAtPriceAmd ?? row.priceAmd;

  if (current < list) {
    return { price: `${list} ${CURRENCY}`, sale_price: `${current} ${CURRENCY}` };
  }
  return { price: `${current} ${CURRENCY}` };
}

// `undefined` is allowed so an optional field we do not know can simply be
// left off the row: JSON.stringify drops it and the CSV writes an empty cell.
// The spec is explicit that unknown optional values must be omitted rather
// than filled with null, "unknown" or "n/a".
type Row = Record<string, string | string[] | boolean | number | undefined>;

async function main() {
  const prisma = new PrismaClient();
  const products = await prisma.product.findMany({ orderBy: { slug: "asc" } });

  const rows: Row[] = [];
  const skipped: string[] = [];

  for (const p of products) {
    const images: { src: string; alt: string }[] = JSON.parse(p.images);

    // A row without a usable image is worse than no row: it is exactly the gap
    // that makes an engine reach for someone else's photograph.
    if (images.length === 0) {
      skipped.push(`${p.slug} (no image)`);
      continue;
    }

    const materials: string[] = JSON.parse(p.materials);

    const row: Row = {
      // slug, not sku: the schema marks slug unique, sku is not, and the spec
      // requires item_id to be unique and stable per item.
      item_id: p.slug,
      title: plain(p.name, 150),
      description: plain(p.description, 5000),
      url: `${SITE_URL}/product/${p.slug}`,
      brand: p.brand,
      seller_name: site.name,
      image_url: absolute(images[0].src),
      availability: p.inStock ? "in_stock" : "out_of_stock",
      ...pricing(p),
      target_countries: TARGET_COUNTRIES,
      condition: "new",
      seller_url: SITE_URL,
      product_category: `${p.category} > ${p.subcategory}`,
    };

    if (images.length > 1) {
      row.additional_image_urls = images.slice(1).map((i) => absolute(i.src));
    }
    // The supplier's article number, which is what `sku` holds — the numeric
    // product image filenames are the same numbers. Submitted alongside brand,
    // as the spec requires. No gtin: we hold no barcodes, and the spec is
    // explicit that you must not invent one.
    if (p.sku) row.mpn = p.sku;
    if (materials.length > 0) row.material = materials.join(", ");
    if (p.weightGrams) {
      row.weight = p.weightGrams;
      row.item_weight_unit = "g";
    }

    // Deliberately no age_group. OpenAI's enum is newborn/infant/toddler/kids/
    // adult; our ageRange is "0-3" | "3-6" | "6-12" years, and "0-3" straddles
    // two of those buckets. Guessing would misstate the age suitability of a
    // children's product, so the real range stays in the description instead.

    rows.push(row);
  }

  await mkdir(OUT_DIR, { recursive: true });

  // JSONL — the format the spec's own examples use, one product per line.
  const jsonl = rows.map((r) => JSON.stringify(r)).join("\n") + "\n";
  await writeFile(path.join(OUT_DIR, "chatgpt-product-feed.jsonl"), jsonl, "utf8");

  // CSV — same data, for the Business Hub's upload box.
  const columns = Array.from(new Set(rows.flatMap((r) => Object.keys(r))));
  const csvCell = (value: Row[string] | undefined): string => {
    if (value === undefined) return "";
    // Arrays go in one cell, comma-separated. A comma inside a URL would be
    // read as a separator, so it is percent-encoded, as the spec instructs.
    const text = Array.isArray(value)
      ? value.map((v) => v.replace(/,/g, "%2C")).join(",")
      : String(value);
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const csv = [
    columns.join(","),
    ...rows.map((r) => columns.map((c) => csvCell(r[c])).join(",")),
  ].join("\n") + "\n";
  await writeFile(path.join(OUT_DIR, "chatgpt-product-feed.csv"), csv, "utf8");

  const onSale = rows.filter((r) => "sale_price" in r).length;
  const outOfStock = rows.filter((r) => r.availability === "out_of_stock").length;
  console.log(`Products in catalogue : ${products.length}`);
  console.log(`Rows written          : ${rows.length}`);
  console.log(`  in stock            : ${rows.length - outOfStock}`);
  console.log(`  out of stock        : ${outOfStock}`);
  console.log(`  discounted today    : ${onSale}`);
  console.log(`Skipped               : ${skipped.length}${skipped.length ? ` -> ${skipped.join(", ")}` : ""}`);
  console.log(`Written to            : ${OUT_DIR}`);

  await prisma.$disconnect();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
