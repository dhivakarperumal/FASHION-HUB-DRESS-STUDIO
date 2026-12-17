export class InventoryError extends Error {
  constructor(message) {
    super(message);
    this.name = "InventoryError";
  }
}

function parseProductData(value) {
  if (typeof value === "string") {
    try {
      return JSON.parse(value);
    } catch (error) {
      throw new Error("The product inventory data is invalid.", { cause: error });
    }
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("The product inventory data is invalid.");
  }
  return value;
}

function readStock(value) {
  const stock = Number(value);
  if (!Number.isSafeInteger(stock) || stock < 0) {
    throw new Error("The product inventory contains an invalid stock quantity.");
  }
  return stock;
}

function normalizeVariant(value) {
  return String(value ?? "").trim().toLocaleLowerCase();
}

function findMatchingKey(record, requestedKey) {
  const normalizedKey = normalizeVariant(requestedKey);
  return Object.keys(record).find((key) => normalizeVariant(key) === normalizedKey);
}

function findVariantQuantityKey(quantities, size, variant, requestedColor) {
  const colors = [variant.color, variant.colorName, requestedColor];
  for (const color of colors) {
    if (!color) continue;
    const key = findMatchingKey(quantities, `${size}-${color}`);
    if (key) return key;
  }
  return null;
}

function getProductQuantities(productData) {
  const quantities = {};
  if (productData.quantities && typeof productData.quantities === "object" &&
      !Array.isArray(productData.quantities)) {
    for (const [key, value] of Object.entries(productData.quantities)) {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const [nestedSize, nestedQuantity] of Object.entries(value)) {
          quantities[`${nestedSize}-${key}`] = nestedQuantity;
        }
      } else {
        quantities[key] = value;
      }
    }
  }
  return quantities;
}

export function getVariantAvailableStock(product, colorValue, sizeValue) {
  const stock = readStock(product.stock);
  if (stock === 0) return 0;

  const productData = parseProductData(product.product_data);
  const variants = Array.isArray(productData.variants) ? productData.variants : [];
  const quantities = getProductQuantities(productData);
  const color = String(colorValue ?? "").trim();
  const size = String(sizeValue ?? "").trim();

  if (variants.length) {
    const variant = variants.find((candidate) =>
      normalizeVariant(candidate.colorName ?? candidate.color) === normalizeVariant(color));
    if (!variant) return 0;

    const sizesStock = variant.sizesStock && typeof variant.sizesStock === "object" &&
      !Array.isArray(variant.sizesStock)
      ? variant.sizesStock
      : {};
    const stockColor = String(variant.colorName ?? variant.color ?? color).trim();
    const sizeKey = findMatchingKey(sizesStock, size) || size;
    const stockKey = `${sizeKey}-${stockColor}`;
    const quantityKey = findMatchingKey(quantities, stockKey);
    const available = sizesStock[sizeKey] ?? (quantityKey ? quantities[quantityKey] : undefined);
    return available == null || available === ""
      ? 0
      : Math.min(stock, readStock(available));
  }

  const legacyStockKey = findMatchingKey(quantities, `${size}-${color}`);
  if (legacyStockKey) return Math.min(stock, readStock(quantities[legacyStockKey]));

  const hasVariantInventory = Object.keys(quantities).length > 0 ||
    (Array.isArray(productData.selectedSizes) && productData.selectedSizes.length > 0) ||
    (Array.isArray(productData.selectedColors) && productData.selectedColors.length > 0);
  return hasVariantInventory ? 0 : stock;
}

