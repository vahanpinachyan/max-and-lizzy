import type { Metadata } from "next";
import Image from "next/image";
import { site } from "@/data/site";
import { SHOP_PHOTOS, SHOPFRONT_PHOTO, BUSINESS_IMAGES } from "@/data/shop-photos";
import { buildMetadata, shopGalleryJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui/Container";
import { LinkButton } from "@/components/ui/Button";
import { getServerDictionary } from "@/lib/i18n/server";

export const metadata: Metadata = buildMetadata({
  title: "Our Shop",
  description: `Photographs of the Max & Lizzy toy shop at ${site.address.street}, ${site.address.city}: the rooms, the shelves and the play corner.`,
  pathname: "/our-shop",
  // The square crop of the counter under the lit sign. This page is the one
  // place on the site whose whole subject is what the shop looks like, so its
  // card should be the shop rather than the logo the rest of the site uses.
  image: BUSINESS_IMAGES[0].src,
});

// Six-column grid classes written out in full. Tailwind scans source text for
// class names, so `lg:col-span-${n}` would be compiled away to nothing.
const SPAN_CLASS: Record<number, string> = {
  2: "sm:col-span-1 lg:col-span-2",
  3: "sm:col-span-1 lg:col-span-3",
  6: "sm:col-span-2 lg:col-span-6",
};

export default async function OurShopPage() {
  const { dict: t } = await getServerDictionary();
  const copy = t.ourShopPage;

  return (
    <Container className="py-12">
      {/* Turns off the Christmas ornament pattern and the falling snow for
          this page only. See "Seasonal opt-out" in app/globals.css for why a
          gallery is the one place they get in the way. */}
      <div data-seasonal-overlays="off" hidden />

      <JsonLd
        data={shopGalleryJsonLd(
          SHOP_PHOTOS.map((p) => ({
            src: p.src,
            width: p.width,
            height: p.height,
            caption: copy.photos[p.id].caption,
          }))
        )}
      />

      <header className="max-w-2xl">
        <h1 className="text-4xl font-bold text-espresso sm:text-5xl">{copy.title}</h1>
        <p className="mt-4 text-lg leading-relaxed text-espresso/80">{copy.intro}</p>
      </header>

      {/* The shopfront opens the page because it is what you look for from the
          pavement. It keeps its own 1600x463 shape rather than being forced
          into the grid's ratio, which would cut the sign off at both ends. */}
      <figure className="mt-10">
        <div className="relative aspect-[1600/463] overflow-hidden rounded-2xl bg-beige">
          <Image
            src={SHOPFRONT_PHOTO.src}
            alt={copy.shopfrontAlt}
            fill
            priority
            sizes="100vw"
            className="object-cover"
          />
        </div>
        <figcaption className="mt-3 text-sm text-espresso/70">{copy.shopfrontCaption}</figcaption>
      </figure>

      <section className="mt-16" aria-labelledby="gallery-heading">
        <h2 id="gallery-heading" className="text-2xl font-bold text-espresso">
          {copy.galleryHeading}
        </h2>

        {/* One column on a phone, two on a tablet, six on a desktop where the
            composed row shapes in data/shop-photos.ts come into play. */}
        <ul className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-6">
          {SHOP_PHOTOS.map((photo) => {
            const { alt, caption } = copy.photos[photo.id];
            const full = photo.span === 6;
            return (
              <li key={photo.id} className={SPAN_CLASS[photo.span]}>
                <figure>
                  <div
                    className={`relative overflow-hidden rounded-2xl bg-beige ${
                      full ? "aspect-[16/9]" : "aspect-[3/2]"
                    }`}
                  >
                    <Image
                      src={photo.src}
                      alt={alt}
                      fill
                      sizes={
                        full
                          ? "(min-width: 1024px) 1216px, 100vw"
                          : "(min-width: 1024px) 400px, (min-width: 640px) 50vw, 100vw"
                      }
                      className="object-cover"
                    />
                  </div>
                  {/* The caption sits under the picture, never on top of it: a
                      sentence beside an image is read by search engines and by
                      people, and a label floating over the photograph is read
                      by neither. */}
                  <figcaption className="mt-3 text-sm leading-relaxed text-espresso/70">
                    {caption}
                  </figcaption>
                </figure>
              </li>
            );
          })}
        </ul>
      </section>

      <section
        className="mt-16 rounded-2xl bg-beige/60 px-6 py-10 sm:px-10"
        aria-labelledby="visit-heading"
      >
        <div className="max-w-xl">
          <h2 id="visit-heading" className="text-2xl font-bold text-espresso">
            {copy.visitHeading}
          </h2>
          <p className="mt-3 leading-relaxed text-espresso/80">{copy.visitBody}</p>
          <address className="mt-5 not-italic text-espresso/80">
            {t.visitUsPage.addressStreet}
            <br />
            {t.visitUsPage.addressCityCountry}
            <br />
            {t.visitUsPage.hoursValue}
          </address>
          <LinkButton href="/visit-us" variant="primary" size="md" className="mt-6">
            {copy.visitCta}
          </LinkButton>
        </div>
      </section>
    </Container>
  );
}
