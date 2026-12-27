"use client";

import { useEffect, useState } from "react";

interface CardImageSlide {
  url: string;
  alt: string;
}

interface ProductCardImageSliderProps {
  images: CardImageSlide[];
  productName: string;
  fallbackUrl?: string;
}

/**
 * Displays the primary product image and automatically cycles through all
 * uploaded product photos smoothly when the user hovers over the card.
 */
export function ProductCardImageSlider({
  images,
  productName,
  fallbackUrl = "/images/categories/doctor-aprons.png",
}: ProductCardImageSliderProps) {
  const [hovered, setHovered] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});

  const resolveSrc = (url: string) => (failedUrls[url] ? fallbackUrl : url);
  const markFailed = (url: string) => {
    if (url === fallbackUrl) return;
    setFailedUrls((prev) => (prev[url] ? prev : { ...prev, [url]: true }));
  };

  const count = images.length;

  useEffect(() => {
    if (!hovered || count <= 1) return;

    // Immediately advance to the 2nd photo on hover for crisp feedback, then cycle
    const firstTick = window.setTimeout(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 500);

    const interval = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % count);
    }, 1400);

    return () => {
      window.clearTimeout(firstTick);
      window.clearInterval(interval);
    };
  }, [hovered, count]);

  const handleMouseLeave = () => {
    setHovered(false);
    setActiveIndex(0);
  };

  if (count === 0) {
    return null;
  }

  if (count === 1) {
    return (
      // eslint-disable-next-line @next/next/img-element
      <img
        src={resolveSrc(images[0].url)}
        alt={images[0].alt || productName}
        loading="lazy"
        onError={() => markFailed(images[0].url)}
        className="h-full w-full object-cover object-top transition duration-300 group-hover:scale-[1.03]"
      />
    );
  }

  return (
    <div
      className="relative h-full w-full"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={handleMouseLeave}
    >
      {images.map((img, idx) => {
        const isActive = idx === activeIndex;
        return (
          // eslint-disable-next-line @next/next/img-element
          <img
            key={`${img.url}-${idx}`}
            src={resolveSrc(img.url)}
            alt={img.alt || productName}
            aria-hidden={!isActive}
            loading={idx === 0 ? "lazy" : "eager"}
            onError={() => markFailed(img.url)}
            className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-500 ease-out ${
              isActive ? "opacity-100" : "pointer-events-none opacity-0"
            }`}
          />
        );
      })}

      {/* Minimal bottom progress dots for multi-image products */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1"
      >
        {images.map((_, idx) => (
          <span
            key={idx}
            className={`h-1 rounded-full transition-all duration-300 ${
              idx === activeIndex
                ? "w-4 bg-white shadow-xs"
                : "w-1 bg-white/60"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
