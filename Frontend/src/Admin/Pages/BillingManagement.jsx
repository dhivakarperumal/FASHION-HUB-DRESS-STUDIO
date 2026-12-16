import CustomSelect from "../../Components/CustomSelect.jsx";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { FiActivity, FiArrowLeft, FiBox, FiCalendar, FiCheckCircle, FiChevronDown, FiChevronRight, FiCreditCard, FiDollarSign, FiDownload, FiEdit2, FiEye, FiFileText, FiGrid, FiImage, FiList, FiMinus, FiPlus, FiPrinter, FiSave, FiSearch, FiTrash2, FiUpload, FiUser, FiX } from "react-icons/fi";
import { toast } from "react-hot-toast";
import api from "../../api";
import DateRangeFilter from "../Components/DateRangeFilter";
import { getReceiptSettings } from "./receiptSettings";
import { formatCompactCurrency as compactCurrency, formatCurrency as currency, roundCurrencyAmount } from "../../utils/currency";
import { resolveBackendImageUrl } from "../../Components/Home/productDisplay";
import { printHtmlDocument } from "../printerAgent";

const EMPTY_CUSTOMER = {
  name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  district: "",
  state: "",
  pincode: ""
};
const PAYMENT_METHOD_OPTIONS = ["Cash", "UPI", "Card", "Bank Transfer", "Cheque", "Other"];
const BILL_PAGE_SIZE = 10;
const BILLING_BACKUP_FORMAT = "gold-shop-billing-backup";
const BILLING_BACKUP_MAX_FILE_SIZE = 8 * 1024 * 1024;
const BILL_BACKUP_COLUMNS = [
  "invoice_no",
  "customers_json",
  "products_json",
  "payment_type",
  "sub_total",
  "discount_amount",
  "gst_amount",
  "gst_rate",
  "tax_mode",
  "total_amount",
  "paid_amount",
  "balance_due",
  "source_tack_order_id_reference",
  "created_at",
  "updated_at"
];
const BILL_PAYMENT_BACKUP_COLUMNS = [
  "invoice_no",
  "payment_kind",
  "amount",
  "payment_method",
  "reference_number",
  "payment_date"
];
const EMPTY_PRODUCT = {
  product_id: "",
  product_name: "",
  color: "",
  size: "",
  category: "",
  quantity: 1,
  price: ""
};
const inputClass = "mt-1 block w-full rounded-lg border border-[var(--brand-border)] px-3 py-2.5 text-sm text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]";
const labelClass = "block text-xs font-semibold text-[var(--brand-text)]";

function TextField({ label, value, onChange, onBlur, type = "text", required = false, placeholder = "" }) {
  return (
    <label className={labelClass}>
      {label}
      <input
        className={inputClass}
        type={type}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        onBlur={onBlur}
        required={required}
        placeholder={placeholder}
      />
    </label>
  );
}

function getProductVariants(product) {
  const selectedColors = Array.isArray(product?.selectedColors) ? product.selectedColors : [];
  const selectedSizes = Array.isArray(product?.selectedSizes) ? product.selectedSizes : [];
  const variants = Array.isArray(product?.variants) && product.variants.length
    ? product.variants
    : selectedColors.map((color) => ({ color, colorName: color, sizes: selectedSizes }));

  return variants.map((variant) => {
    const color = String(variant.color ?? variant.colorName ?? "");
    const sizes = Array.isArray(variant.sizes) && variant.sizes.length
      ? variant.sizes
      : selectedSizes.length
        ? selectedSizes
        : Object.keys(variant.sizesStock || {});
    return {
      color,
      colorName: String(variant.colorName || color),
      sizes: [...new Set(sizes.map((size) => String(size).trim()).filter(Boolean))],
      sizesStock: variant.sizesStock && typeof variant.sizesStock === "object" ? variant.sizesStock : {},
      quantities: product?.quantities
    };
  }).filter((variant) => variant.color);
}

function getVariantSizeStock(variant, size) {
  const normalize = (value) => String(value ?? "").trim().toLowerCase();
  const requestedSize = normalize(size);
  const sizeKey = Object.keys(variant?.sizesStock || {}).find((key) => normalize(key) === requestedSize);
  let stock = sizeKey == null ? undefined : variant.sizesStock[sizeKey];
  if (stock == null) {
    const colors = [variant?.color, variant?.colorName];
    for (const color of colors) {
      if (!color) continue;
      const stockKey = Object.keys(variant?.quantities || {}).find(
        (key) => normalize(key) === normalize(`${size}-${color}`)
      );
      if (stockKey != null) {
        stock = variant.quantities[stockKey];
        break;
      }
      const colorKey = Object.keys(variant?.quantities || {}).find(
        (key) => normalize(key) === normalize(color)
      );
      const colorStock = colorKey == null ? null : variant.quantities[colorKey];
      if (colorStock && typeof colorStock === "object" && !Array.isArray(colorStock)) {
        const nestedSizeKey = Object.keys(colorStock).find((key) => normalize(key) === requestedSize);
        if (nestedSizeKey != null) {
          stock = colorStock[nestedSizeKey];
          break;
        }
      }
    }
  }
  const quantity = Number(stock);
  return stock == null || stock === "" || !Number.isSafeInteger(quantity) || quantity < 0
    ? null
    : quantity;
}

function getProductSizes(product) {
  return Array.isArray(product?.selectedSizes)
    ? [...new Set(product.selectedSizes.map((size) => String(size).trim()).filter(Boolean))]
    : [];
}

function decodeArray(value) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function downloadFile(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function readBackupRows(sheet, expectedColumns) {
  if (!sheet || sheet.rowCount < 1) throw new Error("The backup is missing a required worksheet.");
  const headers = sheet.getRow(1).values.slice(1).map((value) => String(value ?? "").trim());
  const missingColumn = expectedColumns.find((column) => !headers.includes(column));
  if (missingColumn) throw new Error(`The backup is missing the ${missingColumn} column.`);

  const rows = [];
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber += 1) {
    const row = sheet.getRow(rowNumber);
    if (headers.every((_, index) => row.getCell(index + 1).value == null || row.getCell(index + 1).value === "")) continue;
    rows.push(Object.fromEntries(headers.map((header, index) => [header, row.getCell(index + 1).value])));
  }
  return rows;
}

function readBackupJson(value, label) {
  if (Array.isArray(value)) return value;
  if (typeof value !== "string") throw new Error(`${label} must contain JSON data.`);
  try {
    return JSON.parse(value);
  } catch {
    throw new Error(`${label} contains invalid JSON.`);
  }
}

