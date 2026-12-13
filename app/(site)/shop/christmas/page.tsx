import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getChristmasProducts,
  CHRISTMAS_PRICE_BANDS,
  inChristmasPriceBand,
  isChristmasPriceBandId,
  type ChristmasPriceBandId,
} from "@/data/christmas-collection";
import { buildMetadata, breadcrumbJsonLd } from "@/lib/seo";
import { formatAmd, formatAmdRange } from "@/lib/format";
import { interpolate } from "@/lib/i18n/interpolate";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui/Container";
import { ProductCard } from "@/components/shop/ProductCard";
import { CandyStripe } from "@/components/christmas/CandyStripe";
import { ScriptLettering } from "@/components/christmas/ScriptLettering";
import { getServerDictionary } from "@/lib/i18n/server";
import { getSeason } from "@/lib/season-server";

/**
 * The Christmas Collection.
 *
 * A static route, so it takes precedence over `shop/[category]` and does not
 * need a category record behind it. Out of season it is a 404 rather than an
 * empty page, and it leaves the sitemap at the same moment — see app/sitemap.ts.
 *
 * Which products appear is a placeholder: data/christmas-collection.ts.
 */

/**
 * The headline is drawn lettering rather than a script font. The site stopped
 * fetching fonts from Google at build time, and its own CSP blocks them at
 * runtime, so a script face would have to be vendored and downloaded for one
 * line on one page. These are outlines: nothing extra is fetched, and the
 * lettering cannot quietly fall back to a serif.
 *
 * Armenian has no calligraphic face under an open licence — Noto Sans and
 * Noto Serif Armenian are the whole field — so Armenian is set in the site's
 * own Armenian serif at display size instead of imitating a script badly.
 */
const TITLE_LETTERING: Record<string, { src: string; ratio: number } | null> = {
  en: { src: "/christmas/collection-en.svg", ratio: 6.92 },
  ru: { src: "/christmas/collection-ru.svg", ratio: 9.59 },
  hy: null,
};

export async function generateMetadata(): Promise<Metadata> {
  const { dict: t } = await getServerDictionary();
  return buildMetadata({
    title: t.christmas.metaTitle,
    description: t.christmas.metaDescription,
    pathname: "/shop/christmas",
    // The shop shares this link on WhatsApp, so it gets its own card rather
    // than the logo: presents under a tree, which is what the link is about.
    image: "/images/share/christmas-v1.jpg",
    imageIsShareCard: true,
    keywords: [
      "Christmas toys Yerevan",
      "Christmas gifts for kids Armenia",
      "wooden toys Christmas presents",
      "eco-friendly Christmas gifts Yerevan",
    ],
  });
}

/**
 * One price band, as a link rather than a button.
 *
 * A chosen band lives in the URL, so it can be sent to someone — which is
 * how this shop actually reaches people, over WhatsApp and Instagram — and
 * so the back button undoes it. The count is named for a screen reader
 * ("Toys: 15"), because a bare number read after the label says nothing,
 * and naming it also sidesteps a count that has to agree with a plural in
 * three languages.
 */
function PriceBandLink({
  band,
  label,
  count,
  countLabel,
  active,
}: {
  band: ChristmasPriceBandId | null;
  label: string;
  count: number;
  countLabel: string;
  active: boolean;
}) {
  return (
    <Link
      href={band ? `/shop/christmas?price=${band}` : "/shop/christmas"}
      aria-current={active ? "page" : undefined}
      className={`inline-flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors ${
        active
          ? "border-holly bg-holly text-snow"
          : "border-holly/40 text-holly hover:bg-holly/10"
      }`}
    >
      <span>{label}</span>
      {/* Dimmed enough to sit behind the label, not enough to fail a
          contrast check: /85 holds 4.97:1 on cream and 5.47:1 on holly,
          where 12px type needs 4.5:1. */}
      <span aria-hidden="true" className={`text-xs tabular-nums ${active ? "text-snow/85" : "text-holly/85"}`}>
        {count}
      </span>
      <span className="sr-only">{countLabel}</span>
    </Link>
  );
}

