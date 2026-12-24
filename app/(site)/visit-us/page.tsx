import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { site } from "@/data/site";
import { buildMetadata, localBusinessJsonLd } from "@/lib/seo";
import { JsonLd } from "@/components/seo/JsonLd";
import { Container } from "@/components/ui/Container";
import { getServerDictionary } from "@/lib/i18n/server";
import { interpolate } from "@/lib/i18n/interpolate";

export const metadata: Metadata = buildMetadata({
  title: "Visit Us",
  description: `Visit Max & Lizzy at ${site.address.street}, ${site.address.city}. Open daily 10am–9pm. Get directions and store hours.`,
  pathname: "/visit-us",
});

export default async function VisitUsPage() {
  const { dict: t } = await getServerDictionary();

  // storefront-exterior.jpg is a wide banner-shaped shot (not square like the
  // other three), so it gets its own full-width row below instead of being
  // squeezed into the square grid — cropping it to a square would zoom in
  // hard and cut off most of the storefront.
  const STOREFRONT_PHOTO = { src: "/images/store/storefront-exterior.jpg", alt: t.visitUsPage.exteriorAlt };
  const STORE_PHOTOS = [
    { src: "/images/store/shop-interior.jpg", alt: t.visitUsPage.interiorAlt },
    { src: "/images/store/toy-shelf-display.jpg", alt: t.visitUsPage.shelfAlt },
    { src: "/images/store/checkout-counter.jpg", alt: t.visitUsPage.counterAlt },
  ];

  return (
    <Container className="py-12">
      <JsonLd data={localBusinessJsonLd()} />
      <h1 className="text-4xl font-bold text-espresso sm:text-5xl">{t.visitUsPage.title}</h1>

      <div className="mt-10 grid gap-10 lg:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-2xl border border-tan/50">
            <iframe
              title={interpolate(t.visitUsPage.mapAria, { name: site.name, address: site.address.street })}
              src={site.googleMapsEmbedSrc}
              width="100%"
              height="360"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block"
            />
          </div>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(site.googleMapsQuery)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block font-semibold text-terracotta-dark hover:underline"
          >
            {t.visitUsPage.getDirections}
          </a>
        </div>

        <div className="space-y-8">
          <section aria-labelledby="address-heading">
            <h2 id="address-heading" className="text-lg font-bold text-espresso">
              {t.visitUsPage.addressHeading}
            </h2>
            <address className="mt-2 not-italic text-espresso/80">
              {t.visitUsPage.addressStreet}
              <br />
              {t.visitUsPage.addressCityCountry}
            </address>
          </section>

          <section aria-labelledby="hours-heading">
            <h2 id="hours-heading" className="text-lg font-bold text-espresso">
              {t.visitUsPage.hoursHeading}
            </h2>
            <dl className="mt-2 grid grid-cols-2 gap-y-1 text-sm text-espresso/80 max-w-xs">
              {site.hours.map((h) => (
                <div key={h.day} className="contents">
                  <dt className="font-medium">{t.visitUsPage.days[h.day]}</dt>
                  <dd>{t.visitUsPage.hoursValue}</dd>
                </div>
              ))}
            </dl>
          </section>

          <section aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="text-lg font-bold text-espresso">
              {t.visitUsPage.contactHeading}
            </h2>
            <p className="mt-2 text-espresso/80">
              {t.visitUsPage.phoneLabel}{" "}
              <a href={site.phoneHref} className="hover:text-terracotta-dark">{site.phone}</a>
            </p>
            <p className="mt-1 text-espresso/80">
              {t.visitUsPage.emailLabel}{" "}
              <a href={`mailto:${site.email}`} className="hover:text-terracotta-dark">{site.email}</a>
            </p>
          </section>
        </div>
      </div>

      <section className="mt-16" aria-labelledby="photos-heading">
        <h2 id="photos-heading" className="text-2xl font-bold text-espresso">
          {t.visitUsPage.insideShopHeading}
        </h2>
        <div className="relative mt-6 aspect-[21/9] overflow-hidden rounded-2xl">
          <Image
            src={STOREFRONT_PHOTO.src}
            alt={STOREFRONT_PHOTO.alt}
            fill
            className="object-cover"
            sizes="100vw"
            quality={90}
          />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-4 lg:grid-cols-3">
          {STORE_PHOTOS.map((photo) => (
            <div key={photo.src} className="relative aspect-square overflow-hidden rounded-2xl">
              <Image src={photo.src} alt={photo.alt} fill className="object-cover" sizes="(min-width: 1024px) 33vw, 50vw" quality={90} />
            </div>
          ))}
        </div>
        {/* /visit-us is about getting here; /our-shop is about what it looks
            like once you do. Four photos is the right number for a practical
            page, so the rest of the shoot lives behind this link. */}
        <Link
          href="/our-shop"
          className="mt-6 inline-block font-semibold text-terracotta-dark underline-offset-4 hover:underline"
        >
          {t.visitUsPage.morePhotosLink}
        </Link>
      </section>
    </Container>
  );
}
