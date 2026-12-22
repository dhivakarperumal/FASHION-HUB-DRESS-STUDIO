const backendUrl = (
  import.meta.env.VITE_BACKEND_URL ||
  import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
  (import.meta.env.PROD && typeof window !== "undefined" ? window.location.origin : "http://localhost:5000")
).replace(/\/$/, "");

function upgradeSameOriginHttpUrl(url) {
  if (typeof window === "undefined" || window.location.protocol !== "https:") return url;
  const hostMatch = /^http:\/\/([^/?#]+)/i.exec(url);
  if (hostMatch?.[1].toLowerCase() !== window.location.host.toLowerCase()) return url;
  return url.replace(/^http:/i, "https:");
}

export function resolveBackendImageUrl(image, fallback = "/Images/logo1.png") {
  if (!image || typeof image !== "string") return fallback;
  const trimmed = image.trim();
  if (!trimmed) return fallback;
  if (/^(https?:|data:|blob:)/i.test(trimmed)) return upgradeSameOriginHttpUrl(trimmed);
  if (/^\/images\//i.test(trimmed)) return trimmed;
  return `${upgradeSameOriginHttpUrl(backendUrl)}${trimmed.startsWith("/") ? trimmed : `/${trimmed}`}`;
}

function parseImageList(value) {
  if (!value) return [];
  if (Array.isArray(value)) return value.filter(Boolean);
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter(Boolean) : [value];
  } catch {
    return [value];
  }
}

export function getProductImageUrl(product, fallback = "/Images/logo1.png") {
  if (!product || typeof product !== "object") return fallback;
  const directImages = parseImageList(product.images);
  if (directImages.length > 0) {
    return resolveBackendImageUrl(directImages[0], fallback);
  }

  let variants = product.variants;
  if (typeof variants === "string") {
    try {
      variants = JSON.parse(variants);
    } catch {
      variants = [];
    }
  }
  if (Array.isArray(variants)) {
    for (const variant of variants) {
      const variantImages = parseImageList(variant?.images);
      if (variantImages.length > 0) {
        return resolveBackendImageUrl(variantImages[0], fallback);
      }
    }
  }

  return resolveBackendImageUrl(product.image, fallback);
}
