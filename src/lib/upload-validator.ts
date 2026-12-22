export type UploadKind = "logo" | "favicon" | "product" | "banner";

export interface ValidateUploadInput {
  buffer: Buffer;
  mimeType: string;
  fileName: string;
  kind: UploadKind;
}

export type ValidateUploadResult =
  | { ok: true; buffer: Buffer; contentType: string; ext: string }
  | { ok: false; error: string };

type DetectedFormat = "png" | "webp" | "jpeg" | "svg" | "ico";

const MAX_BYTES_BY_KIND: Record<UploadKind, number> = {
  logo: 2 * 1024 * 1024,
  favicon: 2 * 1024 * 1024,
  product: 5 * 1024 * 1024,
  banner: 5 * 1024 * 1024,
};

const ALLOWED_FORMATS_BY_KIND: Record<UploadKind, ReadonlySet<DetectedFormat>> = {
  logo: new Set<DetectedFormat>(["png", "webp", "svg"]),
  favicon: new Set<DetectedFormat>(["png", "webp", "svg", "ico"]),
  product: new Set<DetectedFormat>(["png", "webp", "jpeg"]),
  banner: new Set<DetectedFormat>(["png", "webp", "jpeg"]),
};

const FORMAT_METADATA: Record<
  DetectedFormat,
  { contentType: string; ext: string; allowedMimes: ReadonlySet<string>; allowedExts: ReadonlySet<string> }
> = {
  png: {
    contentType: "image/png",
    ext: "png",
    allowedMimes: new Set(["image/png"]),
    allowedExts: new Set(["png"]),
  },
  webp: {
    contentType: "image/webp",
    ext: "webp",
    allowedMimes: new Set(["image/webp"]),
    allowedExts: new Set(["webp"]),
  },
  jpeg: {
    contentType: "image/jpeg",
    ext: "jpg",
    allowedMimes: new Set(["image/jpeg", "image/jpg", "image/pjpeg"]),
    allowedExts: new Set(["jpg", "jpeg"]),
  },
  svg: {
    contentType: "image/svg+xml",
    ext: "svg",
    allowedMimes: new Set(["image/svg+xml"]),
    allowedExts: new Set(["svg"]),
  },
  ico: {
    contentType: "image/x-icon",
    ext: "ico",
    allowedMimes: new Set(["image/x-icon", "image/vnd.microsoft.icon"]),
    allowedExts: new Set(["ico"]),
  },
};

const DANGEROUS_SVG_TAGS = new Set([
  "script",
  "foreignobject",
  "iframe",
  "object",
  "embed",
  "applet",
  "meta",
  "link",
  "base",
  "form",
  "input",
  "textarea",
  "button",
  "select",
  "option",
  "html",
  "body",
  "head",
  "audio",
  "video",
  "canvas",
  "handler",
  "listener",
]);

const URL_ATTRIBUTES = new Set(["href", "xlink:href", "src", "action", "formaction", "data", "poster"]);

function isPngMagic(buf: Buffer): boolean {
  if (buf.length < 8) return false;
  return (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  );
}

function isWebpMagic(buf: Buffer): boolean {
  if (buf.length < 12) return false;
  return buf.subarray(0, 4).toString("ascii") === "RIFF" && buf.subarray(8, 12).toString("ascii") === "WEBP";
}

function isJpegMagic(buf: Buffer): boolean {
  if (buf.length < 3) return false;
  return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
}

function isIcoMagic(buf: Buffer): boolean {
  if (buf.length < 6) return false;
  const imageCount = buf.readUInt16LE(4);
  return buf[0] === 0x00 && buf[1] === 0x00 && buf[2] === 0x01 && buf[3] === 0x00 && imageCount >= 1;
}

