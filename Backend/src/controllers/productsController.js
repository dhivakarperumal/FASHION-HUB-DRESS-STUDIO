import { randomUUID } from "node:crypto";
import { db } from "../config/db.js";

const GENDERS = ["Women", "Men", "Girls", "Boys", "Unisex"];
const DISCOUNT_TYPES = ["Percentage", "Fixed Amount"];

function parseProduct(row) {
  let data;
  try {
    data = JSON.parse(row.product_data);
  } catch (error) {
    console.error(`Invalid product data stored for product ${row.id}:`, error);
    throw new Error("Stored product data is invalid.");
  }
  return {
    ...data,
    id: String(row.id),
    productId: row.product_id,
    name: row.name,
    category: row.category,
    gender: row.gender,
    mrp: Number(row.mrp),
    sellingPrice: Number(row.selling_price),
    total_stock: Number(row.stock),
    total_quantity: Number(row.stock),
    stock: Number(row.stock),
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function parseJsonArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function validateProduct(body) {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return "Product details are required.";
  }
  if (typeof body.name !== "string" || !body.name.trim() || body.name.length > 255) {
    return "Product name is required and must be 255 characters or fewer.";
  }
  if (typeof body.category !== "string" || !body.category.trim()) {
    return "Please select a category.";
  }
  if (!Number.isFinite(Number(body.mrp)) || Number(body.mrp) <= 0) {
    return "Retailer MRP must be greater than zero.";
  }
  if (body.images !== undefined && !Array.isArray(body.images)) {
    return "Product images must be provided as an array.";
  }
  return null;
}

async function loadProduct(id) {
  const [rows] = await db.execute("SELECT * FROM products WHERE id = ? LIMIT 1", [id]);
  return rows[0] || null;
}

export async function getProductOptions(_request, response) {
  try {
    const [categories] = await db.execute(
      `SELECT id, name, subcategories
       FROM categories WHERE status = 'Active' ORDER BY name`,
    );
    return response.json({
      genders: GENDERS,
      discountTypes: DISCOUNT_TYPES,
      platformFee: 0,
      categories: categories.map((category) => ({
        id: category.id,
        cname: category.name,
        gender: "Unisex",
        subcategories: parseJsonArray(category.subcategories),
      })),
    });
  } catch (error) {
    console.error("Could not load product options:", error);
    return response.status(500).json({ message: "Could not load product options." });
  }
}

export async function getProductCategories(_request, response) {
  try {
    const [categories] = await db.execute(
      `SELECT id, name, subcategories
       FROM categories WHERE status = 'Active' ORDER BY name`,
    );
    return response.json(categories.map((category) => ({
      id: category.id,
      cname: category.name,
      gender: "Unisex",
      subcategories: parseJsonArray(category.subcategories),
    })));
  } catch (error) {
    console.error("Could not load product categories:", error);
    return response.status(500).json({ message: "Could not load categories." });
  }
}

export async function getPublicCategories(_request, response) {
  try {
    const [rows] = await db.execute(
      `SELECT id, name, description, subcategories, images
       FROM categories WHERE status = 'Active' ORDER BY name`,
    );
    return response.json(rows.map((row) => ({
      id: row.id,
      name: row.name,
      cname: row.name,
      description: row.description || "",
      subcategories: parseJsonArray(row.subcategories),
      images: parseJsonArray(row.images),
      status: "Active",
    })));
  } catch (error) {
    console.error("Could not load public categories:", error);
    return response.status(500).json({ message: "Could not load categories." });
  }
}

export async function getProduct(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Product id is invalid." });
  }
  try {
    const row = await loadProduct(id);
    if (!row) return response.status(404).json({ message: "Product not found." });
    return response.json(parseProduct(row));
  } catch (error) {
    console.error("Could not load product:", error);
    return response.status(500).json({ message: "Could not load this product." });
  }
}

