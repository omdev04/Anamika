import type { Metadata } from "next";
import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Building2,
  CheckCircle2,
  ChevronDown,
  GraduationCap,
  HeartPulse,
  Quote,
  Ruler,
  ShieldCheck,
  Sparkles,
  Star,
  Stethoscope,
  Truck,
} from "lucide-react";
import { ProductCard } from "@/components/storefront/ProductCard";
import { HeroBannerCarousel, type HeroSlide } from "@/components/storefront/HeroBannerCarousel";
import {
  Award3DIcon,
  Dental3DIcon,
  Doctor3DIcon,
  Industrial3DIcon,
  Manufacturer3DIcon,
  Nursing3DIcon,
  Paramedical3DIcon,
  Shield3DIcon,
  Student3DIcon,
  Truck3DIcon,
} from "@/components/ui/Trust3DIcons";
import { getPublishedThemeAndBranding } from "@/modules/branding/service";
import { getPublishedHomeCmsData } from "@/modules/cms/service";
import { getProductFallbackImage } from "@/modules/catalogue/fallback-image";
import {
  safeGetStorefrontTaxonomies,
  safeQueryStorefrontProducts,
} from "@/modules/catalogue/storefront-helpers";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Medical Aprons, Nursing Uniforms, OT Scrubs & Custom Name Plates",
  description:
    "Style | Comfort | Confidence. Shop medical aprons, OT scrubs, nursing uniforms, industrial coats, and custom name plates across India.",
  alternates: { canonical: "/" },
};

const FALLBACK_CATEGORIES = [
  { name: "Doctor Aprons", slug: "doctor-aprons", image: "/images/prod-apron.jpg", subtitle: "Sizes 30–48" },
  { name: "Nursing Uniforms", slug: "nursing-uniforms", image: "/images/prod-nursing.jpg", subtitle: "Camel & White" },
  { name: "Scrubs & OT Dress", slug: "scrubs-ot-dress", image: "/images/prod-scrubs.jpg", subtitle: "S/M to 5XL" },
  { name: "Winter Sweaters", slug: "sweaters", image: "/images/prod-sweater.jpg", subtitle: "Hospital Knit" },
  { name: "Name Plates", slug: "name-plates", image: "/images/prod-nameplate.jpg", subtitle: "14 Role Colours" },
  { name: "ID Accessories", slug: "accessories", image: "/images/prod-id-accessories.jpg", subtitle: "Lanyards & Holders" },
];

const FALLBACK_PROFESSIONS = [
  { name: "Doctors", slug: "doctors", description: "Tailored pure-cotton & designer clinical coats." },
  { name: "Nursing Staff", slug: "nursing-staff", description: "Breathable stitched tunics and salwar sets." },
  { name: "Paramedical / OT", slug: "paramedical-ot", description: "12-colour V-neck scrub suits & OT uniforms." },
  { name: "Dental", slug: "dental", description: "Stain-resistant clinical aprons & scrub sets." },
  { name: "Students", slug: "students", description: "College-approved aprons & custom name plates." },
  { name: "Industrial", slug: "industrial", description: "Heavy-duty knee-length lab & factory coats." },
];

const FALLBACK_FAQS = [
  {
    id: "faq-1",
    question: "How do I choose the right size before ordering?",
    answer:
      "Every garment product page includes a Size Chart modal and you can also view full chest, shoulder, and length measurements on our Size Chart page. Because we have a strict no-replacement / no-return policy, please measure before placing your order.",
  },
  {
    id: "faq-2",
    question: "Can I order a custom name plate with magnetic backing?",
    answer:
      "Yes. Our Name Plate Studio lets you choose from 14 healthcare role colours (Doctors, Matron, SN, Scientific Officer / वैज्ञानिक अधिकारी, Pharmacist / औषध निर्माण अधिकारी, Laboratory Technician / प्रयोगशाळा तंत्रज्ञ, Student, etc.), Brass Coated or Acrylic finishes, Safety Pin or Magnetic fitting (+₹50), and an optional protective Glass Shield (+₹50).",
  },
  {
    id: "faq-3",
    question: "Do you accept Cash on Delivery (COD)?",
    answer:
      "No. All orders on Anamika Garments are prepaid via Online Payment (UPI, Cards, Netbanking via Razorpay). Cash on Delivery is not available.",
  },
  {
    id: "faq-4",
    question: "How do hospitals and medical colleges place bulk orders?",
    answer:
      "Use our Bulk Orders page to submit your institution name, required garments, quantities, and custom logo/name embroidery needs. Our institutional desk responds with a GST-ready quotation.",
  },
];