function looksLikeSvgText(buf: Buffer): string | null {
  if (buf.includes(0x00)) {
    return null;
  }

  let text = buf.toString("utf8");
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  const stripped = text
    .replace(/^\s*(?:<\?xml[\s\S]*?\?>\s*)?(?:<!DOCTYPE\b[^>]*>\s*)?/i, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trimStart();

  if (!/^<svg(?:\s|>|\/)/i.test(stripped)) {
    return null;
  }

  return text;
}

function detectFormatFromMagicBytes(buf: Buffer): DetectedFormat | null {
  if (isPngMagic(buf)) return "png";
  if (isWebpMagic(buf)) return "webp";
  if (isJpegMagic(buf)) return "jpeg";
  if (isIcoMagic(buf)) return "ico";
  if (looksLikeSvgText(buf) !== null) return "svg";
  return null;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&#x([0-9a-fA-F]+);?/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&#([0-9]+);?/g, (_, dec) => {
      const code = Number.parseInt(dec, 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/&colon;/gi, ":")
    .replace(/&tab;/gi, "\t")
    .replace(/&newline;/gi, "\n")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;/gi, "'")
    .replace(/&amp;/gi, "&");
}

function isSafeDataImageUri(compactLowerValue: string): boolean {
  return /^data:image\/(?:png|jpeg|jpg|webp|gif|x-icon)(?:;|,)/i.test(compactLowerValue);
}

function isDangerousDecodedScheme(decodedValue: string): boolean {
  const compact = decodedValue
    .replace(/[\u0000-\u0020\u007f]+/g, "")
    .toLowerCase();

  if (
    compact.startsWith("javascript:") ||
    compact.startsWith("vbscript:")
  ) {
    return true;
  }

  if (compact.startsWith("data:")) {
    // Allow only safe raster image data URIs; block data:text/html, data:image/svg+xml, etc.
    return !isSafeDataImageUri(compact);
  }

  return false;
}

function isDangerousScheme(rawValue: string): boolean {
  return isDangerousDecodedScheme(decodeXmlEntities(rawValue));
}

function decodeCssEscapes(value: string): string {
  return value
    .replace(/\\([0-9a-fA-F]{1,6})\s?/g, (_, hex) => {
      const code = Number.parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff
        ? String.fromCodePoint(code)
        : "";
    })
    .replace(/\\(.)/g, "$1");
}

