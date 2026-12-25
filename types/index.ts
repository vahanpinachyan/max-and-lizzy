export type AgeRange = "0-3" | "3-6" | "6-12";

export type Category =
  | "educational"
  | "wooden-toys"
  | "outdoor-play"
  | "puzzles-games"
  | "baby-toddler";

export interface CategoryInfo {
  slug: Category;
  name: string;
  shortDescription: string;
  image: string;
  subcategories: { slug: string; name: string }[];
}

export interface ProductImage {
  src: string;
  alt: string;
}

export interface ProductReview {
  id: string;
  productSlug: string;
  author: string;
  rating: 1 | 2 | 3 | 4 | 5;
  title: string;
  body: string;
  date: string; // ISO date
  verifiedPurchase: boolean;
}

export interface ProductRating {
  average: number | null;
  count: number;
}

export interface Product {
  slug: string;
  name: string;
  shortDescription: string;
  description: string;
  priceAmd: number;
  compareAtPriceAmd?: number;
  category: Category;
  subcategory: string;
  ageRange: AgeRange;
  materials: string[];
  safetyInfo: string[];
  brand: string;
  images: ProductImage[];
  inStock: boolean;
  sku: string;
  featured?: boolean;
  bestseller?: boolean;
  newArrival?: boolean;
  onSale?: boolean;
  relatedSlugs?: string[];
  dimensions?: string;
  weightGrams?: number;
  careInstructions?: string;
  countryOfOrigin?: string;
  packageContents?: string;
  assemblyRequired?: boolean;
  assemblyNote?: string;
  supervisionNote?: string;
  warranty?: string;
  pickBy?: "max" | "lizzy";
  pickNote?: string;
  rating?: number | null;
  reviewCount?: number;
}

/**
 * A product as the shop listing needs it: everything a card, a filter or the
 * quick-view reads, and nothing else.
 *
 * This exists for cost, not tidiness. /shop is the one storefront page that
 * reads the whole catalogue, and the full row set serialises to 1.97MB against
 * the 2MB ceiling on a single Next data cache entry — so it could not be
 * cached, and every visit went to the database. Dropping the three description
 * columns and safetyInfo, none of which this page renders, takes it to 0.96MB
 * and buys room for roughly another 700 products.
 *
 * Product is assignable to this, so the cards can still be handed a full
 * product from the home page or a category. The narrowing runs the other way:
 * reading a description off a listing is a compile error rather than a blank
 * space on the page.
 */
export type ProductListing = Omit<Product, "description" | "safetyInfo">;

export interface Testimonial {
  id: string;
  author: string;
  location?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  quote: string;
}

export interface BlogPost {
  slug: string;
  title: string;
  titleHy?: string;
  titleRu?: string;
  excerpt: string;
  excerptHy?: string;
  excerptRu?: string;
  content: string; // markdown-ish, rendered with simple paragraph splitting
  contentHy?: string;
  contentRu?: string;
  coverImage: string;
  coverImageAlt: string;
  coverImageAltHy?: string;
  coverImageAltRu?: string;
  author: string;
  date: string; // ISO date
  tags: string[];
  tagsHy?: string[];
  tagsRu?: string[];
  metaDescription: string;
  metaDescriptionHy?: string;
  metaDescriptionRu?: string;
}

export interface CartItem {
  slug: string;
  name: string;
  priceAmd: number;
  image: string;
  quantity: number;
  sku: string;
}