export default async function ChristmasCollectionPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const season = await getSeason();
  if (season !== "christmas") notFound();

  const { dict: t, locale } = await getServerDictionary();
  const products = await getChristmasProducts(locale);
  const lettering = TITLE_LETTERING[locale] ?? null;

  // A ?price= we do not recognise is ignored rather than a 404 — a link
  // forwarded months later should still show the collection.
  const { price } = await searchParams;
  const activeBand = isChristmasPriceBandId(price) ? price : null;

  // Counted across the whole collection, not the filtered view, so the
  // numbers on the filters hold still when one of them is chosen. A band
  // nothing falls into is left out rather than shown as an empty promise.
  const bands = CHRISTMAS_PRICE_BANDS.map((band) => ({
    id: band.id,
    label:
      band.minAmd === 0
        ? interpolate(t.christmas.priceBandUnder, { max: formatAmd(band.maxAmd, locale) })
        : band.maxAmd === Infinity
          ? interpolate(t.christmas.priceBandOver, { min: formatAmd(band.minAmd, locale) })
          : formatAmdRange(band.minAmd, band.maxAmd, locale),
    count: products.filter((product) => inChristmasPriceBand(product, band.id)).length,
  })).filter((band) => band.count > 0);

  const shown = activeBand
    ? products.filter((product) => inChristmasPriceBand(product, activeBand))
    : products;

  return (
    <Container className="py-12">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: t.nav.shop, path: "/shop" },
          { name: t.christmas.collectionTitle, path: "/shop/christmas" },
        ])}
      />

      <nav aria-label={t.breadcrumb.ariaLabel} className="mb-8 text-sm text-espresso/70">
        <ol className="flex gap-2">
          <li>
            <Link href="/shop" className="hover:text-terracotta-dark">
              {t.nav.shop}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li aria-current="page" className="font-semibold text-espresso">
            {t.christmas.collectionTitle}
          </li>
        </ol>
      </nav>

      <header className="christmas-collection-head text-center">
        <p className="text-[11px] font-semibold uppercase tracking-[0.3em] text-gold-deep">
          {t.christmas.collectionEyebrow}
        </p>

        {lettering ? (
          // The lettering is a picture of words, so the page still needs a
          // real <h1> for the document outline a screen reader walks.
          <h1 className="mt-4">
            <ScriptLettering
              src={lettering.src}
              ratio={lettering.ratio}
              label={t.christmas.collectionTitle}
              className="mx-auto w-full max-w-[420px] text-holly sm:max-w-[520px]"
            />
          </h1>
        ) : (
          <h1 className="mt-4 font-heading text-4xl font-bold text-holly sm:text-5xl">
            {t.christmas.collectionTitle}
          </h1>
        )}

        <p className="mx-auto mt-5 max-w-xl text-espresso/75">{t.christmas.collectionIntro}</p>

        {/* Held to roughly the width of the name above it at every size. Left
            to fill the column, it runs the full width of a phone screen and
            reads as a heavy rule rather than the small flourish it is on a
            wide screen. */}
        <CandyStripe className="mx-auto mt-8 w-64 max-w-full sm:w-full sm:max-w-sm" />
      </header>

      {/* "What can I get for ten thousand?" is the question a present-buyer
          arrives with, and most of this collection answers it well. One band
          on its own would be a filter with nothing to filter, so the row only
          appears when there is a real choice to make.

          Outside the header on purpose: the header carries a radial pool of
          cream sized to the lettering, and growing that box would drag the
          pool's centre down off the words it exists to clear. */}
      {bands.length > 1 && (
        <nav aria-label={t.christmas.priceFilterLabel} className="mt-8">
          <ul className="flex flex-wrap items-center justify-center gap-2">
            <li>
              <PriceBandLink
                band={null}
                label={t.christmas.priceBandAll}
                count={products.length}
                countLabel={interpolate(t.christmas.priceBandCount, { count: products.length })}
                active={activeBand === null}
              />
            </li>
            {bands.map((band) => (
              <li key={band.id}>
                <PriceBandLink
                  band={band.id}
                  label={band.label}
                  count={band.count}
                  countLabel={interpolate(t.christmas.priceBandCount, { count: band.count })}
                  active={activeBand === band.id}
                />
              </li>
            ))}
          </ul>
        </nav>
      )}

      {shown.length === 0 ? (
        <p className="mt-12 text-center text-espresso/75">{t.christmas.priceBandEmpty}</p>
      ) : (
        <div className="mt-12 grid grid-cols-2 gap-5 lg:grid-cols-4">
          {shown.map((product) => (
            <ProductCard key={product.slug} product={product} />
          ))}
        </div>
      )}

      <p className="mt-14 text-center">
        <Link
          href="/shop"
          className="inline-block rounded-full border border-holly/40 px-6 py-3 text-sm font-semibold text-holly transition-colors hover:bg-holly hover:text-snow"
        >
          {t.nav.shopAllProducts}
        </Link>
      </p>
    </Container>
  );
}