function readBackupDateTime(value, label) {
  if (value instanceof Date && Number.isFinite(value.valueOf())) {
    const pad = (part) => String(part).padStart(2, "0");
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())} ${pad(value.getHours())}:${pad(value.getMinutes())}:${pad(value.getSeconds())}`;
  }
  if (typeof value !== "string") throw new Error(`${label} must contain a date and time.`);
  const match = value.trim().replace("T", " ").match(/^(\d{4}-\d{2}-\d{2}) (\d{2}:\d{2})(?::(\d{2}))?$/);
  if (!match) throw new Error(`${label} must use YYYY-MM-DD HH:mm:ss format.`);
  return `${match[1]} ${match[2]}:${match[3] || "00"}`;
}

function readBackupNumber(value, label) {
  if (typeof value !== "number" && typeof value !== "string") throw new Error(`${label} must be a number.`);
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error(`${label} must be a valid number.`);
  return number;
}

async function createBillingBackupBlob(backup, bills, payments) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "Fashion Hub Billing History";
  workbook.created = new Date();
  const billSheet = workbook.addWorksheet("Bills");
  billSheet.columns = BILL_BACKUP_COLUMNS.map((key) => ({
    header: key,
    key,
    width: key.endsWith("_json") ? 52 : key.includes("date") || key.includes("at") ? 22 : 20
  }));
  for (const bill of bills) {
    billSheet.addRow({
      invoice_no: bill.invoice_no,
      customers_json: JSON.stringify(decodeArray(bill.customers)),
      products_json: JSON.stringify(decodeArray(bill.products)),
      payment_type: "FULL_PAYMENT",
      sub_total: Number(bill.sub_total) || 0,
      discount_amount: Number(bill.discount_amount) || 0,
      gst_amount: Number(bill.gst_amount) || 0,
      gst_rate: Number(bill.gst_rate) || 0,
      tax_mode: bill.tax_mode,
      total_amount: Number(bill.total_amount) || 0,
      paid_amount: Number(bill.paid_amount) || 0,
      balance_due: Number(bill.balance_due) || 0,
      source_tack_order_id_reference: bill.source_tack_order_id ?? "",
      created_at: bill.created_at,
      updated_at: bill.updated_at || ""
    });
  }
  billSheet.views = [{ state: "frozen", ySplit: 1 }];
  billSheet.autoFilter = {
    from: "A1",
    to: `${billSheet.getColumn(BILL_BACKUP_COLUMNS.length).letter}${Math.max(1, bills.length + 1)}`
  };
  for (const column of ["sub_total", "discount_amount", "gst_amount", "total_amount", "paid_amount", "balance_due"]) {
    billSheet.getColumn(column).numFmt = '"₹"#,##0.00';
  }
  billSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  billSheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF075E4E" } };

  const paymentSheet = workbook.addWorksheet("Payments");
  paymentSheet.columns = BILL_PAYMENT_BACKUP_COLUMNS.map((key) => ({
    header: key,
    key,
    width: key === "reference_number" ? 32 : 22
  }));
  for (const payment of payments) {
    paymentSheet.addRow({
      ...payment,
      amount: Number(payment.amount) || 0,
      reference_number: payment.reference_number || ""
    });
  }
  paymentSheet.views = [{ state: "frozen", ySplit: 1 }];
  paymentSheet.autoFilter = {
    from: "A1",
    to: `${paymentSheet.getColumn(BILL_PAYMENT_BACKUP_COLUMNS.length).letter}${Math.max(1, payments.length + 1)}`
  };
  paymentSheet.getColumn("amount").numFmt = '"₹"#,##0.00';
  paymentSheet.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  paymentSheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF075E4E" } };

  const sumBills = (key) => bills.reduce((total, bill) => total + (Number(bill[key]) || 0), 0);
  const sumPayments = (kind) => payments
    .filter((payment) => payment.payment_kind === kind)
    .reduce((total, payment) => total + (Number(payment.amount) || 0), 0);
  const paymentReceipts = sumPayments("PAYMENT");
  const refunds = sumPayments("REFUND");
  const summarySheet = workbook.addWorksheet("Summary");
  summarySheet.columns = [{ width: 34 }, { width: 24 }];
  summarySheet.mergeCells("A1:B1");
  summarySheet.getCell("A1").value = "Billing Export Summary";
  summarySheet.getCell("A1").font = { bold: true, size: 15, color: { argb: "FFFFFFFF" } };
  summarySheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF075E4E" } };
  summarySheet.addRow(["Metric", "Total"]);
  summarySheet.addRows([
    ["Invoices", bills.length],
    ["Subtotal", sumBills("sub_total")],
    ["Discounts", sumBills("discount_amount")],
    ["GST", sumBills("gst_amount")],
    ["Total billed", sumBills("total_amount")],
    ["Paid amount on invoices", sumBills("paid_amount")],
    ["Outstanding balance", sumBills("balance_due")],
    ["Payment records", payments.length],
    ["Payments received", paymentReceipts],
    ["Refunds", refunds],
    ["Net payment collection", paymentReceipts - refunds]
  ]);
  summarySheet.getRow(2).font = { bold: true, color: { argb: "FFFFFFFF" } };
  summarySheet.getRow(2).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF13806D" } };
  summarySheet.views = [{ state: "frozen", ySplit: 2 }];
  for (const rowNumber of [4, 5, 6, 7, 8, 9, 11, 12, 13]) {
    summarySheet.getCell(`B${rowNumber}`).numFmt = '"₹"#,##0.00';
  }

  const manifest = workbook.addWorksheet("Manifest");
  manifest.columns = [{ width: 34 }, { width: 78 }];
  manifest.addRows([
    ["Backup format", "Fashion Hub Billing Backup"],
    ["Version", backup.version],
    ["Exported at", new Date().toISOString()],
    ["Scope", "Bills matching the active date and search filters"],
    ["Tack orders", "Source tack-order IDs are references only and are not relinked during import."],
    ["Payment history", "Bills without recorded payment events retain their paid and balance totals; no payment events are fabricated."]
  ]);
  manifest.getRow(1).font = { bold: true, color: { argb: "FF075E4E" } };

  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  });
}

async function parseBillingBackupFile(file) {
  if (file.size > BILLING_BACKUP_MAX_FILE_SIZE) {
    throw new Error("Backup files must be 8 MB or smaller.");
  }
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const manifest = workbook.getWorksheet("Manifest");
  if (manifest?.getCell("B1").value !== BILLING_BACKUP_FORMAT
    || Number(manifest?.getCell("B2").value) !== 1) {
    throw new Error("Select a supported billing backup file.");
  }
  const billRows = readBackupRows(workbook.getWorksheet("Bills"), BILL_BACKUP_COLUMNS);
  const paymentRows = readBackupRows(workbook.getWorksheet("Payments"), BILL_PAYMENT_BACKUP_COLUMNS);
  const bills = billRows.map((row, index) => ({
    invoice_no: String(row.invoice_no ?? ""),
    customers: readBackupJson(row.customers_json, `Bills row ${index + 2} customers`),
    products: readBackupJson(row.products_json, `Bills row ${index + 2} products`),
    exchanges: [],
    payment_type: "FULL_PAYMENT",
    sub_total: readBackupNumber(row.sub_total, `Bills row ${index + 2} subtotal`),
    discount_amount: readBackupNumber(row.discount_amount, `Bills row ${index + 2} discount`),
    gst_amount: readBackupNumber(row.gst_amount, `Bills row ${index + 2} GST amount`),
    gst_rate: readBackupNumber(row.gst_rate, `Bills row ${index + 2} GST rate`),
    tax_mode: row.tax_mode,
    total_amount: readBackupNumber(row.total_amount, `Bills row ${index + 2} total`),
    paid_amount: readBackupNumber(row.paid_amount, `Bills row ${index + 2} paid amount`),
    balance_due: readBackupNumber(row.balance_due, `Bills row ${index + 2} balance due`),
    created_at: readBackupDateTime(row.created_at, `Bills row ${index + 2} created_at`),
    updated_at: row.updated_at ? readBackupDateTime(row.updated_at, `Bills row ${index + 2} updated_at`) : null
  }));
  const payments = paymentRows.map((row, index) => ({
    invoice_no: String(row.invoice_no ?? ""),
    payment_kind: row.payment_kind,
    amount: readBackupNumber(row.amount, `Payments row ${index + 2} amount`),
    payment_method: row.payment_method,
    reference_number: row.reference_number == null ? "" : String(row.reference_number),
    payment_date: readBackupDateTime(row.payment_date, `Payments row ${index + 2} payment_date`)
  }));
  return { format: BILLING_BACKUP_FORMAT, version: 1, bills, payments };
}

function getProductImage(product) {
  const rawImages = product.images;
  const images = Array.isArray(rawImages) ? rawImages : decodeArray(rawImages);
  const image = images.find((value) => typeof value === "string" && value.trim())
    || (typeof rawImages === "string" && !rawImages.trim().startsWith("[") ? rawImages : "");
  if (!image) return "";
  return resolveBackendImageUrl(image);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  })[character]);
}

function formatCustomerAddress(customer) {
  return [customer.address, customer.city, customer.district, customer.state, customer.pincode]
    .map((part) => String(part || "").trim())
    .filter(Boolean)
    .join(", ");
}

function getTackOrderPrefill(order) {
  if (!order) return null;
  const customer = order.customer || {};
  return {
    sourceId: String(order.id),
    sourceNo: order.order_no || "",
    gstEnabled: Boolean(order.gst_included),
    gstRate: Number(order.gst_rate) || 0,
    gstAmount: Number(order.gst_amount) || 0,
    customers: [{
      customer_id: customer.customer_id ? String(customer.customer_id) : "",
      name: customer.name || "",
      phone: customer.phone || "",
      email: customer.email || "",
      address: customer.address || "",
      city: customer.city || "",
      district: customer.district || "",
      state: customer.state || "",
      pincode: customer.pincode || ""
    }],
    products: (Array.isArray(order.items) ? order.items : []).map((item) => ({
      ...EMPTY_PRODUCT,
      product_id: String(item.product_id || ""),
      product_name: item.product_name || "Product",
      color: item.color || item.variant_color || item.colorName || "",
      size: item.size || item.variant_size || "",
      category: item.category || "Take Order",
      quantity: Number(item.quantity) || 1,
      price: String(item.price ?? 0)
    })),
    discount: Number(order.discount_amount) > 0 ? String(order.discount_amount) : "",
    advanceAmount: String(Number(order.advance_amount) || 0)
  };
}

function CatalogProductOption({ product, selected, onClick }) {
  const image = getProductImage(product);
  const price = Number(product.final_selling_price) > 0
    ? Number(product.final_selling_price)
    : Number(product.offer_price) > 0
      ? Number(product.offer_price)
      : Number(product.mrp || 0);

  return (
    <button
      type="button"
      role="option"
      aria-selected={selected}
      onClick={onClick}
      className={`group flex w-full items-center gap-3 border-b border-[var(--brand-surface)] px-3 py-2.5 text-left last:border-b-0 hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)] ${selected ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)]" : "text-[var(--brand-text)]"}`}
    >
      <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-border)]">
        <FiImage size={18} aria-hidden="true" />
        {image && (
          <img
            src={image}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            onError={(event) => { event.currentTarget.style.display = "none"; }}
          />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{product.name}</span>
        <span className={`mt-0.5 block truncate text-xs ${selected ? "text-white/75" : "text-[var(--brand-muted)] group-hover:text-white/80"}`}>
          {product.category || "Uncategorized"} · {product.product_code || "Catalog item"}
        </span>
        <span className={`mt-0.5 block text-xs font-semibold ${selected ? "text-[var(--brand-surface)]" : "text-[var(--brand-primary-dark)] group-hover:text-[var(--brand-surface)]"}`}>{currency(price)}</span>
      </span>
    </button>
  );
}