export async function getProducts(request, response) {
  const page = Math.max(1, Number.parseInt(request.query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(request.query.limit, 10) || 10));
  const offset = (page - 1) * limit;
  const search = typeof request.query.search === "string" ? request.query.search.trim().slice(0, 100) : "";
  const stockStatus = typeof request.query.status === "string" ? request.query.status : "";
  const conditions = [];
  const queryParams = [];
  if (search) {
    conditions.push("(name LIKE ? OR product_id LIKE ? OR category LIKE ?)");
    const searchPattern = `%${search}%`;
    queryParams.push(searchPattern, searchPattern, searchPattern);
  }
  if (stockStatus === "Out of Stock") conditions.push("stock <= 0");
  if (stockStatus === "Low Stock") conditions.push("stock > 0 AND stock < 10");
  if (stockStatus === "In Stock") conditions.push("stock >= 10");
  const whereClause = conditions.length ? `WHERE ${conditions.join(" AND ")}` : "";
  try {
    const [rows] = await db.execute(
      `SELECT * FROM products ${whereClause} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
      [...queryParams, limit, offset],
    );
    const [[countRow]] = await db.execute(
      `SELECT COUNT(*) AS total FROM products ${whereClause}`,
      queryParams,
    );
    const [[statsRow]] = await db.execute(
      `SELECT COUNT(*) AS total,
              COALESCE(SUM(status = 'Active'), 0) AS active,
              COALESCE(SUM(stock > 0 AND stock < 10), 0) AS lowStock,
              COALESCE(SUM(stock <= 0), 0) AS outOfStock
       FROM products`,
    );
    const products = rows.map(parseProduct);
    const total = Number(countRow.total);
    const [categoryRows] = await db.execute(
      "SELECT DISTINCT category FROM products WHERE category <> '' ORDER BY category",
    );
    return response.json({
      products,
      pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
      stats: {
        total: Number(statsRow.total),
        active: Number(statsRow.active),
        lowStock: Number(statsRow.lowStock),
        outOfStock: Number(statsRow.outOfStock),
      },
      filters: { categories: categoryRows.map((row) => row.category), purities: [] },
    });
  } catch (error) {
    console.error("Could not load products:", error);
    return response.status(500).json({ message: "Could not load products." });
  }
}

export async function getPublicProducts(_request, response) {
  try {
    const [rows] = await db.execute(
      "SELECT * FROM products WHERE status = 'Active' ORDER BY created_at DESC, id DESC LIMIT 100",
    );
    return response.json({ products: rows.map(parseProduct) });
  } catch (error) {
    console.error("Could not load public products:", error);
    return response.status(500).json({ message: "Could not load products." });
  }
}

export async function getPublicProduct(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Product id is invalid." });
  }
  try {
    const [rows] = await db.execute(
      "SELECT * FROM products WHERE id = ? AND status = 'Active' LIMIT 1",
      [id],
    );
    if (!rows[0]) return response.status(404).json({ message: "Product not found." });
    return response.json(parseProduct(rows[0]));
  } catch (error) {
    console.error("Could not load public product:", error);
    return response.status(500).json({ message: "Could not load this product." });
  }
}

export async function getLatestCode(_request, response) {
  try {
    const [[row]] = await db.execute("SELECT COALESCE(MAX(id), 0) + 1 AS next_id FROM products");
    return response.json({ latestCode: `FP${String(row.next_id).padStart(3, "0")}` });
  } catch (error) {
    console.error("Could not generate product code:", error);
    return response.status(500).json({ message: "Could not generate a product code." });
  }
}

export async function createProduct(request, response) {
  const validationError = validateProduct(request.body);
  if (validationError) return response.status(400).json({ message: validationError });

  const product = { ...request.body, name: request.body.name.trim() };
  product.images = Array.isArray(product.images) ? product.images : [];
  product.gender = typeof product.gender === "string" ? product.gender : "";
  const stock = Number(product.total_quantity ?? product.total_stock ?? product.stock ?? 0);
  if (!Number.isSafeInteger(stock) || stock < 0) {
    return response.status(400).json({ message: "Product stock must be a non-negative whole number." });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [result] = await connection.execute(
      `INSERT INTO products
         (product_id, owner_user_id, name, category, gender, mrp, selling_price, stock, status, product_data)
       VALUES (NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        request.user.userId,
        product.name,
        product.category,
        product.gender,
        Number(product.mrp),
        Number(product.sellingPrice) || 0,
        stock,
        product.status || "Active",
        JSON.stringify(product),
      ],
    );
    const productId = `FP${String(result.insertId).padStart(3, "0")}`;
    await connection.execute("UPDATE products SET product_id = ? WHERE id = ?", [productId, result.insertId]);
    await connection.commit();
    return response.status(201).json({
      id: String(result.insertId),
      productId,
      message: "Product created successfully.",
    });
  } catch (error) {
    await connection.rollback();
    console.error("Could not create product:", error);
    return response.status(500).json({ message: "Could not save this product." });
  } finally {
    connection.release();
  }
}