const FALLBACK_TESTIMONIALS = [
  {
    id: "test-1",
    authorName: "Dr. Sneha Kulkarni",
    authorRole: "Consultant Physician",
    institution: "Pune",
    quote:
      "The pure cotton half-sleeve aprons hold their crisp structure even after repeated hospital washes. Pockets are deep enough for stethoscopes and notes.",
    rating: 5,
    sortOrder: 1,
  },
  {
    id: "test-2",
    authorName: "Matron Kavita Deshmukh",
    authorRole: "Nursing Superintendent",
    institution: "Nashik",
    quote:
      "We ordered 65 stitched nursing uniforms and role-coded name plates for our ward team. Consistent sizing across S to 4XL and timely GST billing.",
    rating: 5,
    sortOrder: 2,
  },
  {
    id: "test-3",
    authorName: "Dr. Rohan Mehta",
    authorRole: "Dental & Implant Clinic",
    institution: "Mumbai",
    quote:
      "The OT scrub suits are breathable for 10-hour clinic days, and the brass-coated magnetic name plates look sharp without damaging coats.",
    rating: 5,
    sortOrder: 3,
  },
];

function getProfession3DIcon(slug: string) {
  if (slug.includes("nurs")) return Nursing3DIcon;
  if (slug.includes("paramedical") || slug.includes("ot")) return Paramedical3DIcon;
  if (slug.includes("student")) return Student3DIcon;
  if (slug.includes("dental")) return Dental3DIcon;
  if (slug.includes("industrial")) return Industrial3DIcon;
  return Doctor3DIcon;
}

