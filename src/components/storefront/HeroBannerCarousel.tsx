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
      className="relative w-full overflow-hidden border-b border-brand-border bg-neutral-900 text-white"
      onFocusCapture={() => setManualPaused(true)}
      onBlurCapture={() => setManualPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-Width Responsive Image Slider */}
      <div className="relative h-[280px] w-full sm:h-[360px] lg:h-[460px] xl:h-[500px]">
        {slides.map((slide, idx) => {
          const isCurrent = idx === activeIndex;
          return (
            // eslint-disable-next-line @next/next/img-element
            <img
              key={slide.id}
              src={slide.imageUrl}
              alt={slide.imageAlt}
              aria-hidden={!isCurrent}
              className={`absolute inset-0 h-full w-full object-cover object-[center_22%] transition-opacity duration-700 ease-out ${
                isCurrent ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            />
          );
        })}

        {/* Subtle bottom-left gradient scrim for text readability without covering faces */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent sm:from-black/60 sm:via-black/15"
        />

        {/* Simple Headline + CTA Button anchored cleanly at bottom-left */}
        <div className="relative z-10 mx-auto flex h-full max-w-7xl items-end px-4 pb-8 sm:px-8 sm:pb-10 lg:px-12">
          <div className="max-w-[260px] rounded-xl bg-black/20 p-3 backdrop-blur-[2px] sm:max-w-sm sm:rounded-2xl sm:border sm:border-white/15 sm:p-5 sm:shadow-lg sm:backdrop-blur-md">
            <h1 className="font-heading text-base font-bold leading-snug tracking-tight text-white drop-shadow-sm sm:text-2xl lg:text-[26px]">
              {current.headline}
              {current.headlineAccent ? ` ${current.headlineAccent}` : ""}
            </h1>

            <div className="mt-2.5 sm:mt-3.5">
              <Link
                href={current.ctaHref}
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-white px-4 font-heading text-xs font-semibold text-brand-primary shadow-sm transition hover:bg-neutral-100 sm:min-h-[40px] sm:gap-2 sm:px-5 sm:text-sm"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Prev / Next Arrows */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner slide"
              className="absolute left-4 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/60 lg:inline-flex"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner slide"
              className="absolute right-4 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition hover:bg-black/60 lg:inline-flex"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Slide Dots */}
        {count > 1 && (
          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 backdrop-blur-sm lg:bottom-4">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Show slide ${idx + 1}: ${slide.badgeText}`}
                aria-current={idx === activeIndex ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? "w-5 bg-white"
                    : "w-1.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