export async function updateProduct(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Product id is invalid." });
  }
  const validationError = validateProduct(request.body);
  if (validationError) return response.status(400).json({ message: validationError });

  const product = { ...request.body, name: request.body.name.trim() };
  product.images = Array.isArray(product.images) ? product.images : [];
  product.gender = typeof product.gender === "string" ? product.gender : "";
  const stock = Number(product.total_quantity ?? product.total_stock ?? product.stock ?? 0);
  if (!Number.isSafeInteger(stock) || stock < 0) {
    return response.status(400).json({ message: "Product stock must be a non-negative whole number." });
  }
  try {
    const [result] = await db.execute(
      `UPDATE products
       SET name = ?, category = ?, gender = ?, mrp = ?, selling_price = ?, stock = ?, status = ?, product_data = ?
       WHERE id = ?`,
      [
        product.name,
        product.category,
        product.gender,
        Number(product.mrp),
        Number(product.sellingPrice) || 0,
        stock,
        product.status || "Active",
        JSON.stringify(product),
        id,
      ],
    );
    if (result.affectedRows === 0) {
      const existing = await loadProduct(id);
      if (!existing) return response.status(404).json({ message: "Product not found." });
    }
    return response.json({ message: "Product updated successfully." });
  } catch (error) {
    console.error("Could not update product:", error);
    return response.status(500).json({ message: "Could not update this product." });
  }
}

