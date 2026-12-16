function parseSubcategoryList(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string" || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    if (Array.isArray(parsed)) return parsed;
  } catch {
    // Older category records may store comma-separated subcategory names.
  }
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

export function getCategorySubcategories(category) {
  const source = [category?.subcategories, category?.subcategory].find((value) =>
    Array.isArray(value) ? value.length > 0 : typeof value === "string" && value.trim(),
  ) || [];
  const unique = new Map();

  for (const item of parseSubcategoryList(source)) {
    const value = typeof item === "string"
      ? item.trim()
      : String(item?.id ?? item?.value ?? item?.name ?? item?.label ?? "").trim();
    const label = typeof item === "string"
      ? item.trim()
      : String(item?.name ?? item?.label ?? item?.value ?? item?.id ?? "").trim();
    const key = value.toLowerCase();
    if (key && label && !unique.has(key)) unique.set(key, { value, label });
  }
  return [...unique.values()];
}

export function normalizeCategoryName(value) {
  return String(value || "").trim().toLowerCase();
}

export function categoriesWithProducts(categories, products) {
  const productCategoryNames = new Set(
    products.map((product) => normalizeCategoryName(product.category)).filter(Boolean),
  );
  return categories.filter((category) =>
    productCategoryNames.has(normalizeCategoryName(category.name || category.cname)),
  );
}