export default async function HomePage() {
  const [
    { branding },
    { items: featuredProducts },
    { categories, professions },
    cmsData,
  ] = await Promise.all([
    getPublishedThemeAndBranding(),
    safeQueryStorefrontProducts({ pageSize: 8, sort: "popular" }),
    safeGetStorefrontTaxonomies(),
    getPublishedHomeCmsData(),
  ]);

  const categoryTiles =
    categories.length > 0
      ? categories.slice(0, 6).map((cat) => ({
        name: cat.name,
        slug: cat.slug,
        href: cat.slug === "name-plates" ? "/name-plates" : `/category/${cat.slug}`,
        image:
          cat.imageUrl ||
          getProductFallbackImage({ categorySlug: cat.slug, categoryName: cat.name }),
        subtitle: cat.slug === "name-plates" ? "13 Role Colours" : "Shop Collection",
      }))
      : FALLBACK_CATEGORIES.map((c) => ({
        ...c,
        href: c.slug === "name-plates" ? "/name-plates" : `/category/${c.slug}`,
      }));

  const professionCards = professions.length > 0 ? professions : FALLBACK_PROFESSIONS;
  const faqs = cmsData.faqs.length > 0 ? cmsData.faqs.slice(0, 4) : FALLBACK_FAQS;
  const testimonials =
    cmsData.testimonials.length > 0 ? cmsData.testimonials.slice(0, 3) : FALLBACK_TESTIMONIALS;

  const HERO_PALETTES = [
    { bgColor: "#F4B8CC", waveColor: "#E89CB6" },
    { bgColor: "#F0AEC4", waveColor: "#E491AD" },
    { bgColor: "#ECA5BD", waveColor: "#DF87A5" },
  ];

  const heroBanners = cmsData.banners.filter((b) => b.placement === "HERO");

  const heroSlides: HeroSlide[] =
    heroBanners.length > 0
      ? heroBanners.map((b, idx) => {
        const palette = HERO_PALETTES[idx % HERO_PALETTES.length];
        return {
          id: b.id,
          eyebrow: branding.tagline,
          headline: b.title,
          description: b.subtitle || "Quality clinical apparel & institutional uniforms.",
          ctaLabel: b.ctaLabel || "Shop All Apparel",
          ctaHref: b.ctaUrl || "/shop",
          imageUrl: b.imageUrl || "/images/hero-slide-1.jpg",
          imageAlt: b.title,
          badgeText: b.title,
          bgColor: palette.bgColor,
          waveColor: palette.waveColor,
        };
      })
      : [
        {
          id: "slide-aprons",
          eyebrow: "Aprons Collection",
          headline: "Professional Aprons",
          headlineAccent: "for Doctors & Lab Staff",
          description:
            "Breathable pure-cotton doctor coats and designer clinical aprons engineered for long OPD and hospital shifts.",
          subTags: ["Doctor Aprons", "Dental Aprons", "Industrial Aprons"],
          ctaLabel: "Shop Doctor Aprons",
          ctaHref: "/category/doctor-aprons",
          imageUrl: "/images/hero-slide-1.jpg",
          imageAlt: "Indian doctors wearing tailored pure-white cotton medical aprons",
          badgeText: "Aprons Collection",
          bgColor: "#F4B8CC",
          waveColor: "#E89CB6",
        },
        {
          id: "slide-scrubs",
          eyebrow: "Scrubs & Accessories",
          headline: "Scrubs, Uniforms &",
          headlineAccent: "Professional Accessories",
          description:
            "Colourfast V-neck OT scrub suits from S/M to 5XL, paired with student aprons and custom role-coded name plates.",
          subTags: ["Scrub Suits", "Student Aprons", "Name Plates"],
          ctaLabel: "Explore OT Scrubs",
          ctaHref: "/category/scrubs-ot-dress",
          imageUrl: "/images/hero-slide-2.jpg",
          imageAlt: "Surgeons and OT staff in deep burgundy and clinical teal scrub suits",
          badgeText: "Scrubs & Accessories",
          bgColor: "#F0AEC4",
          waveColor: "#E491AD",
        },
        {
          id: "slide-nursing",
          eyebrow: "Medical & Professional Wear",
          headline: "Clinical Apparel Tailored",
          headlineAccent: "for Everyday Confidence",
          description:
            "Classic camel and white stitched nursing sets and custom brass or acrylic name plates across 13 healthcare roles.",
          subTags: ["Nursing Uniforms", "Brass Name Plates", "Bulk Institutional"],
          ctaLabel: "Shop All Apparel",
          ctaHref: "/shop",
          imageUrl: "/images/hero-slide-3.jpg",
          imageAlt: "Matron and staff nurse in camel and white stitched uniforms with brass name plates",
          badgeText: "Medical & Professional Wear",
          bgColor: "#ECA5BD",
          waveColor: "#DF87A5",
        },
      ];

  return (
    <div className="overflow-x-hidden">
      {/* 1. Auto-Scrolling Hero Banner Carousel */}
      <HeroBannerCarousel slides={heroSlides} />

      {/* 2. Compact Responsive Trust Strip with 3D Icons */}
      <section className="border-b border-brand-border bg-brand-bg py-4 sm:py-5">
        <div className="mx-auto grid max-w-7xl grid-cols-2 gap-2.5 px-3 sm:gap-4 sm:px-6 lg:grid-cols-4 lg:px-8">
          <div className="flex flex-col items-center gap-2 rounded-2xl border border-brand-border/80 bg-white p-3 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-brand-primary/35 hover:shadow-md sm:flex-row sm:gap-3.5 sm:px-4 sm:py-3.5 sm:text-left">
            <Shield3DIcon className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" />
            <div className="min-w-0">
              <p className="font-heading text-xs font-bold text-brand-primary sm:text-sm">
                Clinical-Grade Fabric
              </p>
              <p className="text-[11px] text-brand-muted sm:text-xs">Breathable &amp; colourfast</p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 rounded-2xl border border-brand-border/80 bg-white p-3 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-brand-primary/35 hover:shadow-md sm:flex-row sm:gap-3.5 sm:px-4 sm:py-3.5 sm:text-left">
            <Truck3DIcon className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" />
            <div className="min-w-0">
              <p className="font-heading text-xs font-bold text-brand-primary sm:text-sm">
                Pan-India Delivery
              </p>
              <p className="text-[11px] text-brand-muted sm:text-xs">28 States &amp; 8 UTs</p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 rounded-2xl border border-brand-border/80 bg-white p-3 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-brand-primary/35 hover:shadow-md sm:flex-row sm:gap-3.5 sm:px-4 sm:py-3.5 sm:text-left">
            <Award3DIcon className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" />
            <div className="min-w-0">
              <p className="font-heading text-xs font-bold text-brand-primary sm:text-sm">
                Custom Branding
              </p>
              <p className="text-[11px] text-brand-muted sm:text-xs">Embroidery &amp; name plates</p>
            </div>
          </div>

          <div className="flex flex-col items-center gap-2 rounded-2xl border border-brand-border/80 bg-white p-3 text-center shadow-xs transition hover:-translate-y-0.5 hover:border-brand-primary/35 hover:shadow-md sm:flex-row sm:gap-3.5 sm:px-4 sm:py-3.5 sm:text-left">
            <Manufacturer3DIcon className="h-9 w-9 shrink-0 sm:h-11 sm:w-11" />
            <div className="min-w-0">
              <p className="font-heading text-xs font-bold text-brand-primary sm:text-sm">
                Direct Manufacturer
              </p>
              <p className="text-[11px] text-brand-muted sm:text-xs">In-house stitched &amp; checked</p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Editorial Shop by Category Gallery */}
      <section className="border-b border-brand-border/70 bg-white py-10 sm:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-brand-secondary">
                Collections
              </p>
              <h2 className="mt-0.5 font-heading text-xl font-bold tracking-tight text-brand-primary sm:text-2xl">
                Shop by Category
              </h2>
            </div>
            <Link
              href="/shop"
              className="group inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand-border bg-brand-bg/60 px-3.5 py-1.5 font-heading text-xs font-semibold text-brand-primary transition hover:border-brand-primary hover:bg-brand-primary hover:text-white sm:text-sm"
            >
              <span>View All</span>
              <ArrowRight
                className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
            {categoryTiles.map((cat) => (
              <Link
                key={cat.slug}
                href={cat.href}
                className="group flex flex-col rounded-2xl focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border border-brand-border/80 bg-[#F3EBEF] transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-brand-primary/40 group-hover:bg-[#EDE1E7] group-hover:shadow-md">
                  {/* eslint-disable-next-line @next/next/img-element */}
                  <img
                    src={cat.image}
                    alt={cat.name}
                    loading="lazy"
                    className="h-full w-full object-cover object-top mix-blend-multiply transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute bottom-2.5 right-2.5 flex h-7 w-7 scale-90 items-center justify-center rounded-full bg-white/95 text-brand-primary opacity-0 shadow-sm ring-1 ring-black/5 transition-all duration-300 group-hover:scale-100 group-hover:opacity-100"
                  >
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </span>
                </div>

                <p className="mt-2.5 text-center font-heading text-[13px] font-semibold leading-snug tracking-tight text-brand-text transition-colors duration-200 group-hover:text-brand-primary sm:text-sm">
                  {cat.name}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* 3. Featured Apparel & Best Sellers */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
              Storefront Highlights
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
              Featured Apparel &amp; Accessories
            </h2>
          </div>
          <Link
            href="/shop"
            className="inline-flex min-h-[44px] items-center gap-2 rounded-md border border-brand-primary px-5 font-heading text-xs font-semibold text-brand-primary transition hover:bg-brand-primary hover:text-white"
          >
            <span>Browse All Products</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        {featuredProducts.length > 0 ? (
          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-5 lg:grid-cols-4">
            {featuredProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-brand-border bg-white p-8 text-center">
            <p className="font-heading text-base font-semibold text-brand-primary">
              Catalogue ready for live store data
            </p>
            <p className="mt-1 text-sm text-brand-muted">
              Browse categories or explore custom name plates and size charts.
            </p>
            <Link
              href="/shop"
              className="mt-4 inline-flex min-h-[44px] items-center rounded-md bg-brand-primary-button px-5 font-heading text-xs font-semibold text-brand-button-text"
            >
              Open Shop Catalogue
            </Link>
          </div>
        )}
      </section>

      {/* 6. Spotlight Feature Split: Custom Name Plate Configurator */}
      <section className="bg-brand-bg py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 items-center gap-6 overflow-hidden rounded-3xl border border-brand-border bg-white p-5 shadow-xs sm:p-8 lg:grid-cols-12 lg:gap-10 lg:p-10">
            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-brand-border/80 bg-brand-mint/40">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/name-plates-showcase.jpg"
                alt="Custom brass-coated and acrylic medical name plates with magnetic clasp"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-white/95 px-3 py-1 font-heading text-[11px] font-semibold text-brand-primary shadow-sm backdrop-blur-xs">
                  14 Role Colours &middot; Pin &amp; Magnetic
                </span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <p className="font-heading text-[11px] font-bold uppercase tracking-wider text-brand-secondary">
              Custom Name Plates
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold tracking-tight text-brand-primary sm:text-3xl">
              Medical Name Plates
            </h2>
            <p className="mt-2 text-sm text-brand-muted sm:text-base">
              Role-coded colours for doctors, nurses, and hospital staff with live preview.
            </p>

            <div className="mt-5 grid grid-cols-3 gap-2.5 sm:gap-3">
              {[
                { label: "Acrylic", price: "₹150" },
                { label: "Acrylic Coated", price: "₹250" },
                { label: "Brass Coated", price: "₹350" },
              ].map((tier) => (
                <Link
                  key={tier.label}
                  href="/name-plates"
                  className="group rounded-2xl border border-brand-border bg-brand-bg/40 px-3 py-3 text-center transition hover:border-brand-primary/50 hover:bg-brand-bg"
                >
                  <p className="font-heading text-[11px] font-semibold text-brand-text sm:text-[13px]">
                    {tier.label}
                  </p>
                  <p className="mt-1 font-heading text-[15px] font-bold tracking-tight text-brand-primary tabular-nums sm:text-base">
                    {tier.price}
                  </p>
                </Link>
              ))}
            </div>

            <p className="mt-3.5 text-xs font-medium text-brand-muted">
              Safety Pin or Magnetic Clasp &middot; Optional Glass Shield (+₹50)
            </p>

            <div className="mt-6 flex flex-wrap items-center gap-4">
              <Link
                href="/name-plates"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-brand-primary px-6 font-heading text-sm font-semibold text-white shadow-sm transition hover:bg-brand-secondary"
              >
                <span>Personalise Name Plate</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <span className="font-heading text-sm font-semibold text-brand-secondary tabular-nums">
                Starting at ₹150
              </span>
            </div>
          </div>
          </div>
        </div>
      </section>

      {/* 7. Shop by Profession */}
      <section className="border-t border-brand-border bg-brand-mint/45 py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
                Tailored for Every Role
              </p>
              <h2 className="mt-1 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
                Shop by Profession
              </h2>
            </div>
            <Link
              href="/shop"
              className="inline-flex min-h-[44px] items-center gap-1 font-heading text-xs font-semibold text-brand-primary hover:text-brand-secondary"
            >
              <span>Explore Full Catalogue</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
            {professionCards.slice(0, 6).map((prof) => {
              const Icon3D = getProfession3DIcon(prof.slug);
              return (
                <Link
                  key={prof.slug}
                  href={`/profession/${prof.slug}`}
                  className="group flex flex-col items-start gap-3 rounded-2xl border border-brand-border bg-white p-4 transition hover:-translate-y-0.5 hover:border-brand-primary/40 hover:shadow-md sm:flex-row sm:items-start sm:gap-4 sm:p-5"
                >
                  <Icon3D className="h-10 w-10 shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-11 sm:w-11" />
                  <div className="min-w-0 flex-1">
                    <h3 className="font-heading text-sm font-bold text-brand-primary sm:text-base">
                      {prof.name}
                    </h3>
                    <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-brand-muted">
                      {prof.description || "Explore profession-specific uniforms."}
                    </p>
                    <span className="mt-2 inline-flex items-center gap-1 font-heading text-xs font-semibold text-brand-secondary">
                      <span>Explore</span>
                      <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" aria-hidden="true" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* 9. Frequently Asked Questions */}
      <section className="border-t border-brand-border bg-brand-bg py-12">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
              Common Questions
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
              Frequently Asked Questions
            </h2>
          </div>

          <div className="mt-7 space-y-3">
            {faqs.map((faq) => (
              <details
                key={faq.id}
                className="group rounded-xl border border-brand-border bg-white px-5 py-1 transition open:border-brand-primary/50 open:shadow-sm"
              >
                <summary className="flex min-h-[48px] cursor-pointer list-none items-center justify-between gap-4 font-heading text-sm font-semibold text-brand-primary">
                  <span>{faq.question}</span>
                  <ChevronDown
                    className="h-4 w-4 shrink-0 text-brand-secondary transition group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="border-t border-brand-border/60 pb-4 pt-3 text-sm leading-relaxed text-brand-muted">
                  {faq.answer}
                </p>
              </details>
            ))}
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/faq"
              className="inline-flex min-h-[44px] items-center gap-1 font-heading text-xs font-semibold text-brand-primary hover:text-brand-secondary"
            >
              <span>View All FAQs &amp; Store Policies</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* 10. Testimonials */}
      <section className="border-t border-brand-border bg-white py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <p className="font-heading text-xs font-bold uppercase tracking-wider text-brand-secondary">
              Verified Healthcare Feedback
            </p>
            <h2 className="mt-1 font-heading text-2xl font-bold text-brand-primary sm:text-3xl">
              Trusted by Doctors, Nurses &amp; Clinics
            </h2>
          </div>

          <div className="mt-7 grid grid-cols-1 gap-5 md:grid-cols-3">
            {testimonials.map((t) => (
              <article
                key={t.id}
                className="flex flex-col justify-between rounded-2xl border border-brand-border bg-brand-bg p-6"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1 text-brand-accent" aria-label={`${t.rating} out of 5 stars`}>
                      {Array.from({ length: Math.max(1, Math.min(5, t.rating ?? 5)) }).map((_, idx) => (
                        <Star key={idx} className="h-4 w-4 fill-brand-accent text-brand-accent" aria-hidden="true" />
                      ))}
                    </div>
                    <Quote className="h-5 w-5 text-brand-primary/25" aria-hidden="true" />
                  </div>
                  <p className="mt-4 text-sm leading-relaxed text-brand-text">&ldquo;{t.quote}&rdquo;</p>
                </div>
                <div className="mt-5 border-t border-brand-border pt-3">
                  <p className="font-heading text-sm font-bold text-brand-primary">
                    {t.authorName}
                  </p>
                  {(t.authorRole || t.institution) && (
                    <p className="text-xs text-brand-muted">
                      {[t.authorRole, t.institution].filter(Boolean).join(", ")}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 11. Institutional & Bulk Orders CTA */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-6 rounded-3xl border border-rose-200/20 bg-brand-header p-6 text-white shadow-lg sm:p-10 lg:flex-row lg:items-center">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 font-heading text-xs font-semibold uppercase tracking-wider text-rose-100">
              <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
              Hospitals, Clinics &amp; Medical Colleges
            </span>
            <h2 className="mt-3 font-heading text-2xl font-bold text-white sm:text-3xl">
              Ordering Uniforms for a Team or Batch?
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-white/80">
              Get institutional pricing, custom chest-pocket embroidery, and consolidated GST
              invoicing for orders of 15+ garments.
            </p>
            <p className="mt-3 text-xs font-medium text-rose-200">
              Notice: No replacement or return. Please check the size chart before ordering.
            </p>
          </div>
          <Link
            href="/bulk-orders"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-full bg-white px-6 font-heading text-sm font-bold text-brand-primary shadow-md transition hover:bg-rose-50"
          >
            <span>Request Bulk Enquiry</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </section>
    </div>
  );
}