export async function updateProductStock(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Product id is invalid." });
  }
  const addedQuantity = Number(request.body?.added_quantity);
  if (!Number.isSafeInteger(addedQuantity) || addedQuantity <= 0) {
    return response.status(400).json({ message: "Stock addition must be a positive whole number." });
  }
  const variantAdditions = request.body?.variantAdditions ?? [];
  if (!Array.isArray(variantAdditions)) {
    return response.status(400).json({ message: "Variant stock additions must be an array." });
  }
  for (const addition of variantAdditions) {
    if (
      typeof addition?.color !== "string"
      || !addition.color.trim()
      || typeof addition.size !== "string"
      || !addition.size
      || !Number.isSafeInteger(addition.quantity)
      || addition.quantity <= 0
    ) {
      return response.status(400).json({ message: "A variant stock addition is invalid." });
    }
  }
  const variantTotal = variantAdditions.reduce((total, addition) => total + addition.quantity, 0);
  if (variantAdditions.length && variantTotal !== addedQuantity) {
    return response.status(400).json({ message: "Variant additions must equal the total stock addition." });
  }

  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      "SELECT * FROM products WHERE id = ? LIMIT 1 FOR UPDATE",
      [id],
    );
    const row = rows[0];
    if (!row) {
      await connection.rollback();
      return response.status(404).json({ message: "Product not found." });
    }

    let productData;
    try {
      productData = JSON.parse(row.product_data);
    } catch (error) {
      console.error(`Invalid product data stored for product ${id}:`, error);
      throw new Error("Stored product data is invalid.");
    }
    const previousStock = Number(row.stock);
    const stock = previousStock + addedQuantity;
    if (!Number.isSafeInteger(stock)) {
      await connection.rollback();
      return response.status(400).json({ message: "The resulting stock quantity is too large." });
    }
    const rawQuantities = productData.quantities && typeof productData.quantities === "object" && !Array.isArray(productData.quantities)
      ? productData.quantities
      : {};
    const quantities = {};
    for (const [key, value] of Object.entries(rawQuantities)) {
      if (value && typeof value === "object" && !Array.isArray(value)) {
        for (const [size, quantity] of Object.entries(value)) {
          quantities[`${size}-${key}`] = quantity;
        }
      } else {
        quantities[key] = value;
      }
    }
    const selectedColors = Array.isArray(productData.selectedColors) ? productData.selectedColors : [];
    const selectedSizes = Array.isArray(productData.selectedSizes) ? productData.selectedSizes : [];
    const storedVariants = Array.isArray(productData.variants) ? productData.variants : selectedColors.map((color) => ({
      color,
      colorName: color,
      sizes: selectedSizes,
      images: productData.colorImages?.[color] || [],
    }));
    const variants = storedVariants.map((variant) => ({
      ...variant,
      sizesStock: variant.sizesStock ? { ...variant.sizesStock } : variant.sizesStock,
    }));
    for (const addition of variantAdditions) {
      const variant = variants.find((item) => String(item.color ?? item.colorName ?? "") === addition.color);
      if (!variant) {
        await connection.rollback();
        return response.status(400).json({ message: "The selected color is not available for this product." });
      }
      const sizesStock = variant.sizesStock || {};
      const variantSizes = Array.isArray(variant.sizes) && variant.sizes.length ? variant.sizes : selectedSizes;
      if (!variantSizes.includes(addition.size) && !Object.hasOwn(sizesStock, addition.size)) {
        await connection.rollback();
        return response.status(400).json({ message: "The selected size is not available for this color." });
      }
      const currentQuantity = Number(
        sizesStock[addition.size] ?? quantities[`${addition.size}-${addition.color}`] ?? 0,
      );
      const updatedQuantity = currentQuantity + addition.quantity;
      if (!Number.isSafeInteger(currentQuantity) || currentQuantity < 0 || !Number.isSafeInteger(updatedQuantity)) {
        await connection.rollback();
        return response.status(400).json({ message: "The resulting size stock quantity is invalid." });
      }
      variant.sizes = variantSizes.length ? variantSizes : [...Object.keys(sizesStock), addition.size];
      variant.sizesStock = { ...sizesStock, [addition.size]: updatedQuantity };
      quantities[`${addition.size}-${addition.color}`] = updatedQuantity;
    }
    const stockStatus = stock <= 0 ? "Out of Stock" : stock < 10 ? "Low Stock" : "In Stock";
    const updatedProduct = {
      ...productData,
      stock: String(stock),
      total_stock: String(stock),
      total_quantity: String(stock),
      stock_status: stockStatus,
      ...(variantAdditions.length ? { variants, quantities } : {}),
    };
    await connection.execute(
      "UPDATE products SET stock = ?, product_data = ? WHERE id = ?",
      [stock, JSON.stringify(updatedProduct), id],
    );
    await connection.commit();
    return response.json({
      message: "Product stock updated successfully.",
      previousStock,
      stock,
      stockStatus,
      variants: updatedProduct.variants || [],
      quantities: updatedProduct.quantities || {},
    });
  } catch (error) {
    await connection.rollback();
    console.error("Could not update product stock:", error);
    return response.status(500).json({ message: "Could not update product stock." });
  } finally {
    connection.release();
  }
}

export async function uploadProductImages(request, response) {
  const files = request.files || [];
  if (files.length !== 5) {
    return response.status(400).json({ message: "Upload exactly 5 product images." });
  }
  return response.status(201).json({
    urls: files.map((file) => `${request.protocol}://${request.get("host")}/uploads/products/${file.filename}`),
  });
}

export async function uploadVariantImages(request, response) {
  const files = request.files || [];
  if (files.length < 1) {
    return response.status(400).json({ message: "Select at least 1 image to upload." });
  }
  return response.status(201).json({
    urls: files.map((file) => `${request.protocol}://${request.get("host")}/uploads/products/${file.filename}`),
  });
}

export async function uploadProductImage(request, response) {
  if (!request.file) return response.status(400).json({ message: "Select an image to upload." });
  return response.status(201).json({
    url: `${request.protocol}://${request.get("host")}/uploads/products/${request.file.filename}`,
  });
}

export async function deleteProduct(request, response) {
  const id = Number(request.params.id);
  if (!Number.isSafeInteger(id) || id < 1) {
    return response.status(400).json({ message: "Product id is invalid." });
  }
  try {
    const [result] = await db.execute("DELETE FROM products WHERE id = ?", [id]);
    if (!result.affectedRows) return response.status(404).json({ message: "Product not found." });
    return response.json({ message: "Product deleted successfully." });
  } catch (error) {
    console.error("Could not delete product:", error);
    return response.status(500).json({ message: "Could not delete this product." });
  }
}