export function decrementVariantStock(product, item) {
  const quantity = Number(item.quantity);
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error("The checkout contains an invalid product quantity.");
  }

  const stock = readStock(product.stock);
  if (stock < quantity) {
    throw new InventoryError(`${item.product_name || "A product"} no longer has enough stock.`);
  }

  const productData = parseProductData(product.product_data);
  const variants = Array.isArray(productData.variants) ? productData.variants : [];
  const color = String(item.color ?? item.variant_color ?? "").trim();
  const size = String(item.size ?? item.variant_size ?? "").trim();
  const quantities = getProductQuantities(productData);

  if (variants.length) {
    const variant = variants.find((candidate) =>
      [candidate.color, candidate.colorName].some((candidateColor) =>
        normalizeVariant(candidateColor) === normalizeVariant(color)));
    if (!variant) {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available in the selected color.`);
    }

    const sizesStock = variant.sizesStock && typeof variant.sizesStock === "object" &&
      !Array.isArray(variant.sizesStock)
      ? { ...variant.sizesStock }
      : {};
    const stockColor = String(variant.color ?? variant.colorName ?? color).trim();
    const sizeKey = findMatchingKey(sizesStock, size) || size;
    const stockKey = `${sizeKey}-${stockColor}`;
    const quantityKey = findVariantQuantityKey(quantities, sizeKey, variant, color)
      || findMatchingKey(quantities, stockKey);
    const rawAvailable = sizesStock[sizeKey] ?? (quantityKey ? quantities[quantityKey] : undefined);
    if (rawAvailable == null || rawAvailable === "") {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available in the selected size.`);
    }
    const available = readStock(rawAvailable);
    if (available < quantity) {
      throw new InventoryError(`${item.product_name || "A product"} no longer has enough stock in the selected variant.`);
    }

    const remaining = available - quantity;
    sizesStock[sizeKey] = remaining;
    variant.sizesStock = sizesStock;
    quantities[quantityKey || stockKey] = remaining;
    for (const key of ["stock", "total_stock"]) {
      if (variant[key] != null) {
        variant[key] = Math.max(0, readStock(variant[key]) - quantity);
      }
    }
    productData.variants = variants;
  } else {
    const legacyStockKey = findMatchingKey(quantities, `${size}-${color}`);
    const hasVariantInventory = Object.keys(quantities).length > 0 ||
      (Array.isArray(productData.selectedSizes) && productData.selectedSizes.length > 0) ||
      (Array.isArray(productData.selectedColors) && productData.selectedColors.length > 0);
    if (legacyStockKey) {
      const available = readStock(quantities[legacyStockKey]);
      if (available < quantity) {
        throw new InventoryError(`${item.product_name || "A product"} no longer has enough stock in the selected variant.`);
      }
      quantities[legacyStockKey] = available - quantity;
    } else if (hasVariantInventory) {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available in the selected variant.`);
    }
  }

  const remainingStock = stock - quantity;
  productData.stock = String(remainingStock);
  productData.total_stock = String(remainingStock);
  if (Object.keys(quantities).length) productData.quantities = quantities;
  return {
    stock: remainingStock,
    product_data: JSON.stringify(productData),
  };
}

export function incrementVariantStock(product, item) {
  const quantity = Number(item.quantity);
  if (!Number.isSafeInteger(quantity) || quantity < 1) {
    throw new Error("The billing record contains an invalid product quantity.");
  }

  const stock = readStock(product.stock);
  const updatedStock = stock + quantity;
  if (!Number.isSafeInteger(updatedStock)) {
    throw new Error("The resulting product stock quantity is too large.");
  }

  const productData = parseProductData(product.product_data);
  const variants = Array.isArray(productData.variants) ? productData.variants : [];
  const color = String(item.color ?? item.variant_color ?? "").trim();
  const size = String(item.size ?? item.variant_size ?? "").trim();
  const quantities = {};
  if (productData.quantities && typeof productData.quantities === "object" &&
      !Array.isArray(productData.quantities)) {
    for (const [key, value] of Object.entries(productData.quantities)) {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const [nestedSize, nestedQuantity] of Object.entries(value)) {
          quantities[`${nestedSize}-${key}`] = nestedQuantity;
        }
      } else {
        quantities[key] = value;
      }
    }
  }

  if (variants.length) {
    const variant = variants.find((candidate) =>
      [candidate.color, candidate.colorName].some((candidateColor) =>
        normalizeVariant(candidateColor) === normalizeVariant(color)));
    if (!variant) {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available in the selected color.`);
    }

    const sizesStock = variant.sizesStock && typeof variant.sizesStock === "object" &&
      !Array.isArray(variant.sizesStock)
      ? { ...variant.sizesStock }
      : {};
    const stockColor = String(variant.color ?? variant.colorName ?? color).trim();
    const sizeKey = findMatchingKey(sizesStock, size) || size;
    const stockKey = `${sizeKey}-${stockColor}`;
    const quantityKey = findVariantQuantityKey(quantities, sizeKey, variant, color)
      || findMatchingKey(quantities, stockKey);
    const rawAvailable = sizesStock[sizeKey] ?? (quantityKey ? quantities[quantityKey] : undefined);
    if (rawAvailable == null || rawAvailable === "") {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available in the selected size.`);
    }

    const available = readStock(rawAvailable);
    const remaining = available + quantity;
    if (!Number.isSafeInteger(remaining)) {
      throw new Error("The resulting variant stock quantity is too large.");
    }
    sizesStock[sizeKey] = remaining;
    variant.sizesStock = sizesStock;
    quantities[quantityKey || stockKey] = remaining;
    for (const key of ["stock", "total_stock"]) {
      if (variant[key] != null) {
        const variantStock = readStock(variant[key]) + quantity;
        if (!Number.isSafeInteger(variantStock)) {
          throw new Error("The resulting variant stock quantity is too large.");
        }
        variant[key] = variantStock;
      }
    }
    productData.variants = variants;
  } else {
    const legacyStockKey = findMatchingKey(quantities, `${size}-${color}`);
    const hasVariantInventory = Object.keys(quantities).length > 0 ||
      (Array.isArray(productData.selectedSizes) && productData.selectedSizes.length > 0) ||
      (Array.isArray(productData.selectedColors) && productData.selectedColors.length > 0);
    if (legacyStockKey) {
      const variantStock = readStock(quantities[legacyStockKey]) + quantity;
      if (!Number.isSafeInteger(variantStock)) {
        throw new Error("The resulting variant stock quantity is too large.");
      }
      quantities[legacyStockKey] = variantStock;
    } else if (hasVariantInventory) {
      throw new InventoryError(`${item.product_name || "A product"} is no longer available in the selected variant.`);
    }
  }

  productData.stock = String(updatedStock);
  productData.total_stock = String(updatedStock);
  if (Object.keys(quantities).length) productData.quantities = quantities;
  return {
    stock: updatedStock,
    product_data: JSON.stringify(productData),
  };
}
