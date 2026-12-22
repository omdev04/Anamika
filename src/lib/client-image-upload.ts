/**
 * Client-side image preparation helper for admin uploads.
 * Resizes oversized photos and normalizes browser-decodable raster formats
 * (e.g. AVIF/BMP/HEIC or >2MB camera photos) into clean WebP/JPEG files
 * within the server's upload byte limit.
 */

const DEFAULT_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
const DEFAULT_MAX_DIMENSION = 1800;

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Could not decode image in browser"));
    };
    img.src = url;
  });
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: string,
  quality: number
): Promise<Blob | null> {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), mimeType, quality);
  });
}

export async function prepareImageForUpload(
  file: File,
  options?: { maxBytes?: number; maxDimension?: number }
): Promise<File> {
  const maxBytes = options?.maxBytes ?? DEFAULT_MAX_BYTES;
  const maxDimension = options?.maxDimension ?? DEFAULT_MAX_DIMENSION;

  const lowerName = file.name.toLowerCase();
  const isStandardRaster =
    file.type === "image/png" ||
    file.type === "image/jpeg" ||
    file.type === "image/jpg" ||
    file.type === "image/webp" ||
    /\.(png|jpe?g|webp)$/i.test(lowerName);

  // Skip SVGs / ICOs and already-small standard raster files
  if (
    file.type === "image/svg+xml" ||
    file.type === "image/x-icon" ||
    file.type === "image/vnd.microsoft.icon" ||
    lowerName.endsWith(".svg") ||
    lowerName.endsWith(".ico")
  ) {
    return file;
  }

  if (isStandardRaster && file.size <= maxBytes) {
    return file;
  }

  try {
    const img = await loadImageFromFile(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    if (!srcW || !srcH) {
      return file;
    }

    const scale = Math.min(1, maxDimension / Math.max(srcW, srcH));
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return file;
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const qualities = [0.88, 0.78, 0.65, 0.5];
    const baseName = file.name.replace(/\.[^.]+$/, "") || "upload";

    for (const q of qualities) {
      const webpBlob = await canvasToBlob(canvas, "image/webp", q);
      if (webpBlob && webpBlob.size <= maxBytes) {
        return new File([webpBlob], `${baseName}.webp`, {
          type: "image/webp",
        });
      }
      const jpegBlob = await canvasToBlob(canvas, "image/jpeg", q);
      if (jpegBlob && jpegBlob.size <= maxBytes) {
        return new File([jpegBlob], `${baseName}.jpg`, {
          type: "image/jpeg",
        });
      }
    }

    // Fallback to lowest-quality JPEG if still larger than maxBytes
    const fallbackBlob = await canvasToBlob(canvas, "image/jpeg", 0.5);
    if (fallbackBlob) {
      return new File([fallbackBlob], `${baseName}.jpg`, {
        type: "image/jpeg",
      });
    }
    return file;
  } catch {
    return file;
  }
}
