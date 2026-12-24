import type { MetadataRoute } from "next";
import { site } from "@/data/site";
import { getAllProductSlugs } from "@/data/products";
import { categories } from "@/data/categories";
import { blogPosts } from "@/data/blog-posts";
import { SHOP_PHOTOS, SHOPFRONT_PHOTO } from "@/data/shop-photos";
import { seasonForDate } from "@/lib/season";

// Without this, sitemap.ts is a Route Handler that's cached indefinitely at
// build time (no request-time API is used here), so admin changes to the
// product catalog (new/removed/renamed products) wouldn't show up until the
// next deploy. Regenerate at most hourly instead.
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const productSlugs = await getAllProductSlugs();
  const staticPages: MetadataRoute.Sitemap = [
    { url: `${site.url}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${site.url}/shop`, changeFrequency: "daily", priority: 0.9 },
    { url: `${site.url}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${site.url}/visit-us`, changeFrequency: "monthly", priority: 0.7 },
    // The only page on the site whose subject is what the shop looks like, so
    // it is the only one that lists its pictures. `images` makes Next emit the
    // sitemap-image namespace, which is how Google learns these files exist
    // without having to find them by crawling the markup. Worth the extra
    // lines here because the shop's real photography is on Instagram and
    // Facebook, where no AI crawler is allowed to read it.
    {
      url: `${site.url}/our-shop`,
      changeFrequency: "monthly",
      priority: 0.7,
      images: [
        `${site.url}${SHOPFRONT_PHOTO.src}`,
        ...SHOP_PHOTOS.map((p) => `${site.url}${p.src}`),
      ],
    },
    { url: `${site.url}/blog`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${site.url}/contact`, changeFrequency: "yearly", priority: 0.5 },
    { url: `${site.url}/cart`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${site.url}/policies/shipping`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/policies/returns`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/policies/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${site.url}/policies/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  // The Christmas Collection is listed only while it exists. Out of season
  // the page itself is a 404, and a sitemap that kept pointing at it would be
  // telling search engines to go and fetch one. `seasonForDate` is used here
  // rather than `getSeason` deliberately: the staff preview cookie must not
  // decide what the whole world's sitemap says, and reading a cookie would
  // make this route dynamic on every request.
  if (seasonForDate(new Date()) === "christmas") {
    staticPages.push({
      url: `${site.url}/shop/christmas`,
      changeFrequency: "weekly",
      priority: 0.9,
    });
  }

  const categoryPages: MetadataRoute.Sitemap = categories.map((cat) => ({
    url: `${site.url}/shop/${cat.slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const productPages: MetadataRoute.Sitemap = productSlugs.map((slug) => ({
    url: `${site.url}/product/${slug}`,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  const blogPages: MetadataRoute.Sitemap = blogPosts.map((p) => ({
    url: `${site.url}/blog/${p.slug}`,
    lastModified: p.date,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [...staticPages, ...categoryPages, ...productPages, ...blogPages];
}
