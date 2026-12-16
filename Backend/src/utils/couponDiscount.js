function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function calculateCouponDiscount(coupon, items) {
  const eligibleSubtotal = roundMoney(
    items.reduce(
      (total, item) => total + (item.eligible ? Number(item.unitPrice) * Number(item.quantity) : 0),
      0,
    ),
  );
  const value = Number(coupon.discount_value);
  const requestedDiscount = String(coupon.discount_type).toLowerCase() === "percentage"
    ? eligibleSubtotal * value / 100
    : value;

  return {
    eligibleSubtotal,
    discountAmount: roundMoney(Math.min(eligibleSubtotal, requestedDiscount)),
  };
}
