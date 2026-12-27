"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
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
  const touchStartX = useRef<number | null>(null);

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

  const handleTouchStart = (e: TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null || count <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  return (
    <section
      aria-label="Featured collections"
      className="relative w-full overflow-hidden bg-brand-header text-white"
      onFocusCapture={() => setManualPaused(true)}
      onBlurCapture={() => setManualPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Edge-to-Edge Full-Bleed E-Commerce Campaign Slider (No Boxes, No Borders) */}
      <div className="relative flex w-full flex-col lg:block lg:h-[460px] xl:h-[510px]">
        {/* Photography Layer: Full width on Mobile top & shifted right on Desktop for unobstructed subjects */}
        <div className="relative h-60 w-full overflow-hidden sm:h-72 md:h-80 lg:absolute lg:inset-y-0 lg:right-0 lg:h-full lg:w-[70%]">
          {slides.map((slide, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              // eslint-disable-next-line @next/next/img-element
              <img
                key={slide.id}
                src={slide.imageUrl}
                alt={slide.imageAlt}
                aria-hidden={!isCurrent}
                className={`absolute inset-0 h-full w-full object-cover object-[center_20%] transition-all duration-700 ease-out ${isCurrent
                  ? "opacity-100 scale-100"
                  : "pointer-events-none opacity-0 scale-[1.02]"
                  }`}
              />
            );
          })}

          {/* Mobile/Tablet: Subtle, light bottom edge fade into brand-header */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-10 lg:hidden"
            style={{
              background:
                "linear-gradient(to top, var(--color-header-bg) 0%, color-mix(in srgb, var(--color-header-bg) 30%, transparent) 50%, transparent 100%)",
            }}
          />

          {/* Laptop/Desktop: Light-intensity horizontal edge blend (keeps photo crisp & bright) */}
          <div
            aria-hidden="true"
            className="pointer-events-none hidden lg:block lg:absolute lg:inset-0"
            style={{
              background:
                "linear-gradient(90deg, var(--color-header-bg) 0%, color-mix(in srgb, var(--color-header-bg) 65%, transparent) 12%, color-mix(in srgb, var(--color-header-bg) 22%, transparent) 28%, transparent 48%)",
            }}
          />
        </div>

        {/* Editorial Campaign Copy & Dual CTAs */}
        <div className="relative z-10 mx-auto flex w-full max-w-7xl items-center px-5 pt-2 pb-11 sm:px-8 sm:pt-3 sm:pb-12 lg:h-full lg:px-14 lg:py-0 xl:px-16">
          <div className="mx-auto flex max-w-md flex-col items-center text-center sm:max-w-lg lg:mx-0 lg:max-w-[460px] lg:items-start lg:text-left">
            <span className="font-heading text-[10px] font-bold uppercase tracking-[0.16em] text-amber-200/95 sm:text-[11px] sm:tracking-[0.2em]">
              {current.eyebrow}
            </span>

            <h1 className="mt-1.5 font-heading text-xl font-bold leading-[1.16] tracking-tight text-white sm:mt-2 sm:text-3xl sm:leading-[1.12] lg:text-[40px] xl:text-[44px]">
              {current.headline}
              {current.headlineAccent && (
                <span className="mt-0.5 block text-amber-200 sm:mt-1">
                  {current.headlineAccent}
                </span>
              )}
            </h1>

            <p className="mt-2 line-clamp-2 max-w-sm text-[11px] leading-snug text-white/80 sm:mt-3 sm:max-w-md sm:text-sm sm:leading-relaxed">
              {current.description}
            </p>

            <div className="mt-5 flex w-full flex-wrap items-center justify-center gap-3 sm:mt-6 lg:w-auto lg:justify-start">
              <Link
                href={current.ctaHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-6 font-heading text-xs font-bold text-brand-header shadow-md transition hover:-translate-y-px hover:bg-amber-50 active:translate-y-0 sm:px-7 sm:text-sm"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/bulk-orders"
                className="inline-flex min-h-[44px] items-center rounded-full border border-white/30 bg-white/5 px-5 font-heading text-xs font-semibold text-white backdrop-blur-xs transition hover:bg-white/15 sm:text-sm"
              >
                Bulk Orders
              </Link>
            </div>
          </div>
        </div>

        {/* Clean Prev / Next Arrows (Laptop/Desktop) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner slide"
              className="absolute left-4 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/50 lg:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner slide"
              className="absolute right-4 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/25 text-white backdrop-blur-sm transition hover:bg-black/50 lg:inline-flex"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Minimal Bottom Slide Dots */}
        {count > 1 && (
          <div className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 backdrop-blur-sm lg:bottom-5">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Show slide ${idx + 1}: ${slide.badgeText}`}
                aria-current={idx === activeIndex ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${idx === activeIndex
                  ? "w-6 bg-white"
                  : "w-1.5 bg-white/45 hover:bg-white/80"
                  }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