export async function createCategory(request, response) {
  const name = typeof request.body?.name === "string" ? request.body.name.trim() : "";
  if (!name || name.length > 150) {
    return response.status(400).json({ message: "Category name is required and must be 150 characters or fewer." });
  }
  const subcategories = parseJsonArray(request.body.subcategory);
  const retainedImages = parseJsonArray(request.body.images);
  const images = [
    ...retainedImages,
    ...(request.files || []).map((file) => `${request.protocol}://${request.get("host")}/uploads/products/${file.filename}`),
  ];
  const id = randomUUID();
  try {
    await db.execute(
      `INSERT INTO categories (id, name, description, subcategories, images)
       VALUES (?, ?, ?, ?, ?)`,
      [id, name, request.body.description || "", JSON.stringify(subcategories), JSON.stringify(images)],
    );
    return response.status(201).json({
      catId: id,
      id,
      name,
      cname: name,
      gender: "Unisex",
      description: request.body.description || "",
      subcategory: subcategories,
      subcategories,
      images,
      status: "Active",
      totalProducts: 0,
    });
  } catch (error) {
    console.error("Could not create category:", error);
    return response.status(500).json({ message: "Could not save this category." });
  }
}

export async function getCategories(_request, response) {
  try {
    const [rows] = await db.execute(
      `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category = c.name) AS total_products
       FROM categories c ORDER BY c.created_at DESC`,
    );
    return response.json(rows.map((row) => {
      const subcategories = parseJsonArray(row.subcategories);
      return {
        catId: row.id,
        id: row.id,
        name: row.name,
        cname: row.name,
        gender: "Unisex",
        description: row.description || "",
        subcategory: subcategories,
        subcategories,
        images: parseJsonArray(row.images),
        status: row.status,
        totalProducts: Number(row.total_products),
      };
    }));
  } catch (error) {
    console.error("Could not load categories:", error);
    return response.status(500).json({ message: "Could not load categories." });
  }
}

export async function updateCategory(request, response) {
  const id = request.params.id;
  const name = typeof request.body?.name === "string" ? request.body.name.trim() : "";
  if (!name || name.length > 150) {
    return response.status(400).json({ message: "Category name is required and must be 150 characters or fewer." });
  }
  const subcategories = parseJsonArray(request.body.subcategory);
  const retainedImages = parseJsonArray(request.body.images);
  const images = [
    ...retainedImages,
    ...(request.files || []).map((file) => `${request.protocol}://${request.get("host")}/uploads/products/${file.filename}`),
  ];
  try {
    const [result] = await db.execute(
      `UPDATE categories SET name = ?, description = ?, subcategories = ?, images = ?
       WHERE id = ?`,
      [name, request.body.description || "", JSON.stringify(subcategories), JSON.stringify(images), id],
    );
    if (!result.affectedRows) {
      const [[existing]] = await db.execute("SELECT id FROM categories WHERE id = ? LIMIT 1", [id]);
      if (!existing) return response.status(404).json({ message: "Category not found." });
    }
    const [[count]] = await db.execute("SELECT COUNT(*) AS total FROM products WHERE category = ?", [name]);
    return response.json({
      catId: id,
      id,
      name,
      cname: name,
      gender: "Unisex",
      description: request.body.description || "",
      subcategory: subcategories,
      subcategories,
      images,
      status: "Active",
      totalProducts: Number(count.total),
    });
  } catch (error) {
    console.error("Could not update category:", error);
    return response.status(500).json({ message: "Could not update this category." });
  }
}

export async function deleteCategory(request, response) {
  try {
    const [result] = await db.execute("DELETE FROM categories WHERE id = ?", [request.params.id]);
    if (!result.affectedRows) return response.status(404).json({ message: "Category not found." });
    return response.json({ message: "Category deleted successfully." });
  } catch (error) {
    console.error("Could not delete category:", error);
    return response.status(500).json({ message: "Could not delete this category." });
  }
}