function hasDangerousCss(rawValue: string): boolean {
  const decoded = decodeCssEscapes(decodeXmlEntities(rawValue))
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .toLowerCase();
  const compact = decoded.replace(/[\u0000-\u0020\u007f]+/g, "");

  if (
    compact.includes("javascript:") ||
    compact.includes("vbscript:") ||
    compact.includes("expression(") ||
    compact.includes("-moz-binding") ||
    compact.includes("behavior:") ||
    compact.includes("@import")
  ) {
    return true;
  }

  // Block any non-raster data: URI (including data:image/svg+xml and data:text/html)
  if (/data:(?!image\/(?:png|jpeg|jpg|webp|gif|x-icon)(?:;|,))/i.test(compact)) {
    return true;
  }

  // Validate url(...) calls: allow only internal fragment refs (#id) or safe raster data URIs
  let searchIdx = 0;
  while (true) {
    const urlIdx = decoded.indexOf("url(", searchIdx);
    if (urlIdx === -1) break;
    const closeIdx = decoded.indexOf(")", urlIdx + 4);
    if (closeIdx === -1) {
      return true;
    }
    const rawTarget = decoded
      .slice(urlIdx + 4, closeIdx)
      .trim()
      .replace(/^["']|["']$/g, "")
      .replace(/[\u0000-\u0020\u007f]+/g, "");

    if (!rawTarget.startsWith("#") && !isSafeDataImageUri(rawTarget)) {
      return true;
    }
    searchIdx = closeIdx + 1;
  }

  return false;
}

interface ParsedAttr {
  name: string;
  rawToken: string;
  value: string;
  quoted: boolean;
}

function parseAttributes(attrText: string): ParsedAttr[] {
  const attrs: ParsedAttr[] = [];
  let i = 0;
  const len = attrText.length;

  while (i < len) {
    while (i < len && /[\s/]/.test(attrText[i])) {
      i++;
    }
    if (i >= len) break;

    const nameStart = i;
    while (i < len && !/[\s=/>]/.test(attrText[i])) {
      i++;
    }
    const name = attrText.slice(nameStart, i);
    if (!name) {
      i++;
      continue;
    }

    while (i < len && /\s/.test(attrText[i])) {
      i++;
    }

    if (i >= len || attrText[i] !== "=") {
      attrs.push({ name, rawToken: name, value: "", quoted: false });
      continue;
    }

    i++; // skip '='
    while (i < len && /\s/.test(attrText[i])) {
      i++;
    }

    let value = "";
    let tokenEnd = i;
    let quoted = false;
    if (i < len && (attrText[i] === '"' || attrText[i] === "'")) {
      quoted = true;
      const quote = attrText[i];
      i++;
      const valStart = i;
      while (i < len && attrText[i] !== quote) {
        i++;
      }
      value = attrText.slice(valStart, i);
      if (i < len && attrText[i] === quote) {
        i++;
      }
      tokenEnd = i;
    } else {
      const valStart = i;
      while (i < len && !/[\s>]/.test(attrText[i])) {
        i++;
      }
      value = attrText.slice(valStart, i);
      tokenEnd = i;
    }

    attrs.push({
      name,
      rawToken: attrText.slice(nameStart, tokenEnd).trim(),
      value,
      quoted,
    });
  }

  return attrs;
}

function sanitizeSvgTagAttributes(tagName: string, attrText: string, selfClosing: boolean): string | null {
  const lowerTagName = tagName.toLowerCase();
  const attrs = parseAttributes(attrText);
  const kept: string[] = [];

  if (
    lowerTagName === "animate" ||
    lowerTagName === "animatetransform" ||
    lowerTagName === "animatemotion" ||
    lowerTagName === "set"
  ) {
    const targetAttr = attrs.find((a) => a.name.toLowerCase() === "attributename")?.value ?? "";
    const normalizedTarget = decodeXmlEntities(targetAttr).trim().toLowerCase();
    if (
      normalizedTarget === "href" ||
      normalizedTarget === "xlink:href" ||
      normalizedTarget.startsWith("on")
    ) {
      return null;
    }
  }

  for (const attr of attrs) {
    const lowerName = attr.name.toLowerCase();

    if (!/^[a-zA-Z_:][a-zA-Z0-9:._-]*$/.test(attr.name)) {
      continue;
    }

    if (!attr.quoted && (attr.value.includes("`") || attr.value.includes("<"))) {
      continue;
    }

    if (lowerName.startsWith("on")) {
      continue;
    }

    if (URL_ATTRIBUTES.has(lowerName) && isDangerousScheme(attr.value)) {
      continue;
    }

    if (
      lowerTagName === "use" &&
      (lowerName === "href" || lowerName === "xlink:href")
    ) {
      const normalizedUseHref = decodeXmlEntities(attr.value)
        .replace(/[\u0000-\u0020\u007f]+/g, "");
      if (!normalizedUseHref.startsWith("#")) {
        continue;
      }
    }

    if (lowerName === "style" && hasDangerousCss(attr.value)) {
      continue;
    }

    if (
      (lowerName === "values" || lowerName === "to" || lowerName === "from") &&
      decodeXmlEntities(attr.value)
        .split(";")
        .some((segment) => isDangerousDecodedScheme(segment))
    ) {
      continue;
    }

    kept.push(attr.rawToken);
  }

  const attrPart = kept.length > 0 ? ` ${kept.join(" ")}` : "";
  return `<${tagName}${attrPart}${selfClosing ? " /" : ""}>`;
}

function sanitizeSvg(rawText: string): { ok: true; sanitized: Buffer } | { ok: false; error: string } {
  let text = rawText;
  if (text.charCodeAt(0) === 0xfeff) {
    text = text.slice(1);
  }

  // Reject DTD entity declarations (XXE / billion laughs) or internal DTD subsets
  if (/<!ENTITY\b/i.test(text) || /<!DOCTYPE\b[^>]*\[/i.test(text)) {
    return { ok: false, error: "SVG DTD entity declarations are not permitted" };
  }

  // Strip XML prolog, safe DOCTYPE, and comments
  text = text
    .replace(/<\?xml[\s\S]*?\?>/gi, "")
    .replace(/<!DOCTYPE\b[^>]*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .trim();

  // Strip unsafe <style> blocks containing dangerous CSS constructs
  text = text.replace(/<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi, (full, cssContent: string) => {
    return hasDangerousCss(cssContent) ? "" : full;
  });

  // Scan tags quote-aware so '>' inside attribute values cannot break parsing
  const output: string[] = [];
  let idx = 0;
  const len = text.length;
  let skipDepth = 0;
  let skipTagName = "";
  let svgDepth = 0;
  let sawRootSvg = false;
  let closedRootSvg = false;

  while (idx < len) {
    const lt = text.indexOf("<", idx);
    if (lt === -1) {
      if (skipDepth === 0) {
        const trailing = text.slice(idx);
        if (closedRootSvg && trailing.trim().length > 0) {
          return { ok: false, error: "Unexpected trailing content after </svg>" };
        }
        output.push(trailing);
      }
      break;
    }

    if (skipDepth === 0 && lt > idx) {
      const textChunk = text.slice(idx, lt);
      if ((!sawRootSvg || closedRootSvg) && textChunk.trim().length > 0) {
        return { ok: false, error: "Unexpected text outside <svg> root element" };
      }
      output.push(textChunk);
    }

    let i = lt + 1;
    let inQuote: string | null = null;
    while (i < len) {
      const ch = text[i];
      if (inQuote) {
        if (ch === inQuote) {
          inQuote = null;
        }
      } else if (ch === '"' || ch === "'") {
        inQuote = ch;
      } else if (ch === ">") {
        break;
      }
      i++;
    }

    if (i >= len) {
      return { ok: false, error: "Malformed SVG markup" };
    }

    const rawTag = text.slice(lt, i + 1);
    idx = i + 1;

    const tagMatch = /^<\s*(\/?)\s*([a-zA-Z0-9:_-]+)([\s\S]*?)(\/?)\s*>$/.exec(rawTag);
    if (!tagMatch) {
      continue;
    }

    const isClosing = tagMatch[1] === "/";
    const tagName = tagMatch[2];
    const lowerTagName = tagName.toLowerCase();
    const attrPart = tagMatch[3];
    const isSelfClosing = tagMatch[4] === "/";

    if (skipDepth > 0) {
      if (lowerTagName === skipTagName) {
        if (isClosing) {
          skipDepth--;
          if (skipDepth === 0) {
            skipTagName = "";
          }
        } else if (!isSelfClosing) {
          skipDepth++;
        }
      }
      continue;
    }

    if (DANGEROUS_SVG_TAGS.has(lowerTagName)) {
      if (!isClosing && !isSelfClosing) {
        skipDepth = 1;
        skipTagName = lowerTagName;
      }
      continue;
    }

    if (closedRootSvg) {
      return { ok: false, error: "Multiple root elements are not permitted in SVG" };
    }

    if (!sawRootSvg) {
      if (lowerTagName !== "svg" || isClosing) {
        return { ok: false, error: "SVG must start with an <svg> root element" };
      }
      sawRootSvg = true;
      if (isSelfClosing) {
        closedRootSvg = true;
      } else {
        svgDepth = 1;
      }
    } else if (lowerTagName === "svg") {
      if (isClosing) {
        svgDepth--;
        if (svgDepth === 0) {
          closedRootSvg = true;
        }
      } else if (!isSelfClosing) {
        svgDepth++;
      }
    }

    if (isClosing) {
      output.push(`</${tagName}>`);
      continue;
    }

    const sanitizedTag = sanitizeSvgTagAttributes(tagName, attrPart, isSelfClosing);
    if (sanitizedTag === null) {
      if (!isSelfClosing) {
        skipDepth = 1;
        skipTagName = lowerTagName;
      }
      continue;
    }

    output.push(sanitizedTag);
  }

  const cleaned = output.join("").trim();
  if (!sawRootSvg || !closedRootSvg || svgDepth !== 0) {
    return { ok: false, error: "Invalid SVG structure after sanitization" };
  }

  return { ok: true, sanitized: Buffer.from(cleaned, "utf8") };
}

function extractExtension(fileName: string): string | null {
  const base = fileName.split(/[\\/]/).pop() ?? "";
  const dotIdx = base.lastIndexOf(".");
  if (dotIdx <= 0 || dotIdx === base.length - 1) {
    return null;
  }
  return base.slice(dotIdx + 1).toLowerCase();
}

function normalizeMimeType(mimeType: string): string {
  return mimeType.split(";")[0].trim().toLowerCase();
}

/**
 * Validates uploaded image buffers using magic-byte inspection, MIME/extension checks,
 * per-kind size limits, and SVG sanitization.
 */
export function validateAndSanitizeUpload(input: ValidateUploadInput): ValidateUploadResult {
  const { buffer, mimeType, fileName, kind } = input;

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    return { ok: false, error: "Uploaded file is empty" };
  }

  const maxBytes = MAX_BYTES_BY_KIND[kind];
  if (buffer.length > maxBytes) {
    const limitMb = Math.round(maxBytes / (1024 * 1024));
    return { ok: false, error: `File exceeds maximum allowed size of ${limitMb}MB for ${kind}` };
  }

  const detected = detectFormatFromMagicBytes(buffer);
  if (!detected) {
    return { ok: false, error: "Unsupported or invalid image file signature" };
  }

  const allowedFormats = ALLOWED_FORMATS_BY_KIND[kind];
  if (!allowedFormats.has(detected)) {
    return {
      ok: false,
      error: `Format '${detected}' is not permitted for '${kind}' uploads`,
    };
  }

  const meta = FORMAT_METADATA[detected];
  const isSafeRaster =
    detected === "png" || detected === "webp" || detected === "jpeg";
  const SAFE_RASTER_EXTS = new Set(["png", "jpg", "jpeg", "webp"]);
  const SAFE_RASTER_MIMES = new Set([
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/pjpeg",
    "image/webp",
    "image/avif",
  ]);

  const ext = extractExtension(fileName);
  if (ext !== null) {
    const extAllowed = isSafeRaster
      ? SAFE_RASTER_EXTS.has(ext)
      : meta.allowedExts.has(ext);
    if (!extAllowed) {
      return {
        ok: false,
        error: `File extension '.${ext}' does not match detected '${detected}' content`,
      };
    }
  }

  const normalizedMime = normalizeMimeType(mimeType);
  if (normalizedMime.length > 0) {
    const mimeAllowed = isSafeRaster
      ? SAFE_RASTER_MIMES.has(normalizedMime)
      : meta.allowedMimes.has(normalizedMime);
    if (!mimeAllowed) {
      return {
        ok: false,
        error: `MIME type '${normalizedMime}' does not match detected '${detected}' content`,
      };
    }
  }

  if (detected === "svg") {
    const svgResult = sanitizeSvg(buffer.toString("utf8"));
    if (!svgResult.ok) {
      return svgResult;
    }
    return {
      ok: true,
      buffer: svgResult.sanitized,
      contentType: meta.contentType,
      ext: meta.ext,
    };
  }

  return {
    ok: true,
    buffer,
    contentType: meta.contentType,
    ext: meta.ext,
  };
}
