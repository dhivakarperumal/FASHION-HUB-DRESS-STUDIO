function numberOrNull(value) {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

export function getDiscountPercentage(product) {
  if (!product || typeof product !== "object") return 0;

  const mrp = numberOrNull(product.mrp);
  const sellingPrice = [product.offer_price, product.final_selling_price]
    .map(numberOrNull)
    .find((price) => price !== null && price > 0);

  if (mrp === null || mrp <= 0 || sellingPrice === undefined || sellingPrice >= mrp) {
    return 0;
  }

  return Math.round(((mrp - sellingPrice) / mrp) * 100);
}

export function calculatePriceForNetWeight(product, weight) {
  const netWeight = numberOrNull(weight);
  const goldRate = numberOrNull(product?.gold_rate_per_gram);
  if (!product || netWeight === null || netWeight <= 0 || goldRate === null || goldRate <= 0) {
    return { price: null, error: "Product pricing details are unavailable." };
  }

  const makingCharge = Math.max(0, numberOrNull(product.making_charge) ?? 0);
  const wastage = Math.max(0, numberOrNull(product.wastage) ?? 0);
  const metalValue = netWeight * goldRate;
  const makingAmount = String(product.making_charge_type).toLowerCase() === "percentage"
    ? metalValue * makingCharge / 100
    : makingCharge;
  const wastageWeight = String(product.wastage_type).toLowerCase() === "percentage"
    ? netWeight * wastage / 100
    : wastage;
  const subtotal = metalValue
    + makingAmount
    + wastageWeight * goldRate
    + Math.max(0, numberOrNull(product.stone_charges) ?? 0)
    + Math.max(0, numberOrNull(product.other_charges) ?? 0);
  const offerType = String(product.offer_type || "None").toLowerCase();
  const requestedDiscount = offerType === "percentage"
    ? subtotal * Math.min(100, Math.max(0, numberOrNull(product.offer) ?? 0)) / 100
    : offerType === "fixed amount"
      ? Math.max(0, numberOrNull(product.fixed_discount_amount) ?? 0)
      : 0;
  const price = Math.max(0, subtotal - Math.min(subtotal, requestedDiscount));

  return {
    price: Math.round((price + Number.EPSILON) * 100) / 100,
    error: "",
  };
}
