"use client";

import { useRef, useState, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export interface GalleryImageItem {
  id: string;
  url: string;
  alt: string;
}

interface ProductImageGalleryProps {
  images: GalleryImageItem[];
  productName: string;
}

export function ProductImageGallery({ images, productName }: ProductImageGalleryProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const touchStartX = useRef<number | null>(null);

  const safeImages = images.length > 0 ? images : [];
  const current = safeImages[activeIndex] ?? safeImages[0];
  const count = safeImages.length;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + count) % count);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % count);

  const handleTouchStart = (e: TouchEvent<HTMLDivElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: TouchEvent<HTMLDivElement>) => {
    if (touchStartX.current === null || count <= 1) return;
    const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
    const delta = endX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) {
      if (delta < 0) goNext();
      else goPrev();
    }
  };

  if (!current) return null;

  return (
    <div className="flex flex-col gap-3 sm:flex-row-reverse sm:gap-3.5">
      {/* Main Image Stage */}
      <div
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
        className="relative flex-1 overflow-hidden rounded-2xl border border-brand-border/80 bg-brand-mint/30 sm:rounded-3xl"
      >
        <div className="aspect-[4/5] max-h-[540px] w-full">
          {/* eslint-disable-next-line @next/next/img-element */}
          <img
            src={current.url}
            alt={current.alt || productName}
            className="h-full w-full object-cover object-top transition duration-300"
          />
        </div>

        {count > 1 && (
          <>
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="absolute left-2.5 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-brand-border bg-white/90 text-brand-primary shadow-sm backdrop-blur-sm transition hover:bg-white sm:inline-flex"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="absolute right-2.5 top-1/2 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-brand-border bg-white/90 text-brand-primary shadow-sm backdrop-blur-sm transition hover:bg-white sm:inline-flex"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/30 px-2.5 py-1 backdrop-blur-sm sm:hidden">
              {safeImages.map((img, idx) => (
                <button
                  key={img.id}
                  type="button"
                  aria-label={`View image ${idx + 1}`}
                  onClick={() => setActiveIndex(idx)}
                  className={`h-1.5 rounded-full transition-all ${
                    idx === activeIndex ? "w-5 bg-white" : "w-1.5 bg-white/50"
                  }`}
                />
              ))}
            </div>
          </>
        )}
      </div>

      {/* Interactive Thumbnails (horizontal strip on mobile, vertical rail on sm+) */}
      {count > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1 sm:w-20 sm:shrink-0 sm:flex-col sm:overflow-visible sm:pb-0">
          {safeImages.map((img, idx) => {
            const active = idx === activeIndex;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Select image ${idx + 1}`}
                aria-current={active ? "true" : undefined}
                className={`h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition sm:h-20 sm:w-20 ${
                  active
                    ? "border-brand-primary ring-2 ring-brand-primary/20"
                    : "border-brand-border/80 opacity-75 hover:opacity-100"
                }`}
              >
                {/* eslint-disable-next-line @next/next/img-element */}
                <img
                  src={img.url}
                  alt={img.alt || productName}
                  className="h-full w-full object-cover object-top"
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
