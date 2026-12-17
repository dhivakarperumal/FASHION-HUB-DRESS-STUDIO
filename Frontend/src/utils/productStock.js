export function getVariantAvailableStock(product, variant, size) {
  const sizesStock = variant?.sizesStock;
  const normalizedSize = String(size ?? "").trim().toLocaleLowerCase();
  const matchingSize = sizesStock && typeof sizesStock === "object" && !Array.isArray(sizesStock)
    ? Object.entries(sizesStock).find(([key]) => key.trim().toLocaleLowerCase() === normalizedSize)?.[1]
    : undefined;
  const stock = matchingSize ?? variant?.total_stock ?? variant?.stock ??
    product?.total_stock ?? product?.stock ?? 0;
  const available = Number(stock);
  if (!Number.isSafeInteger(available) || available <= 0) return 0;

  const totalStockValue = product?.total_stock ?? product?.stock;
  if (totalStockValue == null || totalStockValue === "") return available;
  const totalStock = Number(totalStockValue);
  return Number.isSafeInteger(totalStock) && totalStock >= 0
    ? Math.min(available, totalStock)
    : available;
}
