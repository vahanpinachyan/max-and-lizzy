/**
 * The photographs of the actual shop, for /our-shop.
 *
 * Why this file exists at all: almost every real picture of Max & Lizzy lives
 * on Instagram and Facebook, and both of those tell AI crawlers to stay out
 * (Instagram's robots.txt sets `Disallow: /` for GPTBot, ClaudeBot,
 * PerplexityBot and Google-Extended; Facebook only lets them near /business).
 * Until December 2026 the whole crawlable supply of authentic shop
 * photography was four pictures on /visit-us, so when ChatGPT was asked about
 * the shop it got the address and the phone number right and then illustrated
 * it with a stock shelf of Grimm's rainbow stackers, a brand we do not stock.
 * These eleven are here to fill that gap with the real thing.
 *
 * Source: the June 2025 shoot, Nikon D780, 6048x4024 originals kept outside
 * the repo in "Max & Lizzy folder". Resized to 1800px wide and held under
 * 300KB each by scripts/build-shop-photos.py.
 *
 * `span` is how many columns of the six-column grid the picture takes on a
 * large screen. The order below is composed, not arbitrary. Rows come out
 * 3+3, 2+2+2, 6, 3+3, 2+2+2: eleven pictures with no row left holding a hole,
 * no two neighbouring rows the same shape, and, because every cell in a row
 * is the same width, no ragged bottom edges. Every photo is 3:2 out of the
 * camera, so only the full-width one is cropped (to 16:9, which at this width
 * is the difference between a readable picture and a 850px-tall wall).
 * Reordering or adding one means re-checking that each row still totals six.
 */

export type ShopPhotoId =
  | "sign"
  | "mascots"
  | "interior"
  | "playCorner"
  | "nattou"
  | "animalWall"
  | "goki"
  | "puzzles"
  | "vehicles"
  | "browsing"
  | "choosing";

export type ShopPhoto = {
  id: ShopPhotoId;
  src: string;
  width: number;
  height: number;
  /** Columns out of six on `lg`. Below that the grid collapses, see the page. */
  span: 2 | 3 | 6;
};

const DIR = "/images/shop";

export const SHOP_PHOTOS: ShopPhoto[] = [
  // Row 1 - the two pictures that say whose shop this is, given half the width each.
  { id: "sign", src: `${DIR}/max-and-lizzy-toys-shop-sign-yerevan.jpg`, width: 1400, height: 931, span: 3 },
  { id: "mascots", src: `${DIR}/max-and-lizzy-toys-mascot-figures-yerevan.jpg`, width: 1400, height: 931, span: 3 },
  // Row 2 - what is actually on the shelves.
  { id: "goki", src: `${DIR}/max-and-lizzy-toys-goki-activity-toys-yerevan.jpg`, width: 1400, height: 932, span: 2 },
  { id: "puzzles", src: `${DIR}/max-and-lizzy-toys-puzzles-shelf-yerevan.jpg`, width: 1400, height: 931, span: 2 },
  { id: "vehicles", src: `${DIR}/max-and-lizzy-toys-wooden-vehicles-yerevan.jpg`, width: 1400, height: 931, span: 2 },
  // Row 3 - the establishing shot, full width, the one deliberate crop.
  { id: "interior", src: `${DIR}/max-and-lizzy-toys-shop-interior-yerevan.jpg`, width: 1400, height: 931, span: 6 },
  // Row 4
  { id: "playCorner", src: `${DIR}/max-and-lizzy-toys-play-corner-yerevan.jpg`, width: 1400, height: 931, span: 3 },
  { id: "nattou", src: `${DIR}/max-and-lizzy-toys-nattou-soft-toys-yerevan.jpg`, width: 1400, height: 931, span: 3 },
  // Row 5 - closes on people using the shop rather than on more stock.
  { id: "animalWall", src: `${DIR}/max-and-lizzy-toys-wooden-animal-wall-yerevan.jpg`, width: 1400, height: 931, span: 2 },
  { id: "browsing", src: `${DIR}/max-and-lizzy-toys-browsing-the-shelves-yerevan.jpg`, width: 1400, height: 931, span: 2 },
  { id: "choosing", src: `${DIR}/max-and-lizzy-toys-choosing-a-toy-yerevan.jpg`, width: 1400, height: 931, span: 2 },
];
/**
 * The shopfront. Kept separate because it opens the page rather than sitting
 * in the grid, and because it is the one picture here that is not from the
 * June 2025 shoot: it is the existing 1600x463 banner crop. The full-size
 * original is on the Google Business Profile and should replace this when
 * somebody downloads it, which would also let us cut proper 1:1 and 4:3
 * versions of the outside rather than of the counter.
 */
export const SHOPFRONT_PHOTO = {
  src: "/images/store/storefront-exterior.jpg",
  width: 1600,
  height: 463,
};

/**
 * The same room at the three shapes Google documents for a business image.
 * One picture is not enough: a square listing crop and a 16:9 card crop take
 * different parts of the frame, and a single wide file gets its sides cut off
 * in the square. All three are cut from the counter under the lit sign, so
 * whichever one a surface picks, the shop's name is inside it.
 */
export const BUSINESS_IMAGES = [
  { src: `${DIR}/max-and-lizzy-toys-yerevan-1x1.jpg`, width: 1200, height: 1200 },
  { src: `${DIR}/max-and-lizzy-toys-yerevan-4x3.jpg`, width: 1600, height: 1200 },
  { src: `${DIR}/max-and-lizzy-toys-yerevan-16x9.jpg`, width: 1920, height: 1080 },
] as const;
