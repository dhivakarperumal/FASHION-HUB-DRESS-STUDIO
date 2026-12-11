const amountFormatter = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const currencyFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const compactCurrencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "INR",
  notation: "compact",
  compactDisplay: "short",
  maximumFractionDigits: 1,
});

function toFiniteAmount(value) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : null;
}

export function formatAmount(value) {
  const amount = toFiniteAmount(value);
  return amount === null ? "—" : amountFormatter.format(amount);
}

export function formatCurrency(value) {
  const amount = toFiniteAmount(value);
  return amount === null ? "—" : currencyFormatter.format(amount);
}

export function formatCompactCurrency(value) {
  const amount = toFiniteAmount(value);
  return amount === null ? "—" : compactCurrencyFormatter.format(amount);
}

export function roundCurrencyAmount(value) {
  const amount = toFiniteAmount(value);
  if (amount === null) {
    throw new TypeError("Currency amount must be a finite number");
  }
  return Math.round((amount + Math.sign(amount) * Number.EPSILON) * 100) / 100;
}
