const toStockQuantity = (value) => {
    const quantity = Number(value);
    return Number.isSafeInteger(quantity) && quantity >= 0 ? quantity : 0;
};

export function normalizeStockVariants(product) {
    const selectedColors = Array.isArray(product?.selectedColors) ? product.selectedColors : [];
    const selectedSizes = Array.isArray(product?.selectedSizes) ? product.selectedSizes : [];
    const quantities = product?.quantities && typeof product.quantities === "object"
        ? product.quantities
        : {};
    const existingVariants = Array.isArray(product?.variants) ? product.variants : [];
    const variants = existingVariants.length
        ? existingVariants
        : selectedColors.map((color) => ({
            color,
            colorName: color,
            images: product?.colorImages?.[color] || [],
        }));

    return variants.map((variant) => {
        const color = String(variant.color ?? variant.colorName ?? "");
        const sizes = Array.isArray(variant.sizes) && variant.sizes.length
            ? variant.sizes
            : selectedSizes.length
                ? selectedSizes
                : Object.keys(variant.sizesStock || {});
        const sizesStock = Object.fromEntries(sizes.map((size) => {
            const flatQuantity = quantities[`${size}-${color}`];
            const nestedQuantity = quantities[color]?.[size];
            const savedQuantity = variant.sizesStock?.[size] ?? flatQuantity ?? nestedQuantity ?? 0;
            return [size, toStockQuantity(savedQuantity)];
        }));

        return {
            ...variant,
            color,
            colorName: variant.colorName || color,
            sizes,
            sizesStock,
        };
    });
}
