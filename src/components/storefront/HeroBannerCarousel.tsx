"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Feather,
  Layers,
  Ruler,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

export interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: string;
  headlineAccent?: string;
  description: string;
  subTags?: string[];
  ctaLabel: string;
  ctaHref: string;
  imageUrl: string;
  imageAlt: string;
  badgeText: string;
  bgColor?: string;
  waveColor?: string;
}

interface HeroBannerCarouselProps {
  slides: HeroSlide[];
}

export function HeroBannerCarousel({ slides }: HeroBannerCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [manualPaused, setManualPaused] = useState(false);

  const count = slides.length;

  useEffect(() => {
    if (count <= 1 || manualPaused) return;

    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 4500);

    return () => window.clearInterval(timer);
  }, [count, manualPaused, activeIndex]);

  const current = slides[activeIndex] ?? slides[0];
  if (!current) return null;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);

  const bgColor = current.bgColor || "#5E1031";
  const waveColor = current.waveColor || "#8B224B";

  return (
    <section
      aria-label="Featured collections"
      className="relative w-full overflow-hidden border-b border-brand-border text-white transition-colors duration-700"
      style={{ backgroundColor: bgColor }}
      onFocusCapture={() => setManualPaused(true)}
      onBlurCapture={() => setManualPaused(false)}
    >
      {/* Full-Bleed Responsive Stage */}
      <div className="relative flex w-full flex-col lg:h-[430px] lg:flex-row xl:h-[465px]">
        {/* Right-Side Full-Bleed Photography (stacked on top on mobile, right 52% on desktop) */}
        <div className="relative h-52 w-full overflow-hidden sm:h-72 lg:order-2 lg:h-full lg:w-[52%]">
          {slides.map((slide, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={slide.id}
                src={slide.imageUrl}
                alt={slide.imageAlt}
                aria-hidden={!isCurrent}
                className={`absolute inset-0 h-full w-full object-cover object-top transition-all duration-700 ease-out ${
                  isCurrent
                    ? "opacity-100 scale-100"
                    : "pointer-events-none opacity-0 scale-[1.03]"
                }`}
              />
            );
          })}

          {/* Mobile bottom fade into content block */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 lg:hidden"
            style={{
              background: `linear-gradient(to top, ${bgColor}, transparent)`,
            }}
          />

          {/* Desktop Organic Curved S-Wave Divider on Left Edge of Photo */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 600"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-y-0 -left-px z-10 hidden h-full w-24 lg:block xl:w-32"
          >
            {/* Outer Translucent Accent Wave */}
            <path
              d="M0,0 L72,0 C118,140 24,250 76,400 C102,480 86,550 48,600 L0,600 Z"
              fill={waveColor}
              fillOpacity="0.55"
              className="transition-colors duration-700"
            />
            {/* Main Solid Background Wave */}
            <path
              d="M0,0 L52,0 C98,140 8,250 58,400 C82,480 68,550 32,600 L0,600 Z"
              fill={bgColor}
              className="transition-colors duration-700"
            />
          </svg>
        </div>

        {/* Left-Side Editorial Content (full width on mobile, left 48% on desktop) */}
        <div className="relative z-10 flex w-full items-center lg:order-1 lg:h-full lg:w-[48%]">
          <div className="mx-auto w-full max-w-2xl px-5 pt-3 pb-12 sm:px-8 sm:pt-5 lg:ml-auto lg:mr-0 lg:max-w-[600px] lg:py-7 lg:pl-14 lg:pr-6 xl:pl-20">
            {/* Eyebrow Pill */}
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 font-heading text-[11px] font-semibold uppercase tracking-[0.16em] text-amber-200 backdrop-blur-sm">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {current.eyebrow}
            </span>

            {/* Headline */}
            <h1 className="mt-3 font-heading text-2xl font-bold leading-[1.14] tracking-tight text-white sm:text-3xl xl:text-[38px]">
              {current.headline}
              {current.headlineAccent && (
                <span className="mt-0.5 block text-amber-200">
                  {current.headlineAccent}
                </span>
              )}
            </h1>

            {/* Description */}
            <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-white/85">
              {current.description}
            </p>

            {/* Sub-category pipe strip */}
            {current.subTags && current.subTags.length > 0 && (
              <p className="mt-2.5 font-heading text-xs font-medium tracking-wide text-white/75">
                {current.subTags.join("  |  ")}
              </p>
            )}

            {/* Primary & Secondary CTAs */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Link
                href={current.ctaHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-5 font-heading text-sm font-bold text-brand-primary shadow-md transition hover:bg-amber-50"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/size-chart"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/30 bg-white/10 px-5 font-heading text-sm font-semibold text-white backdrop-blur-sm transition hover:border-white/60 hover:bg-white/20"
              >
                <Ruler className="h-4 w-4 text-amber-200" aria-hidden="true" />
                <span>Size Chart</span>
              </Link>
            </div>

            {/* 3 Feature Badges */}
            <div className="mt-5 hidden flex-wrap items-center gap-5 border-t border-white/15 pt-3.5 text-xs font-medium text-white/85 sm:flex">
              <span className="inline-flex items-center gap-2">
                <Feather className="h-4 w-4 text-amber-200" aria-hidden="true" />
                Comfort Fit
              </span>
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-amber-200" aria-hidden="true" />
                Durable Fabric
              </span>
              <span className="inline-flex items-center gap-2">
                <Layers className="h-4 w-4 text-amber-200" aria-hidden="true" />
                Daily Clinical Use
              </span>
            </div>
          </div>
        </div>

        {/* Left / Right Navigation Arrows */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner slide"
              className="absolute left-2.5 top-28 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition hover:bg-black/60 sm:top-36 lg:left-4 lg:top-1/2 lg:-translate-y-1/2 lg:h-10 lg:w-10"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner slide"
              className="absolute right-2.5 top-28 z-20 inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition hover:bg-black/60 sm:top-36 lg:right-4 lg:top-1/2 lg:-translate-y-1/2 lg:h-10 lg:w-10"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Bottom Pill Dots */}
        {count > 1 && (
          <div className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/30 px-3 py-1.5 backdrop-blur-md lg:bottom-5">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Show slide ${idx + 1}: ${slide.badgeText}`}
                aria-current={idx === activeIndex ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={`h-2 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? "w-7 bg-white"
                    : "w-2 bg-white/45 hover:bg-white/75"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
