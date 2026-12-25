// Tags for the Next.js data cache entries that wrap database reads.
//
// Neon bills for the time the compute is awake, not per query, and it only
// scales to zero after five minutes idle. A read that runs on every page view
// therefore keeps the database awake around the clock — crawlers walking the
// 700-odd product pages manage it on their own. Caching those reads is what
// creates the idle gaps that actually lower the bill.
//
// Writes clear the relevant tag immediately, so staff never wait on a cache.
export const PRODUCTS_CACHE_TAG = "products";
export const REVIEWS_CACHE_TAG = "reviews";

// Backstop for anything that changes a table without going through a server
// action or the stock-sync endpoint (a CSV import run outside the app, a
// manual SQL fix). Normal edits invalidate by tag and show up immediately.
//
// This is deliberately much longer than Neon's five-minute idle timeout, and
// that gap is the whole point. Neon bills for the time the compute is awake,
// so what costs money is never leaving a five-minute window without a query.
// At 300s this constant was set to exactly that timeout: with a cache entry
// per product slug and per category, expiries landed scattered across every
// five-minute window, so a crawler walking the catalogue kept re-arming the
// database just as it was about to sleep. An hour gives those windows room to
// actually open.
//
// Raising it is only safe because every write now clears its tag: the admin
// server actions already did, and app/api/stock-sync/route.ts does as of the
// same change. Nothing a customer sees waits on this number. What does wait
// is a change made straight against the database, which is now invisible for
// up to an hour rather than five minutes — so verify stock through /shop or
// the admin table, not by reloading a product page.
export const CACHE_SECONDS = 3600;
