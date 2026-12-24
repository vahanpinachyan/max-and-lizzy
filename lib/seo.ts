import type { Metadata } from "next";
import { site } from "@/data/site";
import { BUSINESS_IMAGES } from "@/data/shop-photos";
import type { Product, BlogPost } from "@/types";

export function absoluteUrl(pathname: string): string {
  return new URL(pathname, site.url).toString();
}

/**
 * The picture WhatsApp, Facebook, Telegram and iMessage show when somebody
 * pastes a link to the shop. Every page needs one: without it the link
 * arrives as bare blue text with no card at all, which is what people scroll
 * past. Pages that have something better to show — a product, a category, the
 * Christmas collection — pass their own and this is only the backstop.
 *
 * It is the logo on the shop's cream, not a photograph. A card is read in
 * about the time it takes to scroll past it, at roughly the size of a stamp,
 * and at that size a mark is recognised where a photograph has to be
 * deciphered.
 *
 * 1200x630 is the size every platform documents, and the file is kept under
 * 200KB because WhatsApp gives up on large ones and shows nothing instead.
 * scripts/build-share-cards.py builds it.
 */
const DEFAULT_SHARE_IMAGE = "/images/share/default-v1.jpg";

export function buildMetadata({
  title,
  description,
  pathname,
  image,
  imageIsShareCard,
  noIndex,
  keywords,
}: {
  title: string;
  description: string;
  pathname: string;
  image?: string;
  /**
   * Only for an image already cut to the 1200x630 card shape. Left off, the
   * size is not declared at all, which is right for a product photograph:
   * claiming a square picture is 1200x630 makes apps stretch or crop it.
   */
  imageIsShareCard?: boolean;
  noIndex?: boolean;
  keywords?: string[];
}): Metadata {
  const url = absoluteUrl(pathname);
  const usingDefault = !image;
  const shareImage = absoluteUrl(image ?? DEFAULT_SHARE_IMAGE);
  const cardSized = usingDefault || imageIsShareCard;
  return {
    title,
    description,
    keywords: keywords?.length ? keywords : undefined,
    alternates: { canonical: url },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      title,
      description,
      url,
      siteName: site.name,
      type: "website",
      locale: "en_US",
      // The dimensions are declared so an app can lay the card out before it
      // has finished downloading the picture, and so it picks the big card
      // rather than the thumbnail-beside-text one.
      images: [
        cardSized
          ? { url: shareImage, width: 1200, height: 630, alt: title }
          : { url: shareImage, alt: title },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [shareImage],
    },
  };
}

export function organizationJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: site.name,
    url: site.url,
    logo: absoluteUrl("/images/logo.png"),
    sameAs: [site.social.instagram, site.social.facebook],
  };
}

/**
 * The stable identifier for the shop as a thing, rather than for any one page
 * about it. Without it the Organization block in the site layout and this
 * ToyStore block are two unconnected nodes that happen to share a name, and
 * /our-shop's gallery has nothing to attach its photographs to.
 */
export const STORE_ID = `${site.url}/#store`;

export function localBusinessJsonLd() {
  return {
    "@context": "https://schema.org",
    "@type": "ToyStore",
    "@id": STORE_ID,
    name: site.name,
    // Three shapes of the same view, not one. A square listing crop and a
    // 16:9 card crop take different parts of a frame, and offering only the
    // wide one means the square gets its sides cut off by whoever is
    // displaying it. All three are cut so the shop's name stays inside.
    image: BUSINESS_IMAGES.map((img) => absoluteUrl(img.src)),
    url: site.url,
    telephone: site.phone,
    email: site.email,
    priceRange: "AMD",
    address: {
      "@type": "PostalAddress",
      streetAddress: site.address.street,
      addressLocality: site.address.city,
      addressRegion: site.address.region,
      addressCountry: site.address.countryCode,
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: site.geo.latitude,
      longitude: site.geo.longitude,
    },
    openingHoursSpecification: site.hours.map((h) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: h.day,
      opens: "10:00",
      closes: "21:00",
    })),
    sameAs: [site.social.instagram, site.social.facebook],
  };
}

/**
 * The photographs on /our-shop, declared as real ImageObjects belonging to
 * the shop.
 *
 * A bare <img> tells a crawler there is a picture. This tells it the picture
 * is of this business, what is in it, and how big it is, which is the whole
 * difference between an image that can be attributed to Max & Lizzy and one
 * that cannot. It matters more here than it would elsewhere: the real
 * photography lives on Instagram and Facebook, which both bar AI crawlers,
 * so these files are the only authentic pictures of the shop that any of
 * them is permitted to fetch.
 *
 * `caption` is the sentence printed under the photograph, not a second copy
 * of the alt text. Alt describes the picture for somebody who cannot see it;
 * the caption says where in the shop you are standing.
 */
export function shopGalleryJsonLd(
  photos: { src: string; width: number; height: number; caption: string }[]
) {
  // An @graph, not a lone ImageGallery, because `about` has to resolve to
  // something. A crawler reading this page in isolation would otherwise find
  // a reference to a shop it has never been shown. Putting the ToyStore node
  // in the same graph makes the page state the whole fact by itself: these
  // photographs are of this business, at this address, in Yerevan.
  const store = localBusinessJsonLd();
  delete (store as { "@context"?: string })["@context"];

  return {
    "@context": "https://schema.org",
    "@graph": [
      store,
      {
        "@type": "ImageGallery",
        name: `${site.name} ${site.address.city}`,
        url: absoluteUrl("/our-shop"),
        about: { "@id": STORE_ID },
        associatedMedia: photos.map((p) => ({
          "@type": "ImageObject",
          contentUrl: absoluteUrl(p.src),
          url: absoluteUrl(p.src),
          width: p.width,
          height: p.height,
          caption: p.caption,
          copyrightNotice: site.legalName,
          creditText: site.name,
          acquireLicensePage: absoluteUrl("/contact"),
        })),
      },
    ],
  };
}

export function productJsonLd(product: Product) {
  const avgRating = product.rating ?? null;
  const reviewCount = product.reviewCount ?? 0;

  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    sku: product.sku,
    brand: { "@type": "Brand", name: product.brand },
    image: product.images.map((img) => absoluteUrl(img.src)),
    offers: {
      "@type": "Offer",
      url: absoluteUrl(`/product/${product.slug}`),
      priceCurrency: "AMD",
      price: product.priceAmd,
      availability: product.inStock
        ? "https://schema.org/InStock"
        : "https://schema.org/OutOfStock",
    },
    ...(avgRating && reviewCount > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: avgRating,
            reviewCount,
          },
        }
      : {}),
  };
}

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function blogPostJsonLd(post: BlogPost) {
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.metaDescription,
    image: absoluteUrl(post.coverImage),
    author: { "@type": "Organization", name: post.author },
    datePublished: post.date,
    url: absoluteUrl(`/blog/${post.slug}`),
  };
}
