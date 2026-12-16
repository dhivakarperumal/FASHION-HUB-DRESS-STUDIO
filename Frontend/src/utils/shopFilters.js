function parseOptions(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
    if (parsed && typeof parsed === "object") return [parsed];
    if (typeof parsed === "string") return [parsed];
  } catch {
    // Product size options may also be comma-separated text.
  }
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function normalizeSize(value) {
  return String(value || "").trim().toLowerCase();
}

export function getProductSizes(product) {
  const productSizes = [
    product.available_sizes,
    product.availableSizes,
    product.selectedSizes,
    product.sizes,
  ].flatMap(parseOptions);
  const variantSizes = parseOptions(product.variants).flatMap((variant) => {
    if (!variant || typeof variant !== "object") return [];
    return [
      ...parseOptions(variant.selectedSizes),
      ...parseOptions(variant.sizes),
      ...Object.keys(typeof variant.sizesStock === "object" && variant.sizesStock
        ? variant.sizesStock
        : {}),
    ];
  });

  const uniqueSizes = new Map();
  for (const size of [...productSizes, ...variantSizes]) {
    const label = String(size || "").trim();
    const key = normalizeSize(label);
    if (key && !uniqueSizes.has(key)) uniqueSizes.set(key, label);
  }
  return [...uniqueSizes.values()];
}

export function expandGenderFilters(values) {
  const selected = values.flatMap((value) =>
    String(value || "").split(",").map((gender) => gender.trim().toLowerCase()).filter(Boolean),
  );
  return selected.includes("kids")
    ? [...new Set([...selected, "girls", "boys"])]
    : selected;
}

export function matchesGenderFilter(productGender, genderFilter) {
  const gender = String(productGender || "").trim().toLowerCase();
  const filter = String(genderFilter || "").trim().toLowerCase();
  return filter === "kids"
    ? ["girls", "boys", "kids"].includes(gender)
    : gender === filter;
}

export function isProductOnOffer(product) {
  const mrp = Number(product.mrp) || 0;
  const offerPrice = Number(product.offerPrice ?? product.offer_price ?? mrp);
  return mrp > 0 && offerPrice >= 0 && mrp > offerPrice;
}
