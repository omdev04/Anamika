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

  const bgColor = current.bgColor || "#5E1031";
  const waveColor = current.waveColor || "#8B224B";

  return (
    <section
      aria-label="Featured collections"
      className="relative w-full overflow-hidden border-b border-brand-border text-white transition-colors duration-700"
      style={{ backgroundColor: bgColor }}
      onFocusCapture={() => setManualPaused(true)}
      onBlurCapture={() => setManualPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-Bleed Responsive Stage */}
      <div className="relative flex w-full flex-col lg:h-[420px] lg:flex-row xl:h-[450px]">
        {/* Photography: clean top banner on mobile, right 54% on desktop */}
        <div className="relative h-56 w-full overflow-hidden sm:h-72 lg:order-2 lg:h-full lg:w-[54%]">
          {slides.map((slide, idx) => {
            const isCurrent = idx === activeIndex;
            return (
              // eslint-disable-next-line @next/next/img-element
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

          {/* Mobile subtle bottom fade into content block */}
          <div
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 lg:hidden"
            style={{
              background: `linear-gradient(to top, ${bgColor}, transparent)`,
            }}
          />

          {/* Desktop Organic Curved S-Wave Divider */}
          <svg
            aria-hidden="true"
            viewBox="0 0 120 600"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-y-0 -left-px z-10 hidden h-full w-24 lg:block xl:w-32"
          >
            <path
              d="M0,0 L72,0 C118,140 24,250 76,400 C102,480 86,550 48,600 L0,600 Z"
              fill={waveColor}
              fillOpacity="0.55"
              className="transition-colors duration-700"
            />
            <path
              d="M0,0 L52,0 C98,140 8,250 58,400 C82,480 68,550 32,600 L0,600 Z"
              fill={bgColor}
              className="transition-colors duration-700"
            />
          </svg>
        </div>

        {/* Ultra-Minimal Editorial Content (essential headline + primary CTA only) */}
        <div className="relative z-10 flex w-full items-center lg:order-1 lg:h-full lg:w-[46%]">
          <div className="mx-auto flex w-full max-w-xl flex-col items-center px-5 pt-3 pb-10 text-center sm:px-8 sm:pt-5 sm:pb-12 lg:ml-auto lg:mr-0 lg:max-w-[540px] lg:items-start lg:py-8 lg:pl-14 lg:pr-6 lg:text-left xl:pl-20">
            <h1 className="font-heading text-2xl font-bold leading-[1.12] tracking-tight text-white sm:text-3xl lg:text-4xl xl:text-[42px]">
              {current.headline}
              {current.headlineAccent && (
                <span className="mt-1 block text-amber-200">
                  {current.headlineAccent}
                </span>
              )}
            </h1>

            <div className="mt-5 sm:mt-6">
              <Link
                href={current.ctaHref}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white px-7 font-heading text-sm font-bold text-brand-primary shadow-md transition hover:-translate-y-px hover:bg-amber-50 active:translate-y-0"
              >
                <span>{current.ctaLabel}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>

        {/* Desktop-only Arrows (mobile uses touch swipe + dots for a clean photo) */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous banner slide"
              className="absolute left-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition hover:bg-black/60 lg:inline-flex"
            >
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next banner slide"
              className="absolute right-4 top-1/2 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full border border-white/25 bg-black/35 text-white backdrop-blur-md transition hover:bg-black/60 lg:inline-flex"
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </>
        )}

        {/* Minimal Bottom Slide Dots */}
        {count > 1 && (
          <div className="absolute bottom-3 left-1/2 z-20 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/25 px-2.5 py-1 backdrop-blur-sm lg:bottom-5">
            {slides.map((slide, idx) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Show slide ${idx + 1}: ${slide.badgeText}`}
                aria-current={idx === activeIndex ? "true" : undefined}
                onClick={() => setActiveIndex(idx)}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  idx === activeIndex
                    ? "w-6 bg-white"
                    : "w-1.5 bg-white/45 hover:bg-white/75"
                }`}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