function CatalogProductFields({ product, catalogProducts, loading, onSelect, onColorChange, onSizeChange, selectionId }) {
  const [selectionMode, setSelectionMode] = useState("select");
  const [searchTerm, setSearchTerm] = useState("");
  const [catalogOpen, setCatalogOpen] = useState(false);
  const selectedProduct = catalogProducts.find(
    (catalogProduct) => String(catalogProduct.id) === product.product_id
  );
  const variants = getProductVariants(selectedProduct);
  const selectedVariant = variants.find(
    (variant) => variant.color === product.color || variant.colorName === product.color
  );
  const sizes = variants.length ? selectedVariant?.sizes || [] : getProductSizes(selectedProduct);
  const filteredProducts = catalogProducts.filter((catalogProduct) =>
    [catalogProduct.name, catalogProduct.category, catalogProduct.product_code]
      .some((value) => String(value || "").toLowerCase().includes(searchTerm.trim().toLowerCase()))
  );

  return (
    <div className="min-w-[280px] space-y-2">
      <div>
        <span className={labelClass}>
          Choose Existing Product<span className="ml-1 text-[var(--brand-danger)]">*</span>
        </span>
        <div className="mt-2 flex w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1" role="group" aria-label="Product selection method">
          {[
            { value: "select", label: "Select" },
            { value: "search", label: "Search" }
          ].map((option) => (
            <button
              key={option.value}
              type="button"
              onClick={() => setSelectionMode(option.value)}
              aria-pressed={selectionMode === option.value}
              className={`flex-1 rounded-md px-4 py-2 text-xs font-semibold transition ${selectionMode === option.value ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-text)] hover:bg-[var(--brand-surface)]"}`}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      {selectionMode === "select" ? (
        <div>
          <span className={labelClass}>Select from catalog</span>
          <button
            type="button"
            className={`${inputClass} flex items-center gap-3 text-left`}
            aria-haspopup="listbox"
            aria-expanded={catalogOpen}
            aria-controls={`catalog-options-${selectionId}`}
            disabled={loading}
            onClick={() => setCatalogOpen((open) => !open)}
          >
            {selectedProduct ? (
              <>
                <span className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-border)]">
                  <FiImage size={16} aria-hidden="true" />
                  {getProductImage(selectedProduct) && (
                    <img
                      src={getProductImage(selectedProduct)}
                      alt=""
                      className="absolute inset-0 h-full w-full object-cover"
                      onError={(event) => { event.currentTarget.style.display = "none"; }}
                    />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{selectedProduct.name}</span>
                  <span className="block truncate text-xs font-normal text-[var(--brand-muted)]">
                    {selectedProduct.category || "Uncategorized"} · {selectedProduct.product_code || "Catalog item"}
                  </span>
                </span>
              </>
            ) : (
              <span className="min-w-0 flex-1 font-normal text-[var(--brand-muted)]">
                {loading ? "Loading products..." : "Choose a catalog product"}
              </span>
            )}
            <FiChevronDown className={`shrink-0 transition-transform ${catalogOpen ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
          {catalogOpen && (
            <div className="mt-2 overflow-hidden rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-lg">
              <label className="relative block border-b border-[var(--brand-surface)] p-2">
                <FiSearch className="absolute left-5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" aria-hidden="true" />
                <span className="sr-only">Search catalog products</span>
                <input
                  className={`${inputClass} mt-0 pl-9`}
                  type="search"
                  value={searchTerm}
                  onChange={(event) => setSearchTerm(event.target.value)}
                  placeholder="Search products..."
                  autoComplete="off"
                />
              </label>
              <div id={`catalog-options-${selectionId}`} className="max-h-64 overflow-y-auto" role="listbox" aria-label="Catalog products">
                {filteredProducts.length > 0 ? filteredProducts.map((catalogProduct) => (
                  <CatalogProductOption
                    key={catalogProduct.id}
                    product={catalogProduct}
                    selected={String(catalogProduct.id) === product.product_id}
                    onClick={() => {
                      onSelect(String(catalogProduct.id));
                      setSearchTerm("");
                      setCatalogOpen(false);
                    }}
                  />
                )) : (
                  <p className="px-3 py-4 text-sm text-[var(--brand-muted)]" role="status">
                    {loading ? "Loading products..." : "No catalog products found."}
                  </p>
                )}
              </div>
            </div>
          )}
        </div>
      ) : (
        <div>
          <label className={labelClass} htmlFor={`product-search-${selectionId}`}>
            Search catalog
            <span className="relative block">
              <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" aria-hidden="true" />
              <input
                id={`product-search-${selectionId}`}
                className={`${inputClass} pl-9`}
                type="search"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
                disabled={loading}
                placeholder={loading ? "Loading products..." : "Search by name, category, or SKU"}
                autoComplete="off"
              />
            </span>
          </label>
          {searchTerm.trim() && (
            <div className="mt-2 max-h-56 overflow-y-auto rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-sm" role="listbox" aria-label="Matching catalog products">
              {filteredProducts.length > 0 ? filteredProducts.map((catalogProduct) => (
                <CatalogProductOption
                  key={catalogProduct.id}
                  product={catalogProduct}
                  selected={String(catalogProduct.id) === product.product_id}
                  onClick={() => {
                    onSelect(String(catalogProduct.id));
                    setSearchTerm("");
                  }}
                />
              )) : (
                <p className="px-3 py-3 text-sm text-[var(--brand-muted)]" role="status">No matching catalog products.</p>
              )}
            </div>
          )}
          {!searchTerm.trim() && product.product_id && (
            <p className="mt-2 text-xs text-[var(--brand-muted)]">
              Selected: {product.product_name}. Search above to choose a different product.
            </p>
          )}
        </div>
      )}
      {variants.length > 0 && (
        <label className={labelClass}>
          Color<span className="ml-1 text-[var(--brand-danger)]">*</span>
          <CustomSelect
            className={inputClass}
            value={product.color}
            onChange={(event) => onColorChange(event.target.value)}
            required
          >
            <option value="">Choose a color</option>
            {variants.map((variant) => (
              <option key={variant.color} value={variant.color}>{variant.colorName}</option>
            ))}
          </CustomSelect>
        </label>
      )}
      {sizes.length > 0 && (
        <label className={labelClass}>
          Size<span className="ml-1 text-[var(--brand-danger)]">*</span>
          <CustomSelect
            className={inputClass}
            value={product.size}
            onChange={(event) => onSizeChange(event.target.value)}
            required
          >
            <option value="">Choose a size</option>
            {sizes.map((size) => {
              const stock = getVariantSizeStock(selectedVariant, size);
              return (
                <option key={size} value={size} disabled={stock === 0}>
                  {stock == null ? size : `${size} (${stock} in stock)`}
                </option>
              );
            })}
          </CustomSelect>
        </label>
      )}
    </div>
  );
}

export default function BillingManagement() {
  const location = useLocation();
  const navigate = useNavigate();
  const tackOrderPrefill = getTackOrderPrefill(location.state?.tackOrderToBill);
  const [bills, setBills] = useState([]);
  const [exportingBillingHistory, setExportingBillingHistory] = useState(false);
  const [importingBillingHistory, setImportingBillingHistory] = useState(false);
  const billingBackupInputRef = useRef(null);
  const [dateRange, setDateRange] = useState({ preset: "all", startDate: "", endDate: "" });
  const [loading, setLoading] = useState(true);
  const [billPage, setBillPage] = useState(1);
  const [catalogProducts, setCatalogProducts] = useState([]);
  const [catalogProductDetails, setCatalogProductDetails] = useState([]);
  const [catalogLoading, setCatalogLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showForm, setShowForm] = useState(() => Boolean(tackOrderPrefill)
    || new URLSearchParams(location.search).get("new") === "1");
  const [editingBillId, setEditingBillId] = useState(null);
  const [tackOrderSourceId, setTackOrderSourceId] = useState(tackOrderPrefill?.sourceId || null);
  const [tackOrderSourceNo, setTackOrderSourceNo] = useState(tackOrderPrefill?.sourceNo || "");
  const [tackOrderAdvanceAmount, setTackOrderAdvanceAmount] = useState(tackOrderPrefill?.advanceAmount || "0");
  const [advancePaymentMethod, setAdvancePaymentMethod] = useState("Other");
  const [cashCollectedAmount, setCashCollectedAmount] = useState("0");
  const [cashCollectedManuallyEdited, setCashCollectedManuallyEdited] = useState(false);
  const [cashCollectionMethod, setCashCollectionMethod] = useState("Cash");
  const [viewingBill, setViewingBill] = useState(null);
  const [billSearch, setBillSearch] = useState("");
  const [billView, setBillView] = useState("list");
  const [todayKey] = useState(() => new Date().toLocaleDateString("en-CA"));
  const [registeredCustomers, setRegisteredCustomers] = useState([]);
  const [registeredCustomersLoading, setRegisteredCustomersLoading] = useState(true);
  const [customers, setCustomers] = useState(() => tackOrderPrefill?.customers || [{ ...EMPTY_CUSTOMER }]);
  const [products, setProducts] = useState(() => tackOrderPrefill?.products || []);
  const [productToAdd, setProductToAdd] = useState({ ...EMPTY_PRODUCT });
  const [gstRateInput, setGstRateInput] = useState(() => (
    tackOrderPrefill?.gstEnabled ? String(tackOrderPrefill.gstRate) : "0"
  ));
  const [taxMode, setTaxMode] = useState("Tax Exclusive");
  const [discountInput, setDiscountInput] = useState(tackOrderPrefill?.discount || "");
  const getProductWithCatalogDetails = (product) => {
    const catalogProduct = catalogProductDetails.find(
      (item) => String(item.id) === String(product.product_id)
    );
    const color = String(product.color ?? product.variant_color ?? product.colorName ?? "");
    const selectedVariant = getProductVariants(catalogProduct).find(
      (variant) => variant.color === color || variant.colorName === color
    );
    return {
      ...product,
      product_name: product.product_name || catalogProduct?.name || "Product",
      color,
      colorName: product.colorName || selectedVariant?.colorName || color,
      size: String(product.size ?? product.variant_size ?? ""),
      category: product.category || catalogProduct?.category || "",
      images: product.images ?? catalogProduct?.images,
      price: product.price ?? catalogProduct?.final_selling_price ?? catalogProduct?.sellingPrice ?? catalogProduct?.mrp
    };
  };

  const loadBills = useCallback(async () => {
    setLoading(true);
    try {
      const response = await api.get("/billings", {
        params: { startDate: dateRange.startDate, endDate: dateRange.endDate }
      });
      if (!Array.isArray(response.data)) throw new Error("The server returned an invalid bills list.");
      setBills(response.data);
    } catch (error) {
      console.error("Failed to load bills:", error);
      toast.error(error.response?.data?.message || error.message || "Could not load bills.");
    } finally {
      setLoading(false);
    }
  }, [dateRange.startDate, dateRange.endDate]);

  const loadCatalogProducts = useCallback(async () => {
    setCatalogLoading(true);
    try {
      let page = 1;
      let totalPages = 1;
      const productsFromCatalog = [];
      do {
        const response = await api.get("/products/mine", {
          params: { page, limit: 100 }
        });
        if (!Array.isArray(response.data?.products)) {
          throw new Error("The server returned an invalid product catalog.");
        }
        productsFromCatalog.push(...response.data.products);
        totalPages = Math.max(1, Number(response.data.pagination?.totalPages) || 1);
        page += 1;
      } while (page <= totalPages);
      setCatalogProductDetails(productsFromCatalog);
      setCatalogProducts(productsFromCatalog.filter((product) => product.status === "Active"));
    } catch (error) {
      console.error("Failed to load billing product catalog:", error);
      toast.error(error.response?.data?.message || error.message || "Could not load catalog products.");
    } finally {
      setCatalogLoading(false);
    }
  }, []);

  useEffect(() => { loadBills(); }, [loadBills]);
  useEffect(() => { loadCatalogProducts(); }, [loadCatalogProducts]);
  useEffect(() => {
    let active = true;
    api.get("/auth/users")
      .then(({ data }) => {
        if (!Array.isArray(data?.users)) throw new TypeError("The registered users response must include a users array");
        if (active) setRegisteredCustomers(data.users
          .filter((user) => String(user.role).toLowerCase() === "user")
          .map((user) => ({
            ...user,
            full_name: user.name || user.username || "",
            mobile: user.phone || ""
          })));
      })
      .catch((error) => {
        console.error("Failed to load registered customers:", error);
        if (active) toast.error(error.response?.data?.message || "Could not load saved customers.");
      })
      .finally(() => {
        if (active) setRegisteredCustomersLoading(false);
      });
    return () => { active = false; };
  }, []);
  useEffect(() => {
    const tackOrderId = tackOrderPrefill?.sourceId;
    if (!tackOrderId || loading) return;
    const linkedBill = bills.find((bill) => Number(bill.source_tack_order_id) === Number(tackOrderId));
    if (linkedBill) setViewingBill(linkedBill);
  }, [bills, loading, tackOrderPrefill?.sourceId]);
  useEffect(() => {
    const billId = location.state?.viewBillingId;
    if (!billId || loading) return;
    const bill = bills.find((item) => String(item.id) === String(billId));
    if (bill) setViewingBill(bill);
    else toast.error("That bill could not be found in this shop.");
    navigate(location.pathname, { replace: true, state: null });
  }, [bills, loading, location.pathname, location.state, navigate]);
  useEffect(() => {
    if (location.state?.tackOrderToBill) {
      navigate(location.pathname, { replace: true, state: null });
    }
  }, [location.pathname, location.state, navigate]);
  const subtotal = useMemo(
    () => products.reduce(
      (sum, product) => sum + (Number(product.price) || 0) * (Number(product.quantity) || 1),
      0
    ),
    [products]
  );
  const discountAmount = discountInput.trim() === "" ? 0 : Number(discountInput);
  const validDiscount = Number.isFinite(discountAmount)
    && discountAmount >= 0
    && discountAmount <= subtotal;
  const parsedGstRate = gstRateInput.trim() === "" ? NaN : Number(gstRateInput);
  const gstRate = Number.isFinite(parsedGstRate) ? parsedGstRate : 0;
  const validGst = Number.isFinite(parsedGstRate) && gstRate >= 0 && gstRate <= 100;
  const taxableSubtotal = Math.max(0, subtotal - discountAmount);
  const calculatedGst = validGst && validDiscount && gstRate > 0
    ? taxMode === "Tax Inclusive"
      ? Math.round((taxableSubtotal * gstRate / (100 + gstRate)) * 100) / 100
      : Math.round(taxableSubtotal * gstRate) / 100
    : 0;
  const gst = calculatedGst;
  const total = roundCurrencyAmount(taxMode === "Tax Inclusive"
    ? taxableSubtotal
    : Math.round((taxableSubtotal + gst) * 100) / 100);
  const advanceAmount = tackOrderSourceId ? Number(tackOrderAdvanceAmount) || 0 : 0;
  const validAdvanceAmount = Number.isFinite(advanceAmount) && advanceAmount >= 0 && advanceAmount <= total;
  const maxCashCollected = Math.max(0, total - advanceAmount);
  const effectiveCashCollectedAmount = cashCollectedManuallyEdited
    ? cashCollectedAmount
    : String(maxCashCollected);
  const parsedCashCollected = Number(effectiveCashCollectedAmount);
  const validCashCollected = Number.isFinite(parsedCashCollected)
    && parsedCashCollected >= 0
    && parsedCashCollected <= maxCashCollected;
  const totalBilled = bills.reduce((sum, bill) => sum + (Number(bill.total_amount) || 0), 0);
  const todayBilled = bills.reduce((sum, bill) => {
    if (!bill.created_at || new Date(bill.created_at).toLocaleDateString("en-CA") !== todayKey) return sum;
    return sum + (Number(bill.total_amount) || 0);
  }, 0);
  const totalPaid = bills.reduce((sum, bill) => sum + (Number(bill.paid_amount) || 0), 0);
  const visibleBills = useMemo(() => {
    const query = billSearch.trim().toLowerCase();
    return bills.filter((bill) => {
      if (!query) return true;
      const searchableValues = [
        bill.invoice_no,
        ...decodeArray(bill.customers).flatMap((customer) => [customer.name, customer.phone, customer.email]),
        ...decodeArray(bill.products).flatMap((product) => [
          product.product_name,
          product.sku,
          product.category,
          product.color,
          product.colorName,
          product.size
        ])
      ];
      return searchableValues.some((value) => String(value || "").toLowerCase().includes(query));
    });
  }, [bills, billSearch]);
  const billPageCount = Math.max(1, Math.ceil(visibleBills.length / BILL_PAGE_SIZE));
  const displayBillPage = Math.min(billPage, billPageCount);
  const pageBills = useMemo(() => {
    const start = (displayBillPage - 1) * BILL_PAGE_SIZE;
    return visibleBills.slice(start, start + BILL_PAGE_SIZE);
  }, [displayBillPage, visibleBills]);

  const exportBillingHistoryFile = async () => {
    setExportingBillingHistory(true);
    try {
      const { data } = await api.get("/billings/export", {
        params: { startDate: dateRange.startDate, endDate: dateRange.endDate }
      });
      if (data?.format !== BILLING_BACKUP_FORMAT || data.version !== 1
        || !Array.isArray(data.bills) || !Array.isArray(data.payments)) {
        throw new Error("The server returned an invalid billing backup.");
      }
      const visibleIds = new Set(visibleBills.map((bill) => String(bill.id)));
      const filteredBills = data.bills.filter((bill) => visibleIds.has(String(bill.source_bill_id)));
      const invoiceNumbers = new Set(filteredBills.map((bill) => bill.invoice_no));
      const filteredPayments = data.payments.filter((payment) => invoiceNumbers.has(payment.invoice_no));
      const blob = await createBillingBackupBlob(data, filteredBills, filteredPayments);
      downloadFile(blob, `fashion-hub-billing-backup-${new Date().toISOString().slice(0, 10)}.xlsx`);
      toast.success(`Exported ${filteredBills.length} invoices and ${filteredPayments.length} payment records.`);
    } catch (error) {
      console.error("Failed to export billing history:", error);
      toast.error(error.response?.data?.message || error.message || "Could not export billing history.");
    } finally {
      setExportingBillingHistory(false);
    }
  };

  const importBillingHistoryFile = async (event) => {
    const [file] = event.target.files || [];
    if (!file) return;
    setImportingBillingHistory(true);
    try {
      const backup = await parseBillingBackupFile(file);
      if (backup.bills.length === 0) throw new Error("The backup contains no bills.");
      const payloadSize = new Blob([JSON.stringify(backup)]).size;
      if (payloadSize > 9 * 1024 * 1024) {
        throw new Error("The unpacked billing backup is too large to import. Export a smaller date range and try again.");
      }
      const confirmed = window.confirm(
        `Restore ${backup.bills.length} invoices and ${backup.payments.length} payment records into this shop? ` +
        "Matching Funds entries will also be created. Duplicate invoice numbers cancel the entire import. " +
        "Tack-order references will not be relinked. Bills without payment events keep their totals without fabricated transactions. " +
        "This action cannot be undone."
      );
      if (!confirmed) return;
      const { data } = await api.post("/billings/import", backup);
      toast.success(`Restored ${data.importedBills} invoices and ${data.importedPayments} payment records.`);
      await loadBills();
    } catch (error) {
      console.error("Failed to import billing history:", error);
      toast.error(error.response?.data?.message || error.message || "Could not import billing history.");
    } finally {
      setImportingBillingHistory(false);
      event.target.value = "";
    }
  };

  const printBill = async (bill) => {
    const printWindow = window.open("", "_blank", "width=900,height=700");
    if (!printWindow) {
      toast.error("Allow pop-ups to print this bill.");
      return;
    }

    const billCustomers = decodeArray(bill.customers);
    const billProducts = decodeArray(bill.products).map(getProductWithCatalogDetails);
    const lineItems = billProducts.map((product) => ({
      name: product.product_name,
      color: product.colorName || product.color || product.variant_color || "",
      size: product.size || product.variant_size || "",
      category: product.category,
      quantity: Number(product.quantity) || 1,
      amount: (Number(product.price) || 0) * (Number(product.quantity) || 1)
    }));
    const rows = lineItems.map((item, index) => `
      <tr>
        <td>${index + 1}</td>
        <td>${escapeHtml(item.name || "—")}${item.color || item.size ? `<br /><small>${item.color ? `Color: ${escapeHtml(item.color)}` : ""}${item.color && item.size ? " · " : ""}${item.size ? `Size: ${escapeHtml(item.size)}` : ""}</small>` : ""}</td>
        <td>${item.quantity}</td>
        <td>${escapeHtml(item.category || "—")}</td>
        <td class="amount">${currency(item.amount)}</td>
      </tr>
    `).join("");
    const customerDetails = billCustomers.map((customer) => `
      <div class="customer">
        <strong>${escapeHtml(customer.name || "Customer")}</strong>
        ${customer.phone ? `<div>${escapeHtml(customer.phone)}</div>` : ""}
        ${customer.email ? `<div>${escapeHtml(customer.email)}</div>` : ""}
        ${formatCustomerAddress(customer) ? `<div>${escapeHtml(formatCustomerAddress(customer))}</div>` : ""}
      </div>
    `).join("");
    const date = bill.created_at ? new Date(bill.created_at).toLocaleDateString("en-IN") : "—";
    let receiptSettings;
    try {
      receiptSettings = await getReceiptSettings();
    } catch (error) {
      printWindow.close();
      console.error("Failed to load receipt settings for printing:", error);
      toast.error(error.response?.data?.message || "Could not load receipt settings.");
      return;
    }
    let logoUrl = "";
    if (receiptSettings.logoUrl) {
      try {
        if (/^data:image\/(?:png|jpeg|webp);base64,/i.test(receiptSettings.logoUrl)) {
          logoUrl = receiptSettings.logoUrl;
        } else {
          const parsedLogoUrl = new URL(receiptSettings.logoUrl, window.location.origin);
          if (!["http:", "https:"].includes(parsedLogoUrl.protocol)) {
            throw new Error("Logo URL must use HTTP or HTTPS.");
          }
          logoUrl = parsedLogoUrl.href;
        }
      } catch (error) {
        toast.error("Receipt logo URL is invalid.");
        console.error("Invalid receipt logo URL:", error);
        printWindow.close();
        return;
      }
    }
    const shopName = escapeHtml(receiptSettings.shopName);
    const shopAddress = escapeHtml(receiptSettings.address);
    const shopGstNumber = escapeHtml(receiptSettings.gstNumber);
    const footerMessage = escapeHtml(receiptSettings.footerMessage);

    try {
      printWindow.document.open();
      printWindow.document.write(`<!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <title>Bill ${escapeHtml(bill.invoice_no)}</title>
          <style>
            * { box-sizing: border-box; }
            body { margin: 0; padding: 36px; color: var(--brand-info); font: 14px Arial, sans-serif; }
            header { display: flex; flex-direction: column; align-items: center; gap: 12px; padding-bottom: 12px; text-align: center; }
            .brand { display: flex; flex-direction: column; align-items: center; gap: 6px; }
            .logo { display: block; width: 96px; height: 76px; object-fit: contain; }
            h1 { margin: 0 0 6px; color: var(--brand-primary-dark); font-size: 26px; }
            .address { max-width: 620px; color: var(--brand-info); line-height: 1.5; }
            .invoice-meta { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding: 12px 0; border-top: 1px solid var(--brand-info); border-bottom: 2px solid var(--brand-primary-dark); }
            .invoice-meta-right { text-align: right; }
            h2 { margin: 24px 0 10px; font-size: 16px; }
            p { margin: 4px 0; }
            .customers { display: flex; flex-wrap: wrap; gap: 20px; }
            .customer { min-width: 200px; line-height: 1.6; }
            table { width: 100%; margin-top: 12px; border-collapse: collapse; }
            th, td { padding: 10px 8px; border-bottom: 1px solid var(--brand-surface); text-align: left; }
            th { background: var(--brand-surface); font-size: 11px; text-transform: uppercase; }
            .amount { text-align: right; white-space: nowrap; }
            th.amount { text-align: right; }
            .totals { width: min(100%, 340px); margin: 20px 0 0 auto; }
            .total-row { display: flex; justify-content: space-between; gap: 20px; padding: 6px 0; }
            .grand-total { margin-top: 6px; padding-top: 12px; border-top: 2px solid var(--brand-info); font-size: 18px; font-weight: 700; }
            footer { margin-top: 36px; padding-top: 16px; border-top: 1px solid var(--brand-info); color: var(--brand-info); text-align: center; line-height: 1.6; }
            footer strong { display: block; margin-bottom: 4px; color: var(--brand-primary-dark); font-size: 15px; }
            footer .thanks { color: var(--brand-info); font-weight: 600; }
            @page { margin: 0; }
            @media print { body { padding: 12mm; } }
          </style>
        </head>
        <body>
          <header>
            <div class="brand">
              ${logoUrl ? `<img id="shop-logo" class="logo" src="${escapeHtml(logoUrl)}" alt="${shopName} logo" />` : ""}
              <div>
                <h1>${shopName}</h1>
                ${shopAddress ? `<p class="address">${shopAddress}</p>` : ""}
                ${shopGstNumber ? `<p class="address"><strong>GSTIN:</strong> ${shopGstNumber}</p>` : ""}
              </div>
            </div>
          </header>
          <div class="invoice-meta">
            <p>Invoice No: <strong>${escapeHtml(bill.invoice_no || "—")}</strong></p>
              ${bill.order_no ? `<p>Order ID: <strong>${escapeHtml(bill.order_no)}</strong></p>` : ""}
            <div class="invoice-meta-right">
              <p>Date: ${escapeHtml(date)}</p>
            </div>
          </div>
          <h2>Customer${billCustomers.length === 1 ? "" : "s"}</h2>
          <div class="customers">${customerDetails || "<p>No customer details</p>"}</div>
          <h2>Items</h2>
          <table>
            <thead><tr><th>S.No.</th><th>Item</th><th>Qty</th><th>Category</th><th class="amount">Amount</th></tr></thead>
            <tbody>${rows || '<tr><td colspan="5">No items</td></tr>'}</tbody>
          </table>
          <div class="totals">
            <div class="total-row"><span>Sub-Total</span><span>${currency(bill.sub_total)}</span></div>
            ${Number(bill.discount_amount) > 0 ? `<div class="total-row"><span>Discount</span><span>−${currency(bill.discount_amount)}</span></div>` : ""}
            <div class="total-row"><span>GST (${escapeHtml(Number(bill.gst_rate || 0))}%, ${escapeHtml(bill.tax_mode || "Tax Exclusive")})</span><span>${currency(bill.gst_amount)}</span></div>
            <div class="total-row grand-total"><span>Total</span><span>${currency(bill.total_amount)}</span></div>
          </div>
          <footer>
            ${footerMessage ? `<div class="thanks">${footerMessage}</div>` : ""}
          </footer>
        </body>
      </html>`);
      printWindow.document.close();
      printWindow.focus();
      const routedToPrinter = await printHtmlDocument(
        printWindow.document.documentElement.outerHTML,
        { context: "invoice", title: `Bill ${bill.invoice_no || ""}` }
      );
      if (routedToPrinter) {
        printWindow.close();
        return;
      }
      let printStarted = false;
      const startPrint = () => {
        if (printStarted || printWindow.closed) return;
        printStarted = true;
        printWindow.focus();
        printWindow.print();
      };
      const logo = printWindow.document.getElementById("shop-logo");
      if (!logo || logo.complete) startPrint();
      else {
        logo?.addEventListener("load", startPrint, { once: true });
        logo?.addEventListener("error", startPrint, { once: true });
        printWindow.setTimeout(startPrint, 1000);
      }
    } catch (error) {
      printWindow.close();
      console.error("Failed to open bill print dialog:", error);
      toast.error("Could not open the print dialog. Please try again.");
    }
  };

  const resetForm = () => {
    setEditingBillId(null);
    setTackOrderSourceId(null);
    setTackOrderSourceNo("");
    setTackOrderAdvanceAmount("0");
    setAdvancePaymentMethod("Other");
    setCashCollectedAmount("0");
    setCashCollectedManuallyEdited(false);
    setCashCollectionMethod("Cash");
    setCustomers([{ ...EMPTY_CUSTOMER }]);
    setProducts([]);
    setProductToAdd({ ...EMPTY_PRODUCT });
    setDiscountInput("");
    setGstRateInput("0");
    setTaxMode("Tax Exclusive");
  };

  const editBill = (bill) => {
    const billCustomers = decodeArray(bill.customers);
    const billProducts = decodeArray(bill.products);
    setEditingBillId(bill.id);
    setCustomers(billCustomers.length ? billCustomers : [{ ...EMPTY_CUSTOMER }]);
    setProducts(billProducts.map((product) => ({
      ...product,
      product_id: String(product.product_id || ""),
      color: String(product.color ?? product.variant_color ?? product.colorName ?? ""),
      size: String(product.size ?? product.variant_size ?? ""),
      quantity: Number(product.quantity) || 1
    })));
    setTackOrderSourceId(null);
    setTackOrderSourceNo("");
    setTackOrderAdvanceAmount("0");
    setAdvancePaymentMethod("Other");
    setCashCollectedAmount("0");
    setCashCollectedManuallyEdited(false);
    setCashCollectionMethod("Cash");
    setProductToAdd({ ...EMPTY_PRODUCT });
    setDiscountInput(Number(bill.discount_amount) ? String(bill.discount_amount) : "");
    setGstRateInput(String(Number(bill.gst_rate) || 0));
    setTaxMode(bill.tax_mode === "Tax Inclusive" ? "Tax Inclusive" : "Tax Exclusive");
    setShowForm(true);
  };

  const deleteBill = async (bill) => {
    if (Number(bill.payment_count) > 0 || Number(bill.paid_amount) > 0) {
      toast.error("This bill has payment history and cannot be deleted.");
      return;
    }
    if (!window.confirm(`Delete bill ${bill.invoice_no}? This cannot be undone.`)) return;
    try {
      await api.delete(`/billings/${bill.id}`);
      toast.success("Bill deleted.");
      await Promise.all([loadBills(), loadCatalogProducts()]);
    } catch (error) {
      console.error("Failed to delete bill:", error);
      toast.error(error.response?.data?.message || "Could not delete bill.");
    }
  };

  const updateRow = (setter, rows, index, field, value) => {
    setter(rows.map((row, rowIndex) => rowIndex === index ? { ...row, [field]: value } : row));
  };

  const changeProductQuantity = (index, amount) => {
    setProducts((rows) => rows.map((row, rowIndex) => {
      if (rowIndex !== index) return row;
      const currentQuantity = Number(row.quantity) || 1;
      return { ...row, quantity: Math.max(1, currentQuantity + amount) };
    }));
  };

  const updateBillingCustomer = (index, field, value) => {
    setCustomers((rows) => rows.map((row, rowIndex) => rowIndex === index
      ? { ...row, [field]: value, customer_id: "" }
      : row));
  };

  const lookupBillingCustomer = async (index, phone) => {
    const phoneDigits = String(phone || "").replace(/\D/g, "");
    if (phoneDigits.length < 7 || phoneDigits.length > 15) return;
    try {
      const { data } = await api.get("/billings/customer", { params: { phone: phoneDigits } });
      const savedCustomer = data?.customer;
      if (!savedCustomer) return;
      setCustomers((rows) => rows.map((row, rowIndex) => {
        if (rowIndex !== index || String(row.phone || "").replace(/\D/g, "") !== phoneDigits) return row;
        return {
          ...row,
          customer_id: savedCustomer.customer_id == null ? row.customer_id : String(savedCustomer.customer_id),
          name: savedCustomer.name || row.name,
          phone: savedCustomer.phone || row.phone,
          email: savedCustomer.email || row.email,
          address: savedCustomer.address || row.address,
          city: savedCustomer.city || row.city,
          district: savedCustomer.district || row.district,
          state: savedCustomer.state || row.state,
          pincode: savedCustomer.pincode || row.pincode
        };
      }));
      toast.success("Customer details filled from the address records.");
    } catch (error) {
      console.error("Failed to look up customer by phone:", error);
      toast.error(error.response?.data?.message || "Could not look up that customer.");
    }
  };

  const selectBillingCustomer = (index, customerId) => {
    if (!customerId) {
      setCustomers((rows) => rows.map((row, rowIndex) => rowIndex === index
        ? { ...row, customer_id: "" }
        : row));
      return;
    }
    const selected = registeredCustomers.find((item) => String(item.id) === customerId);
    if (!selected) {
      toast.error("That saved customer could not be found.");
      return;
    }
    setCustomers((rows) => rows.map((row, rowIndex) => rowIndex === index
      ? {
        customer_id: String(selected.id),
        name: selected.full_name || "",
        phone: selected.mobile || "",
        email: selected.email || "",
        address: selected.address || "",
        city: selected.city || "",
        district: selected.district || "",
        state: selected.state || "",
        pincode: selected.pincode || ""
      }
      : row));
  };

  const selectCatalogProduct = (productId) => {
    const selected = catalogProducts.find((item) => String(item.id) === productId);
    if (!selected) {
      setProductToAdd({ ...EMPTY_PRODUCT });
      return;
    }
    const price = Number(selected.final_selling_price) > 0
      ? Number(selected.final_selling_price)
      : Number(selected.offer_price) > 0
        ? Number(selected.offer_price)
        : Number(selected.mrp || 0);
    setProductToAdd({
      product_id: String(selected.id),
      product_name: selected.name,
      color: "",
      size: "",
      category: selected.category,
      quantity: 1,
      price
    });
  };

  const addSelectedProduct = () => {
    if (!productToAdd.product_id) {
      toast.error("Choose a catalog product before adding it.");
      return;
    }
    const selectedProduct = catalogProducts.find(
      (item) => String(item.id) === productToAdd.product_id
    );
    const variants = getProductVariants(selectedProduct);
    if (variants.length && !productToAdd.color) {
      toast.error("Choose a color for this product.");
      return;
    }
    const selectedVariant = variants.find(
      (variant) => variant.color === productToAdd.color || variant.colorName === productToAdd.color
    );
    const sizes = variants.length ? selectedVariant?.sizes || [] : getProductSizes(selectedProduct);
    if (sizes.length && !productToAdd.size) {
      toast.error("Choose a size for this product.");
      return;
    }
    setProducts((rows) => [...rows, productToAdd]);
    setProductToAdd({ ...EMPTY_PRODUCT });
  };

  const selectedProductForAdd = catalogProducts.find(
    (item) => String(item.id) === productToAdd.product_id
  );
  const variantsForAdd = getProductVariants(selectedProductForAdd);
  const selectedVariantForAdd = variantsForAdd.find(
    (variant) => variant.color === productToAdd.color || variant.colorName === productToAdd.color
  );
  const sizesForAdd = variantsForAdd.length
    ? selectedVariantForAdd?.sizes || []
    : getProductSizes(selectedProductForAdd);
  const canAddSelectedProduct = Boolean(productToAdd.product_id)
    && (!variantsForAdd.length || Boolean(productToAdd.color))
    && (!sizesForAdd.length || Boolean(productToAdd.size));

  const saveBill = async (event) => {
    event.preventDefault();
    if (products.length === 0) {
      toast.error("Add at least one product.");
      return;
    }
    if (products.some((product) => !product.product_id)) {
      toast.error("Select a catalog product for each product row.");
      return;
    }
    const advanceAmount = tackOrderSourceId ? Number(tackOrderAdvanceAmount) || 0 : 0;
    const cashCollected = parsedCashCollected;
    if (!Number.isFinite(cashCollected) || cashCollected < 0) {
      toast.error("Enter a valid non-negative cash collected amount.");
      return;
    }
    if (!validAdvanceAmount) {
      toast.error("Take order advance cannot exceed the bill total.");
      return;
    }
    if (advanceAmount + cashCollected > total) {
      toast.error("Take order advance and cash collected cannot exceed the bill total.");
      return;
    }
    if (!validDiscount) {
      toast.error("Discount cannot exceed the products subtotal.");
      return;
    }
    if (!validGst) {
      toast.error("Enter a valid GST percentage between 0 and 100.");
      return;
    }
    setSaving(true);
    try {
      const billingPayload = {
        customers,
        products: products.map((product) => ({
          product_id: Number(product.product_id),
          quantity: Number(product.quantity) || 1,
          color: product.color ?? product.variant_color ?? "",
          size: product.size ?? product.variant_size ?? ""
        })),
        ...(tackOrderSourceId ? { tack_order_id: tackOrderSourceId } : {}),
        ...(tackOrderSourceId && advanceAmount > 0
          ? { advance_amount: advanceAmount }
          : {}),
        ...(tackOrderSourceId && Number(tackOrderAdvanceAmount) > 0
          ? { advance_payment_method: advancePaymentMethod || "Other" }
          : {}),
        ...(!editingBillId ? {
          cash_collected_amount: cashCollected,
          cash_collection_method: cashCollectionMethod
        } : {}),
        exchanges: [],
        payment_type: "FULL_PAYMENT",
        discount_amount: discountAmount,
        gst_rate: gstRate,
        tax_mode: taxMode
      };
      if (editingBillId) {
        await api.put(`/billings/${editingBillId}`, billingPayload);
        toast.success("Bill updated.");
      } else {
        const { data } = await api.post("/billings", billingPayload);
        toast.success(data.already_exists
          ? "This take order already has a bill and is marked Completed."
          : `Bill created successfully. Order ID: ${data.order_id || data.order_no || data.id}`);
      }
      navigate("/admin/billings", { replace: true, state: null });
      resetForm();
      setShowForm(false);
      await Promise.all([loadBills(), loadCatalogProducts()]);
    } catch (error) {
      console.error("Failed to save bill:", error);
      toast.error(error.response?.data?.message || "Could not save bill.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="min-h-screen space-y-5 bg-[var(--brand-surface)]/70 py-1 text-[var(--brand-text)]">
      {!showForm ? (
        <>
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-5 text-[var(--brand-surface)] shadow-[0_14px_32px_rgba(var(--brand-primary-rgb), 0.18)] sm:px-7">
            <div>
              <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-surface)]/85">Payments &amp; invoices</p>
              <h1 className="mt-1 text-xl font-black tracking-tight sm:text-2xl">Billing overview</h1>
              <p className="mt-1 text-xs text-[var(--brand-surface)]/70 sm:text-sm">Review invoices, track collections, and manage customer payments.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                ref={billingBackupInputRef}
                type="file"
                accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                className="hidden"
                onChange={importBillingHistoryFile}
              />
              <button
                type="button"
                onClick={exportBillingHistoryFile}
                disabled={loading || exportingBillingHistory || importingBillingHistory || visibleBills.length === 0}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--brand-surface)]/30 bg-[var(--brand-surface)]/10 px-3.5 text-sm font-bold text-[var(--brand-surface)] transition hover:bg-[var(--brand-surface)]/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiDownload size={16} /> {exportingBillingHistory ? "Exporting..." : "Export XLSX"}
              </button>
              <button
                type="button"
                onClick={() => billingBackupInputRef.current?.click()}
                disabled={loading || exportingBillingHistory || importingBillingHistory}
                className="inline-flex h-11 items-center gap-2 rounded-xl border border-[var(--brand-surface)]/30 bg-[var(--brand-surface)]/10 px-3.5 text-sm font-bold text-[var(--brand-surface)] transition hover:bg-[var(--brand-surface)]/20 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FiUpload size={16} /> {importingBillingHistory ? "Importing..." : "Import XLSX"}
              </button>
              <button type="button" onClick={() => setShowForm(true)} className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand-surface)] px-4 text-sm font-bold text-[var(--brand-primary-dark)] shadow-sm transition hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]">
                <FiPlus size={18} /> New bill
              </button>
            </div>
          </header>

          <section aria-label="Billing overview" className="relative isolate space-y-5 overflow-hidden rounded-[28px] border border-[var(--brand-border)] bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-background)] to-[var(--brand-surface)] p-4 shadow-[0_16px_40px_rgba(var(--brand-text-rgb),0.06)] sm:p-6">
            <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 h-64 w-64 rounded-full bg-[var(--brand-primary)]/10 blur-3xl" />
            <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 -left-20 -z-10 h-64 w-64 rounded-full bg-[var(--brand-accent)]/10 blur-3xl" />
            <header className="flex flex-wrap items-center justify-between gap-3 px-1">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-surface)] shadow-md">
                  <FiActivity size={19} aria-hidden="true" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--brand-primary)]">Live billing overview</p>
                  <h2 className="mt-0.5 text-base font-extrabold text-[var(--brand-text)]">Billing at a glance</h2>
                </div>
              </div>
              <span className="inline-flex items-center gap-2 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/90 px-3 py-2 shadow-sm">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary-dark)] text-[11px] font-black text-[var(--brand-surface)]">03</span>
                <span className="text-[10px] font-bold text-[var(--brand-text)]">Key metrics</span>
              </span>
            </header>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-label="Billing totals">
            {[
              {
                label: "Total billed",
                value: totalBilled,
                detail: `${bills.length} invoice${bills.length === 1 ? "" : "s"} recorded`,
                icon: <FiDollarSign aria-hidden="true" />,
                gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
                glowColor: "#F472B6",
                accentColor: "#F9A8D4",
                borderColor: "rgba(249, 168, 212, 0.28)"
              },
              {
                label: "Today's billing",
                value: todayBilled,
                detail: "Invoices created today",
                icon: <FiCalendar aria-hidden="true" />,
                gradient: "linear-gradient(135deg, #047857 0%, #065F46 55%, #023B2B 100%)",
                glowColor: "#34D399",
                accentColor: "#6EE7B7",
                borderColor: "rgba(110, 231, 183, 0.28)"
              },
              {
                label: "Total collected",
                value: totalPaid,
                detail: "Payments recorded",
                icon: <FiCreditCard aria-hidden="true" />,
                gradient: "linear-gradient(135deg, #0F766E 0%, #115E59 55%, #083B38 100%)",
                glowColor: "#2DD4BF",
                accentColor: "#5EEAD4",
                borderColor: "rgba(94, 234, 212, 0.28)"
              },
            ].map((card) => (
              <article
                key={card.label}
                style={{ background: card.gradient, borderColor: card.borderColor }}
                className="group relative flex min-h-[188px] min-w-0 w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 text-left text-white shadow-[0_14px_30px_rgba(var(--brand-text-rgb),0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb),0.26)] sm:p-5"
              >
                <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                <div
                  aria-hidden="true"
                  style={{ background: `radial-gradient(circle, ${card.glowColor} 0%, transparent 70%)` }}
                  className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 opacity-35 blur-2xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-55"
                />
                <span aria-hidden="true" className="pointer-events-none absolute -bottom-3 -right-2 text-[74px] leading-none text-white/[0.08] transition-transform duration-500 group-hover:scale-110">
                  {card.icon}
                </span>
                <div className="relative z-10 flex min-w-0 w-full items-center justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/[0.15] text-lg text-white shadow-inner shadow-white/15 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
                      {card.icon}
                    </span>
                    <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.13em] text-white/90">{card.label}</p>
                  </div>
                  <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.12] text-white/90 backdrop-blur-sm"><FiChevronRight /></span>
                </div>
                <div className="relative z-10 mt-5 min-w-0 w-full">
                  <p className="truncate text-[32px] font-black leading-none tracking-tight text-white tabular-nums drop-shadow-sm" title={loading ? undefined : currency(card.value)}>
                    {loading ? "—" : compactCurrency(card.value)}
                  </p>
                  <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                    <span style={{ backgroundColor: card.accentColor }} className="h-1.5 w-1.5 shrink-0 rounded-full" />
                    <span className="truncate">{loading ? "Loading billing totals" : card.detail}</span>
                  </div>
                </div>
                <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
                  <span className="flex items-center gap-1.5"><FiActivity size={10} aria-hidden="true" /> Summary from current invoices</span>
                  <span style={{ color: card.accentColor }} className="font-bold">Billing</span>
                </div>
              </article>
            ))}
            </div>
          </section>
          <section aria-label="Search and filter bills" className="flex flex-wrap items-center gap-3 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 shadow-sm sm:p-4">
            <div className="relative min-w-[220px] flex-1 sm:max-w-[480px]">
              <FiSearch aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
              <input
                type="search"
                value={billSearch}
                onChange={(event) => { setBillSearch(event.target.value); setBillPage(1); }}
                placeholder="Search bills by invoice, customer, phone..."
                aria-label="Search bills"
                className="h-[52px] w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/70 pl-11 pr-11 text-sm text-[var(--brand-text)] outline-none placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-primary-dark)] focus:ring-2 focus:ring-[var(--brand-primary)]"
              />
              {billSearch && (
                <button type="button" onClick={() => { setBillSearch(""); setBillPage(1); }} aria-label="Clear bill search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-[var(--brand-muted)] transition hover:bg-[var(--brand-border)] hover:text-[var(--brand-text)]">
                  <FiX size={16} />
                </button>
              )}
            </div>
            <div className="ml-auto flex flex-wrap items-center justify-end gap-3">
              <DateRangeFilter onApply={(range) => { setDateRange(range); setBillPage(1); }} controlClassName="h-[52px] min-w-[190px] px-4" />
              <div role="group" aria-label="Bill view" className="flex h-[52px] items-center rounded-xl bg-[var(--brand-surface)] p-1">
                <button
                  type="button"
                  onClick={() => setBillView("list")}
                  aria-label="Show bills as a list"
                  aria-pressed={billView === "list"}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg transition ${billView === "list" ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)]"}`}
                >
                  <FiList size={19} />
                </button>
                <button
                  type="button"
                  onClick={() => setBillView("grid")}
                  aria-label="Show bills as cards"
                  aria-pressed={billView === "grid"}
                  className={`flex h-10 w-10 items-center justify-center rounded-lg transition ${billView === "grid" ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)]"}`}
                >
                  <FiGrid size={18} />
                </button>
              </div>
            </div>
          </section>
          <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-sm">
            {billView === "list" ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[1100px] text-left">
                <thead className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)] text-[10px] uppercase tracking-[0.12em] text-[var(--brand-surface)]">
                  <tr>
                    <th className="px-4 py-4 font-extrabold">S.No.</th>
                    <th className="px-4 py-4 font-extrabold">Invoice</th>
                    <th className="px-4 py-4 font-extrabold">Customer(s)</th>
                    <th className="px-4 py-4 font-extrabold">Items</th>
                    <th className="px-4 py-4 font-extrabold">Date</th>
                    <th className="px-4 py-4 text-right font-extrabold">Total</th>
                    <th className="px-4 py-4 text-right font-extrabold">Paid</th>
                    <th className="px-4 py-4 text-right font-extrabold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--brand-surface)]">
                  {loading ? (
                    Array.from({ length: 5 }, (_, index) => (
                      <tr key={`bill-loading-${index}`} aria-hidden="true">
                        {Array.from({ length: 7 }, (_, cellIndex) => (
                          <td key={cellIndex} className="px-4 py-5"><div className="h-4 animate-pulse rounded bg-[var(--brand-surface)]" /></td>
                        ))}
                      </tr>
                    ))
                  ) : visibleBills.length === 0 ? (
                    <tr><td colSpan="7" className="px-4 py-16 text-center">
                      <div className="mx-auto flex max-w-sm flex-col items-center">
                        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)] text-[var(--brand-surface)]"><FiFileText size={22} aria-hidden="true" /></span>
                        <p className="mt-3 text-sm font-bold text-[var(--brand-text)]">{bills.length === 0 ? "No bills yet" : "No matching bills"}</p>
                        <p className="mt-1 text-xs text-[var(--brand-muted)]">{bills.length === 0 ? "Create your first invoice to see it here." : "Try another search."}</p>
                      </div>
                    </td></tr>
                  ) : pageBills.map((bill, index) => {
                    const billCustomers = decodeArray(bill.customers);
                    const billProducts = decodeArray(bill.products);
                    return (
                      <tr key={bill.id} className="group text-sm transition-colors hover:bg-[var(--brand-primary)]/10">
                        <td className="px-4 py-4 text-xs font-semibold text-[var(--brand-muted)]">{(displayBillPage - 1) * BILL_PAGE_SIZE + index + 1}</td>
                        <td className="px-4 py-4">
                          <p className="font-bold text-[var(--brand-primary-dark)]">{bill.invoice_no}</p>
                          {bill.order_no && <p className="mt-1 text-[10px] font-semibold text-[var(--brand-muted)]">Order ID: {bill.order_no}</p>}
                          {bill.source_tack_order_id && <span className="mt-1 inline-flex rounded-full bg-[var(--brand-primary)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-surface)]">Take order</span>}
                        </td>
                        <td className="px-4 py-4 text-[var(--brand-text)]">
                          <p className="font-semibold">{billCustomers.map((customer) => customer.name).join(", ") || "—"}</p>
                          {billCustomers[0]?.phone && <p className="mt-0.5 text-xs text-[var(--brand-muted)]">{billCustomers[0].phone}</p>}
                        </td>
                        <td className="px-4 py-4 text-[var(--brand-text)]">{billProducts.length} item{billProducts.length === 1 ? "" : "s"}</td>
                        <td className="px-4 py-4 text-xs text-[var(--brand-muted)]">{bill.created_at ? new Date(bill.created_at).toLocaleDateString("en-IN") : "—"}</td>
                        <td className="px-4 py-4 text-right font-extrabold text-[var(--brand-text)]">{currency(bill.total_amount)}</td>
                        <td className="px-4 py-4 text-right">
                          <span className="block font-bold text-[var(--brand-primary)]">{currency(bill.paid_amount)}</span>
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex justify-end gap-0.5">
                            <button type="button" onClick={() => setViewingBill(bill)} className="rounded-md p-2 text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]" aria-label={`View bill ${bill.invoice_no}`} title="View"><FiEye /></button>
                            <button type="button" onClick={() => printBill(bill)} className="rounded-md p-2 text-[var(--brand-primary-dark)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]" aria-label={`Print bill ${bill.invoice_no}`} title="Print"><FiPrinter /></button>
                            {Number(bill.paid_amount) === 0 && <button type="button" onClick={() => editBill(bill)} className="rounded-md p-2 text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]" aria-label={`Edit bill ${bill.invoice_no}`} title="Edit"><FiEdit2 /></button>}
                            <button type="button" onClick={() => deleteBill(bill)} disabled={Number(bill.payment_count) > 0 || Number(bill.paid_amount) > 0} className="rounded-md p-2 text-[var(--brand-danger)] hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40" aria-label={Number(bill.payment_count) > 0 || Number(bill.paid_amount) > 0 ? `Cannot delete ${bill.invoice_no}; payment history exists` : `Delete bill ${bill.invoice_no}`} title={Number(bill.payment_count) > 0 || Number(bill.paid_amount) > 0 ? "Payment history is preserved; this bill cannot be deleted" : "Delete"}><FiTrash2 /></button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            ) : (
              <div className="grid gap-4 p-4 sm:grid-cols-2 xl:grid-cols-3">
                {loading ? (
                  [1, 2, 3].map((item) => <div key={item} aria-hidden="true" className="h-56 animate-pulse rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]" />)
                ) : visibleBills.length === 0 ? (
                  <div className="col-span-full rounded-2xl border border-dashed border-[var(--brand-border)] px-6 py-14 text-center">
                    <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)] text-[var(--brand-surface)]"><FiFileText size={22} aria-hidden="true" /></span>
                    <p className="mt-3 text-sm font-bold text-[var(--brand-text)]">{bills.length === 0 ? "No bills yet" : "No matching bills"}</p>
                    <p className="mt-1 text-xs text-[var(--brand-muted)]">{bills.length === 0 ? "Create your first invoice to see it here." : "Try another search."}</p>
                  </div>
                ) : pageBills.map((bill, index) => {
                  const billCustomers = decodeArray(bill.customers);
                  const billProducts = decodeArray(bill.products);
                  return (
                    <article key={bill.id} className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                      <header className="flex items-start justify-between gap-3 border-b border-[var(--brand-primary)] bg-[var(--brand-surface)] p-4">
                        <div className="min-w-0">
                          <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-primary)]">Invoice #{(displayBillPage - 1) * BILL_PAGE_SIZE + index + 1}</p>
                          <h2 className="mt-1 truncate text-sm font-black text-[var(--brand-text)]" title={bill.invoice_no}>{bill.invoice_no}</h2>
                          {bill.order_no && <p className="mt-1 truncate text-[10px] font-semibold text-[var(--brand-muted)]">Order ID: {bill.order_no}</p>}
                        </div>
                      </header>
                      <div className="space-y-4 p-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Customer</p>
                            <p className="mt-1 truncate text-sm font-bold text-[var(--brand-text)]">{billCustomers.map((customer) => customer.name).join(", ") || "No customer name"}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Total</p>
                            <p className="mt-1 text-lg font-black text-[var(--brand-text)]">{currency(bill.total_amount)}</p>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 rounded-xl bg-[var(--brand-surface)] p-3">
                          <div>
                            <p className="text-[10px] font-semibold text-[var(--brand-muted)]">Items</p>
                            <p className="mt-1 text-xs font-bold text-[var(--brand-text)]">{billProducts.length} item{billProducts.length === 1 ? "" : "s"}</p>
                          </div>
                          <div>
                            <p className="text-[10px] font-semibold text-[var(--brand-muted)]">Date</p>
                            <p className="mt-1 text-xs font-bold text-[var(--brand-text)]">{bill.created_at ? new Date(bill.created_at).toLocaleDateString("en-IN") : "—"}</p>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0 text-xs">
                            <p className="font-bold text-[var(--brand-primary)]">Paid {currency(bill.paid_amount)}</p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1 border-l border-[var(--brand-surface)] pl-2">
                            <button type="button" onClick={() => setViewingBill(bill)} className="rounded-lg p-2 text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]" aria-label={`View bill ${bill.invoice_no}`} title="View"><FiEye /></button>
                            <button type="button" onClick={() => printBill(bill)} className="rounded-lg p-2 text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]" aria-label={`Print bill ${bill.invoice_no}`} title="Print"><FiPrinter /></button>
                            {Number(bill.paid_amount) === 0 && <button type="button" onClick={() => editBill(bill)} className="rounded-lg p-2 text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]" aria-label={`Edit bill ${bill.invoice_no}`} title="Edit"><FiEdit2 /></button>}
                            <button type="button" onClick={() => deleteBill(bill)} disabled={Number(bill.payment_count) > 0 || Number(bill.paid_amount) > 0} className="rounded-lg p-2 text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40" aria-label={Number(bill.payment_count) > 0 || Number(bill.paid_amount) > 0 ? `Cannot delete ${bill.invoice_no}; payment history exists` : `Delete bill ${bill.invoice_no}`} title={Number(bill.payment_count) > 0 || Number(bill.paid_amount) > 0 ? "Payment history is preserved; this bill cannot be deleted" : "Delete"}><FiTrash2 /></button>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
            {!loading && visibleBills.length > 0 && (
              <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--brand-surface)] px-5 py-3.5 sm:px-6">
                <p className="text-xs font-medium text-[var(--brand-muted)]">
                  Showing {(displayBillPage - 1) * BILL_PAGE_SIZE + 1}–{Math.min(displayBillPage * BILL_PAGE_SIZE, visibleBills.length)} of {visibleBills.length} invoices
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setBillPage((page) => Math.max(1, Math.min(page, billPageCount) - 1))}
                    disabled={displayBillPage <= 1}
                    className="rounded-lg border border-[var(--brand-border)] px-3 py-2 text-xs font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="px-2 text-xs font-bold text-[var(--brand-text)]">Page {displayBillPage} of {billPageCount}</span>
                  <button
                    type="button"
                    onClick={() => setBillPage((page) => Math.min(billPageCount, Math.min(page, billPageCount) + 1))}
                    disabled={displayBillPage >= billPageCount}
                    className="rounded-lg border border-[var(--brand-border)] px-3 py-2 text-xs font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </footer>
            )}
          </section>
        </>
      ) : (
        <form onSubmit={saveBill} className="space-y-5">
          <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-5 text-[var(--brand-surface)] shadow-[0_14px_32px_rgba(var(--brand-primary-rgb), 0.18)] sm:px-7">
            <div className="flex min-w-0 items-center gap-4">
              <button type="button" onClick={() => { setShowForm(false); resetForm(); }} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 text-[var(--brand-surface)] transition hover:bg-[var(--brand-surface)]/20" aria-label="Back to bills"><FiArrowLeft size={19} /></button>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-surface)]/85">Billing workspace</p>
                <h1 className="mt-1 truncate text-xl font-black tracking-tight sm:text-2xl">{editingBillId ? "Edit bill" : "Create a new bill"}</h1>
                <p className="mt-1 text-xs text-[var(--brand-surface)]/70 sm:text-sm">Add customer and product details, then review the invoice total.</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 px-3 py-2 text-xs font-bold text-[var(--brand-surface)]">
              <FiFileText aria-hidden="true" />
              {tackOrderSourceId ? `Take order ${tackOrderSourceNo}` : editingBillId ? "Editing invoice" : "New invoice"}
            </span>
          </header>
          {tackOrderSourceId && (
            <div role="status" className="flex items-start gap-3 rounded-2xl border border-[var(--brand-primary)] bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 py-4 text-sm text-[var(--brand-surface)] shadow-sm">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-surface)]"><FiCheckCircle aria-hidden="true" /></span>
              <div>
                <p className="font-bold">Prefilled from Take Order {tackOrderSourceNo}</p>
                <p className="mt-1 text-xs leading-relaxed text-[var(--brand-surface)]/90">
                  Review the details before saving.
                  {Number(tackOrderAdvanceAmount) > 0 && ` Its ${currency(tackOrderAdvanceAmount)} advance will be recorded as a payment.`}
                </p>
              </div>
            </div>
          )}

          <div className="grid items-start gap-5 lg:grid-cols-2">
            <section className="space-y-4 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-surface)]"><FiUser size={20} aria-hidden="true" /></span>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-primary)]">Step 1 · Customer</p>
                  <h2 className="mt-0.5 text-base font-extrabold text-[var(--brand-text)]">Customer details</h2>
                  <p className="mt-0.5 text-xs text-[var(--brand-muted)]">Add everyone associated with this invoice.</p>
                </div>
              </div>
              {customers.map((customer, index) => (
                <div key={`customer-${index}`} className="space-y-3 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/60 p-4">
                  {customers.length > 1 && <div className="flex justify-end"><button type="button" onClick={() => setCustomers((rows) => rows.filter((_, rowIndex) => rowIndex !== index))} className="text-[var(--brand-danger)]" aria-label={`Remove customer ${index + 1}`}><FiTrash2 /></button></div>}
                  <label className={labelClass}>
                    Saved customer (optional)
                    <CustomSelect
                      className={inputClass}
                      value={customer.customer_id || ""}
                      onChange={(event) => selectBillingCustomer(index, event.target.value)}
                      disabled={registeredCustomersLoading}
                    >
                      <option value="">{registeredCustomersLoading ? "Loading saved customers..." : "Manual entry / choose later"}</option>
                      {registeredCustomers.map((registeredCustomer) => (
                        <option key={registeredCustomer.id} value={String(registeredCustomer.id)}>
                          {registeredCustomer.full_name} · {registeredCustomer.mobile}
                        </option>
                      ))}
                    </CustomSelect>
                  </label>
                  <div className="grid gap-3 md:grid-cols-2">
                    <TextField label="Customer Name" value={customer.name} onChange={(value) => updateBillingCustomer(index, "name", value)} required placeholder="Enter customer name" />
                    <TextField label="Phone Number" value={customer.phone} onChange={(value) => updateBillingCustomer(index, "phone", value)} onBlur={() => lookupBillingCustomer(index, customer.phone)} type="tel" required placeholder="Enter phone number" />
                    <TextField label="Email Address" value={customer.email} onChange={(value) => updateBillingCustomer(index, "email", value)} type="email" placeholder="Enter email address" />
                    <TextField label="City" value={customer.city} onChange={(value) => updateBillingCustomer(index, "city", value)} placeholder="Enter city" />
                    <TextField label="District" value={customer.district} onChange={(value) => updateBillingCustomer(index, "district", value)} placeholder="Enter district" />
                    <TextField label="State" value={customer.state} onChange={(value) => updateBillingCustomer(index, "state", value)} placeholder="Enter state" />
                    <TextField label="Pincode" value={customer.pincode} onChange={(value) => updateBillingCustomer(index, "pincode", value)} placeholder="Enter pincode" />
                    <label className={labelClass}>
                      Street Address
                      <textarea
                        className={`${inputClass} min-h-20`}
                        value={customer.address}
                        onChange={(event) => updateBillingCustomer(index, "address", event.target.value)}
                        rows="2"
                        maxLength={500}
                        placeholder="Enter customer address"
                      />
                    </label>
                  </div>
                </div>
              ))}
            </section>

            <div className="space-y-4">
              {!tackOrderSourceId && <section className="flex min-h-[300px] flex-col space-y-4 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-surface)]"><FiPlus size={20} aria-hidden="true" /></span>
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-primary)]">Step 2 · Products</p>
                    <h2 className="mt-0.5 text-base font-extrabold text-[var(--brand-text)]">Add a product</h2>
                    <p className="mt-0.5 text-xs text-[var(--brand-muted)]">Choose a catalog product, then add it to this bill.</p>
                  </div>
                </div>
                <CatalogProductFields
                  product={productToAdd}
                  catalogProducts={catalogProducts}
                  loading={catalogLoading}
                  selectionId="new"
                  onSelect={selectCatalogProduct}
                  onColorChange={(color) => setProductToAdd((current) => ({ ...current, color, size: "" }))}
                  onSizeChange={(size) => setProductToAdd((current) => ({ ...current, size }))}
                />
                <div className="mt-auto flex justify-end">
                  <button type="button" onClick={addSelectedProduct} disabled={!canAddSelectedProduct} className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-50">
                    <FiPlus /> Add Product
                  </button>
                </div>
              </section>}

            </div>
          </div>

          <section className="w-full space-y-4 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-accent)] text-[var(--brand-surface)]"><FiBox size={20} aria-hidden="true" /></span>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-accent)]">Invoice items</p>
                  <h2 className="mt-0.5 text-base font-extrabold text-[var(--brand-text)]">Products in bill</h2>
                  <p className="mt-0.5 text-xs text-[var(--brand-muted)]">{tackOrderSourceId ? "Product quantities are taken from the saved take order." : "Products you add will appear in this table."}</p>
                </div>
              </div>
              <span className="shrink-0 rounded-full bg-[var(--brand-surface)] px-3 py-1.5 text-xs font-bold text-[var(--brand-text)]">{products.length} {products.length === 1 ? "item" : "items"}</span>
            </div>
            {products.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)]/70 px-4 py-8 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--brand-surface)] text-[var(--brand-muted)] shadow-sm"><FiBox size={21} aria-hidden="true" /></span>
                <p className="mt-3 text-sm font-bold text-[var(--brand-text)]">Your bill is waiting for products</p>
                <p className="mt-1 text-xs text-[var(--brand-muted)]">{tackOrderSourceId ? "No products were found in the linked Take Order." : "Select a catalog product above to get started."}</p>
              </div>
            ) : (
              <div className="w-full overflow-x-auto rounded-lg border border-[var(--brand-border)]">
                <table className="w-full min-w-[720px] border-collapse text-left">
                  <thead className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)] text-xs uppercase tracking-wide text-[var(--brand-surface)]">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Product</th>
                      <th className="px-4 py-3 font-semibold">Category</th>
                      <th className="px-4 py-3 text-right font-semibold">Qty</th>
                      <th className="px-4 py-3 text-right font-semibold">Unit Price</th>
                      <th className="px-4 py-3 text-right font-semibold">Total</th>
                      {!tackOrderSourceId && <th className="px-4 py-3 text-right font-semibold">Action</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--brand-surface)]">
                    {products.map((savedProduct, index) => {
                      const product = getProductWithCatalogDetails(savedProduct);
                      const productImage = getProductImage(product);
                      return (
                      <tr key={`${product.product_id}-${index}`} className="transition-colors hover:bg-[var(--brand-primary)]/10">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-border)]">
                              <FiImage size={18} aria-hidden="true" />
                              {productImage && (
                                <img
                                  src={productImage}
                                  alt={product.product_name || "Product"}
                                  className="absolute inset-0 h-full w-full object-cover"
                                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                                />
                              )}
                            </div>
                            <span className="text-sm font-medium text-[var(--brand-text)]">
                              {product.product_name}
                              {(product.colorName || product.color || product.size) && (
                                <span className="mt-1 block text-xs font-medium text-[var(--brand-text)]">
                                  {[product.colorName || product.color ? `Color: ${product.colorName || product.color}` : "", product.size ? `Size: ${product.size}` : ""].filter(Boolean).join(" · ")}
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-4 py-3 text-sm text-[var(--brand-text)]">{product.category || "—"}</td>
                        <td className="px-4 py-3 text-right text-sm text-[var(--brand-text)]">
                          {tackOrderSourceId ? (
                            Number(product.quantity) || 1
                          ) : (
                            <div className="inline-flex items-center gap-2 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1" role="group" aria-label={`Quantity for ${product.product_name}`}>
                              <button
                                type="button"
                                onClick={() => changeProductQuantity(index, -1)}
                                disabled={(Number(product.quantity) || 1) <= 1}
                                aria-label={`Decrease quantity for ${product.product_name}`}
                                className="grid h-8 w-8 place-items-center rounded-md text-[var(--brand-text)] transition hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"
                              >
                                <FiMinus size={14} />
                              </button>
                              <span className="min-w-6 text-center font-semibold" aria-live="polite">
                                {Number(product.quantity) || 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => changeProductQuantity(index, 1)}
                                aria-label={`Increase quantity for ${product.product_name}`}
                                className="grid h-8 w-8 place-items-center rounded-md text-[var(--brand-text)] transition hover:bg-[var(--brand-primary)]"
                              >
                                <FiPlus size={14} />
                              </button>
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3 text-sm font-semibold text-[var(--brand-text)]">{currency(product.price)}</td>
                        <td className="px-4 py-3 text-right text-sm font-semibold text-[var(--brand-text)]">{currency((Number(product.price) || 0) * (Number(product.quantity) || 1))}</td>
                        {!tackOrderSourceId && <td className="px-4 py-3 text-right">
                          <button type="button" onClick={() => setProducts((rows) => rows.filter((_, rowIndex) => rowIndex !== index))} className="rounded-md p-2 text-[var(--brand-danger)] hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)]" aria-label={`Remove product ${index + 1}`}><FiTrash2 /></button>
                        </td>}
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(340px,0.9fr)]">
          <section className="space-y-4 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-surface)]"><FiCreditCard size={20} aria-hidden="true" /></span>
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-primary)]">Step 3 · Payment</p>
                <h2 className="mt-0.5 text-base font-extrabold text-[var(--brand-text)]">Payment method</h2>
                <p className="mt-0.5 text-xs text-[var(--brand-muted)]">Choose how this invoice is settled. GST is set in the bill summary.</p>
              </div>
            </div>
            {tackOrderSourceId && Number(tackOrderAdvanceAmount) > 0 && (
              <label className={labelClass}>
                Take Order Advance Payment Method
                <CustomSelect
                  className={inputClass}
                  value={advancePaymentMethod || "Other"}
                  onChange={(event) => setAdvancePaymentMethod(event.target.value)}
                >
                  {PAYMENT_METHOD_OPTIONS.map((method) => <option key={method} value={method}>{method}</option>)}
                </CustomSelect>
                <span className="mt-1 block text-xs font-normal text-[var(--brand-muted)]">The Take Order doesn’t store a payment method, so this defaults to Other.</span>
              </label>
            )}
            {!editingBillId && (
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={labelClass}>
                  Amount collected now (₹)
                  <input
                    className={inputClass}
                    type="number"
                    min="0"
                    max={maxCashCollected}
                    step="0.01"
                    value={effectiveCashCollectedAmount}
                    onFocus={(event) => {
                      if (!cashCollectedManuallyEdited) event.currentTarget.select();
                    }}
                    onChange={(event) => {
                      setCashCollectedAmount(event.target.value);
                      setCashCollectedManuallyEdited(true);
                    }}
                    aria-invalid={!validCashCollected}
                  />
                  <span className="mt-1 block text-xs font-normal text-[var(--brand-muted)]">Prefilled with the remaining balance; enter the actual amount received (0 if none).</span>
                </label>
                <label className={labelClass}>
                  Payment method
                  <CustomSelect
                    className={inputClass}
                    value={cashCollectionMethod}
                    onChange={(event) => setCashCollectionMethod(event.target.value)}
                  >
                    {PAYMENT_METHOD_OPTIONS.map((method) => <option key={method} value={method}>{method}</option>)}
                  </CustomSelect>
                </label>
                {!validCashCollected && <p className="text-xs font-semibold text-[var(--brand-danger)] sm:col-span-2">Collected amount cannot exceed the remaining bill balance.</p>}
              </div>
            )}
          </section>

          <section className="w-full overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-md xl:sticky xl:top-5">
            <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-4 text-[var(--brand-surface)]">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[var(--brand-surface)]/85">Final review</p>
                <h2 className="mt-0.5 text-base font-extrabold">Bill summary</h2>
              </div>
              <FiFileText size={21} aria-hidden="true" className="text-[var(--brand-surface)]" />
            </div>
            <div className="space-y-3 p-5">
            <div className="flex justify-between text-sm text-[var(--brand-text)]"><span>Sub-Total</span><span>{currency(subtotal)}</span></div>
            <label className="flex items-center justify-between gap-4 text-sm font-medium text-[var(--brand-text)]">
              Discount (₹)
              <input
                className={`${inputClass} mt-0 max-w-40 text-right`}
                type="number"
                min="0"
                max={subtotal}
                step="0.01"
                value={discountInput}
                onChange={(event) => setDiscountInput(event.target.value)}
                placeholder="0.00"
                aria-invalid={!validDiscount}
              />
            </label>
            <div className="flex justify-between text-sm text-[var(--brand-primary)]">
              <span>Discount applied</span>
              <span>{validDiscount ? `−${currency(discountAmount)}` : "—"}</span>
            </div>
            {!validDiscount && <p className="text-xs font-semibold text-[var(--brand-danger)]">Discount cannot exceed the products subtotal.</p>}
            <div className="grid gap-3 rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)]/60 p-3 sm:grid-cols-2">
              <label htmlFor="bill-gst-rate" className={labelClass}>
                GST percentage
                <span className="relative mt-1 block">
                  <input
                    id="bill-gst-rate"
                    className={`${inputClass} pr-9`}
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={gstRateInput}
                    onChange={(event) => setGstRateInput(event.target.value)}
                    placeholder="0"
                    aria-invalid={!validGst}
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-bold text-[var(--brand-muted)]">%</span>
                </span>
              </label>
              <label className={labelClass}>
                Tax mode
                <CustomSelect
                  className={inputClass}
                  value={taxMode}
                  onChange={(event) => setTaxMode(event.target.value)}
                >
                  <option>Tax Exclusive</option>
                  <option>Tax Inclusive</option>
                </CustomSelect>
              </label>
              {!validGst && <p className="text-xs font-semibold text-[var(--brand-danger)] sm:col-span-2">Enter a GST percentage between 0 and 100.</p>}
            </div>
            <div className="flex justify-between text-sm text-[var(--brand-text)]">
              <span>GST ({gstRate}%, {taxMode})</span>
              <span>{validGst && validDiscount ? currency(gst) : "—"}</span>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 py-4 text-[var(--brand-surface)] ring-1 ring-[var(--brand-primary)]">
              <div><p className="text-xs font-bold uppercase tracking-wide">Total bill</p><p className="mt-1 text-[11px] text-[var(--brand-surface)]/80">Including applicable taxes</p></div>
              <span className="text-xl font-black tracking-tight">{validDiscount && validGst ? currency(total) : "—"}</span>
            </div>
            {tackOrderSourceId && Number(tackOrderAdvanceAmount) > 0 && (
              <div className="flex justify-between text-sm text-[var(--brand-primary)]"><span>Advance Paid</span><span>−{currency(tackOrderAdvanceAmount)}</span></div>
            )}
            {!editingBillId && <>
              <div className="flex justify-between text-sm text-[var(--brand-primary)]"><span>Cash collected now</span><span>{currency(parsedCashCollected || 0)}</span></div>
            </>}
            </div>
          </section>
          </div>
          <footer className="flex flex-col-reverse items-stretch justify-between gap-3 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 shadow-sm sm:flex-row sm:items-center sm:px-5">
            <p className="text-center text-xs text-[var(--brand-muted)] sm:text-left">Please review customer, item, tax, and payment details before saving.</p>
            <button type="submit" disabled={saving || !validGst || !validDiscount || !validAdvanceAmount || !validCashCollected} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 py-3 text-sm font-extrabold text-[var(--brand-surface)] shadow-sm transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"><FiSave />{saving ? (editingBillId ? "Updating Bill..." : "Saving Bill...") : (editingBillId ? "Update Bill" : "Save Bill")}</button>
          </footer>
        </form>
      )}
      {viewingBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--brand-text)]/50 p-4" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setViewingBill(null);
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="bill-view-title" className="max-h-[90vh] w-full max-w-3xl space-y-5 overflow-y-auto rounded-2xl bg-[var(--brand-surface)] p-6 shadow-2xl">
            <header className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--brand-muted)]">Bill Details</p>
                <h2 id="bill-view-title" className="mt-1 text-xl font-extrabold text-[var(--brand-text)]">{viewingBill.invoice_no}</h2>
              </div>
              <button type="button" onClick={() => setViewingBill(null)} className="rounded-lg p-2 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)]" aria-label="Close bill details"><FiX /></button>
            </header>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-lg bg-[var(--brand-surface)] p-4">
                <h3 className="mb-2 text-sm font-bold text-[var(--brand-text)]">Customer(s)</h3>
                {decodeArray(viewingBill.customers).map((customer, index) => (
                  <div key={`${customer.email || customer.name}-${index}`} className="mb-3 text-sm text-[var(--brand-text)] last:mb-0">
                    <p className="font-semibold text-[var(--brand-text)]">{customer.name}</p>
                    {customer.phone && <p>{customer.phone}</p>}
                    {customer.email && <p>{customer.email}</p>}
                    {formatCustomerAddress(customer) && <p>{formatCustomerAddress(customer)}</p>}
                  </div>
                ))}
              </div>
              <div className="rounded-lg bg-[var(--brand-surface)] p-4 text-sm text-[var(--brand-text)]">
                <h3 className="mb-2 font-bold text-[var(--brand-text)]">Bill Information</h3>
                <p>Date: {viewingBill.created_at ? new Date(viewingBill.created_at).toLocaleDateString("en-IN") : "—"}</p>
              </div>
            </div>
            <div className="overflow-x-auto rounded-lg border border-[var(--brand-border)]">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead className="bg-[var(--brand-surface)] text-xs uppercase text-[var(--brand-muted)]">
                  <tr>
                    <th className="px-3 py-2">S.No.</th>
                    <th className="px-3 py-2">Item</th>
                    <th className="px-3 py-2 text-right">Qty</th>
                    <th className="px-3 py-2">Category</th>
                    <th className="px-3 py-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--brand-surface)]">
                  {decodeArray(viewingBill.products).map((savedProduct, index) => {
                    const product = getProductWithCatalogDetails(savedProduct);
                    const productImage = getProductImage(product);
                    return (
                      <tr key={`view-product-${index}`}>
                        <td className="px-3 py-2 text-[var(--brand-muted)]">{index + 1}</td>
                        <td className="px-3 py-2">
                          <div className="flex items-center gap-2">
                            <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-border)]">
                              <FiImage size={16} aria-hidden="true" />
                              {productImage && (
                                <img
                                  src={productImage}
                                  alt={product.product_name || "Product"}
                                  className="absolute inset-0 h-full w-full object-cover"
                                  onError={(event) => { event.currentTarget.style.display = "none"; }}
                                />
                              )}
                            </div>
                            <span>
                              {product.product_name}
                              {(product.colorName || product.color || product.size) && (
                                <span className="mt-1 block text-xs text-[var(--brand-muted)]">
                                  {[product.colorName || product.color ? `Color: ${product.colorName || product.color}` : "", product.size ? `Size: ${product.size}` : ""].filter(Boolean).join(" · ")}
                                </span>
                              )}
                            </span>
                          </div>
                        </td>
                        <td className="px-3 py-2 text-right">{Number(product.quantity) || 1}</td>
                        <td className="px-3 py-2">{product.category || "—"}</td>
                        <td className="px-3 py-2 text-right">{currency((Number(product.price) || 0) * (Number(product.quantity) || 1))}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="ml-auto max-w-sm space-y-2 text-sm">
              <div className="flex justify-between text-[var(--brand-text)]"><span>Sub-Total</span><span>{currency(viewingBill.sub_total)}</span></div>
              {Number(viewingBill.discount_amount) > 0 && <div className="flex justify-between text-[var(--brand-primary)]"><span>Discount</span><span>−{currency(viewingBill.discount_amount)}</span></div>}
              <div className="flex justify-between text-[var(--brand-text)]"><span>GST ({Number(viewingBill.gst_rate || 0)}%, {viewingBill.tax_mode || "Tax Exclusive"})</span><span>{currency(viewingBill.gst_amount)}</span></div>
              <div className="flex justify-between border-t border-[var(--brand-border)] pt-2 text-lg font-extrabold text-[var(--brand-text)]"><span>Total</span><span>{currency(viewingBill.total_amount)}</span></div>
              <div className="flex justify-between text-[var(--brand-primary)]"><span>Paid</span><span>{currency(viewingBill.paid_amount)}</span></div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
