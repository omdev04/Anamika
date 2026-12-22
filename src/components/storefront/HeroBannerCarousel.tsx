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
      {/* Full-Width Responsive Image Slider (16:9 friendly height on laptop/desktop) */}
      <div className="relative h-[300px] w-full sm:h-[420px] lg:h-[540px] xl:h-[600px]">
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
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/65 via-black/20 to-transparent"
        />

        {/* Simple Headline + CTA Button anchored cleanly at bottom-left */}
        <div className="relative z-10 mx-auto flex h-full max-w-7xl items-end px-5 pb-10 sm:px-10 sm:pb-12 lg:px-14">
          <div className="max-w-lg">
            <h1 className="font-heading text-xl font-bold leading-tight tracking-tight text-white drop-shadow-sm sm:text-3xl lg:text-4xl">
              {current.headline}
              {current.headlineAccent ? ` ${current.headlineAccent}` : ""}
            </h1>

            <div className="mt-4">
              <Link
                href={current.ctaHref}
                className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-6 font-heading text-sm font-semibold text-brand-primary shadow-md transition hover:bg-neutral-100"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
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
