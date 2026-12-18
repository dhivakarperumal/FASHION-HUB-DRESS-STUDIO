import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import CustomSelect from "../../Components/CustomSelect.jsx";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  ArcElement,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  Tooltip,
} from "chart.js";
import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  BarChart3,
  Building2,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Clock3,
  CreditCard,
  FileSpreadsheet,
  FileText,
  FilterX,
  LoaderCircle,
  Package,
  Receipt,
  RefreshCw,
  Search,
  Share2,
  Shirt,
  ShoppingBag,
  TrendingUp,
  UsersRound,
  Wallet,
} from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";
import { formatAmount, formatCurrency } from "../../utils/currency";

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Legend, Tooltip);

const DEFAULT_SHOP_NAME = "Fashion Hub & Dress Studio";

const TABS = [
  { id: "orders", label: "Orders Report", icon: ShoppingBag },
  { id: "billing", label: "Billing & Payments", icon: Receipt },
  { id: "sales", label: "Dress Sales", icon: TrendingUp },
  { id: "inventory", label: "Dress Inventory", icon: Shirt },
  { id: "customers", label: "Customers", icon: UsersRound },
];

const PAYMENT_METHODS = ["Cash", "UPI", "Card", "Bank Transfer", "Cheque", "Other"];
const PAGE_SIZE = 25;
const EMPTY_ROWS = [];
const INITIAL_FILTERS = {
  search: "",
  startDate: "",
  endDate: "",
  status: "",
  paymentMethod: "",
  page: 1,
};

const STATUS_OPTIONS_BY_TAB = {
  orders: ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"],
  billing: ["Paid", "Partially Paid", "Pending"],
  sales: ["Delivered", "Pending", "Processing", "Shipped", "Cancelled"],
  inventory: ["In Stock", "Low Stock", "Out of Stock", "Active", "Inactive"],
  customers: ["Settled", "Balance Due", "Active"],
};

const SEARCH_PLACEHOLDER_BY_TAB = {
  orders: "Search order ID, invoice, customer or mobile",
  billing: "Search invoice, order ID, customer or mobile",
  sales: "Search dress name, code or category",
  inventory: "Search dress name, code, category or gender",
  customers: "Search customer name, phone, email or city",
};

const inputClass =
  "h-10 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 text-sm text-[var(--brand-text)] outline-none transition focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20";

function getColumns(type) {
  if (type === "billing") {
    return [
      { label: "Invoice No", key: "invoice_no", weight: 1.2 },
      { label: "Order No", key: "order_no", weight: 1 },
      { label: "Customer", key: "customer_name", weight: 1.25 },
      { label: "Mobile", key: "customer_phone", weight: 0.95 },
      { label: "Bill Date", key: "created_at", date: true, weight: 0.95 },
      { label: "Subtotal", key: "sub_total", currency: true, total: true, weight: 0.95 },
      { label: "Discount", key: "discount_amount", currency: true, total: true, weight: 0.85 },
      { label: "GST", key: "gst_amount", currency: true, total: true, weight: 0.8 },
      { label: "Total", key: "total_amount", currency: true, total: true, weight: 0.95 },
      { label: "Paid", key: "paid_amount", currency: true, total: true, weight: 0.95 },
      { label: "Balance", key: "balance_due", currency: true, total: true, weight: 0.9 },
      { label: "Method", key: "payment_method", weight: 0.9 },
      { label: "Status", key: "payment_status", badge: true, weight: 0.9 },
    ];
  }
  if (type === "sales") {
    return [
      { label: "Dress Code", key: "product_code", weight: 0.9 },
      { label: "Dress Name", key: "product_name", weight: 1.5 },
      { label: "Category", key: "category", weight: 1.1 },
      { label: "Orders", key: "orders_count", number: true, total: true, weight: 0.75 },
      { label: "Units Sold", key: "units_sold", number: true, total: true, weight: 0.85 },
      { label: "Avg Unit Price", key: "avg_unit_price", currency: true, weight: 1 },
      { label: "Gross Sales", key: "gross_sales", currency: true, total: true, weight: 1.1 },
      { label: "Last Sold", key: "last_sold_at", date: true, weight: 1 },
    ];
  }
  if (type === "inventory") {
    return [
      { label: "Dress Code", key: "product_code", weight: 0.9 },
      { label: "Dress Name", key: "name", weight: 1.45 },
      { label: "Category", key: "category", weight: 1.05 },
      { label: "Collection", key: "gender", weight: 0.8 },
      { label: "MRP", key: "mrp", currency: true, weight: 0.9 },
      { label: "Selling Price", key: "selling_price", currency: true, weight: 0.95 },
      { label: "Stock", key: "stock", number: true, total: true, weight: 0.75 },
      { label: "Stock Value", key: "stock_value", currency: true, total: true, weight: 1.1 },
      { label: "Stock Health", key: "stock_health", badge: true, weight: 0.95 },
      { label: "Status", key: "status", badge: true, weight: 0.8 },
    ];
  }
  if (type === "customers") {
    return [
      { label: "Customer", key: "customer_name", weight: 1.35 },
      { label: "Mobile", key: "phone", weight: 1 },
      { label: "Email", key: "email", weight: 1.3 },
      { label: "City", key: "city", weight: 0.9 },
      { label: "Orders", key: "orders_count", number: true, total: true, weight: 0.75 },
      { label: "Total Spent", key: "total_spent", currency: true, total: true, weight: 1.05 },
      { label: "Paid", key: "paid_amount", currency: true, total: true, weight: 1 },
      { label: "Balance Due", key: "balance_due", currency: true, total: true, weight: 1 },
      { label: "Last Activity", key: "last_order_at", date: true, weight: 1 },
      { label: "Account Status", key: "customer_status", badge: true, weight: 0.95 },
    ];
  }
  return [
    { label: "Order ID", key: "order_ref", weight: 1.15 },
    { label: "Customer", key: "customer_name", weight: 1.25 },
    { label: "Mobile", key: "customer_phone", weight: 0.95 },
    { label: "Type", key: "order_type", weight: 0.75 },
    { label: "Items", key: "item_count", number: true, total: true, weight: 0.65 },
    { label: "Total Amount", key: "total_amount", currency: true, total: true, deliveredOnlyTotal: true, weight: 1 },
    { label: "Paid", key: "paid_amount", currency: true, total: true, deliveredOnlyTotal: true, weight: 0.95 },
    { label: "Payment", key: "payment_method", weight: 0.85 },
    { label: "Pay Status", key: "payment_status", badge: true, weight: 0.9 },
    { label: "Order Status", key: "order_status", badge: true, weight: 0.9 },
    { label: "Date", key: "created_at", date: true, weight: 0.95 },
  ];
}

function isDeliveredOrderRow(row) {
  return ["delivered", "completed"].includes(String(row?.order_status || "").trim().toLowerCase());
}

function computeColumnTotal(rows, column) {
  return (rows || []).reduce((sum, record) => {
    if (column.deliveredOnlyTotal && !isDeliveredOrderRow(record)) return sum;
    return sum + (Number(record[column.key]) || 0);
  }, 0);
}

function dateLabel(value) {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.valueOf())
    ? String(value)
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

function displayValue(row, column) {
  const value = row[column.key];
  if (value == null || value === "") return "—";
  if (column.currency) return formatCurrency(value);
  if (column.number) return Number(value || 0).toLocaleString("en-IN");
  if (column.date) return dateLabel(value);
  return String(value);
}

function formatPdfCurrency(value) {
  const amount = formatAmount(value);
  return amount === "—" ? amount : `INR ${amount}`;
}

function excelDateValue(value) {
  if (value instanceof Date) {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  return Number.isNaN(date.valueOf()) ? "" : date;
}

function summaryCards(type, summary) {
  const cards = {
    orders: [
      ["Total Orders", summary.total_orders, "count", ShoppingBag],
      ["Delivered Orders", summary.delivered_orders, "count", BadgeCheck],
      ["Delivered Order Amount", summary.total_revenue, "currency", Banknote],
      ["Amount Collected", summary.collected_amount, "currency", CreditCard],
    ],
    billing: [
      ["Total Bills", summary.total_bills, "count", Receipt],
      ["Total Billing Amount", summary.total_billing_amount, "currency", Banknote],
      ["Payments Received", summary.total_payments_received, "currency", CreditCard],
      ["Pending Balance", summary.pending_payments, "currency", Clock3],
    ],
    sales: [
      ["Dresses Sold", summary.unique_dresses, "count", Shirt],
      ["Total Units Sold", summary.total_units_sold, "count", Package],
      ["Gross Dress Sales", summary.gross_sales, "currency", TrendingUp],
      ["Avg Unit Price", summary.avg_unit_price, "currency", Banknote],
    ],
    inventory: [
      ["Total Dresses", summary.total_dresses, "count", Shirt],
      ["Total Stock Units", summary.total_stock_units, "count", Package],
      ["Inventory Valuation", summary.inventory_value, "currency", Wallet],
      ["Low / Out of Stock", summary.low_stock_count, "count", AlertTriangle],
    ],
    customers: [
      ["Total Customers", summary.total_customers, "count", UsersRound],
      ["Total Orders", summary.total_orders, "count", ShoppingBag],
      ["Total Customer Spend", summary.total_spent, "currency", Banknote],
      ["Outstanding Balance", summary.balance_due, "currency", CircleAlert],
    ],
  };
  return cards[type] || cards.orders;
}

function statusBadgeClass(value) {
  const normalized = String(value || "").trim().toLowerCase();
  if (["delivered", "completed", "paid", "active", "in stock", "settled"].includes(normalized)) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (["cancelled", "canceled", "out of stock", "inactive", "overdue"].includes(normalized)) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (["pending", "partially paid", "partial", "low stock", "balance due", "processing", "tailoring"].includes(normalized)) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  if (["shipped", "dispatched"].includes(normalized)) {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }
  return "border-[var(--brand-border)] bg-[var(--brand-background)] text-[var(--brand-text)]";
}

function getSummaryText(report) {
  const summaries = summaryCards(report.type, report.summary || {});
  return [
    `${report.shopName || DEFAULT_SHOP_NAME} — ${report.title}`,
    `Date range: ${report.startDate || "All"} to ${report.endDate || "All"}`,
    ...summaries.map(([label, value, kind]) => (
      `${label}: ${kind === "currency" ? formatCurrency(value) : Number(value || 0).toLocaleString("en-IN")}`
    )),
    `Records: ${report.pagination?.totalRecords ?? report.rows?.length ?? 0}`,
  ].join("\n");
}

function reportTitle(report) {
  return `${report.title} · ${report.shopName || DEFAULT_SHOP_NAME}`;
}

async function createExcelBlob(report) {
  const { default: ExcelJS } = await import("exceljs");
  const workbook = new ExcelJS.Workbook();
  workbook.creator = `${DEFAULT_SHOP_NAME} Admin Reports`;
  workbook.created = new Date();
  workbook.modified = new Date();

  const summarySheet = workbook.addWorksheet("Summary");
  summarySheet.columns = [{ width: 34 }, { width: 28 }];
  summarySheet.mergeCells("A1:B1");
  summarySheet.getCell("A1").value = reportTitle(report);
  summarySheet.getCell("A1").font = { bold: true, size: 16, color: { argb: "FFFFFFFF" } };
  summarySheet.getCell("A1").fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4A0F35" } };
  summarySheet.getCell("A2").value = "Generated";
  summarySheet.getCell("B2").value = new Date();
  summarySheet.getCell("B2").numFmt = "dd-mmm-yyyy hh:mm";
  summarySheet.addRow(["Date range", `${report.startDate || "All"} — ${report.endDate || "All"}`]);
  summarySheet.addRow([]);
  summarySheet.addRow(["Metric", "Value"]);
  const summaryHeader = summarySheet.lastRow;
  summaryHeader.font = { bold: true, color: { argb: "FFFFFFFF" } };
  summaryHeader.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF7A1F5C" } };

  for (const [label, value, kind] of summaryCards(report.type, report.summary || {})) {
    const row = summarySheet.addRow([label, Number(value || 0)]);
    if (kind === "currency") row.getCell(2).numFmt = '"₹"#,##0.00;[Red]-"₹"#,##0.00';
    else row.getCell(2).numFmt = "#,##0";
  }

  const columns = getColumns(report.type);
  const dataSheet = workbook.addWorksheet(report.title.slice(0, 31));
  workbook.views = [{
    x: 0,
    y: 0,
    width: 10000,
    height: 20000,
    firstSheet: 0,
    activeTab: 1,
    visibility: "visible",
  }];
  dataSheet.addRow([reportTitle(report)]);
  dataSheet.mergeCells(1, 1, 1, columns.length);
  dataSheet.getRow(1).font = { bold: true, size: 15, color: { argb: "FFFFFFFF" } };
  dataSheet.getRow(1).fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF4A0F35" } };
  dataSheet.addRow([`Generated ${new Date().toLocaleString()} · ${report.startDate || "All"} — ${report.endDate || "All"}`]);
  dataSheet.mergeCells(2, 1, 2, columns.length);
  dataSheet.addRow(columns.map((column) => column.label));
  const header = dataSheet.getRow(3);
  header.font = { bold: true, color: { argb: "FFFFFFFF" } };
  header.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF7A1F5C" } };
  header.alignment = { vertical: "middle", wrapText: true };

  columns.forEach((column, index) => {
    dataSheet.getColumn(index + 1).width = Math.max(13, Math.min(28, column.label.length + 4));
  });

  for (const record of report.rows || []) {
    const excelRow = dataSheet.addRow(columns.map((column) => {
      const value = record[column.key];
      if (value == null) return "";
      if (column.currency || column.number) return Number(value) || 0;
      if (column.date) return excelDateValue(value);
      return String(value);
    }));
    columns.forEach((column, index) => {
      const cell = excelRow.getCell(index + 1);
      if (column.currency) cell.numFmt = '"₹"#,##0.00;[Red]-"₹"#,##0.00';
      if (column.date) cell.numFmt = "dd-mmm-yyyy";
    });
  }

  const totalRow = dataSheet.addRow(columns.map((column, index) => {
    if (column.total) {
      return computeColumnTotal(report.rows, column);
    }
    return index === 0 ? "TOTAL" : "";
  }));
  totalRow.font = { bold: true, color: { argb: "FF4A0F35" } };
  totalRow.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFDF2F8" } };
  columns.forEach((column, index) => {
    if (column.currency) totalRow.getCell(index + 1).numFmt = '"₹"#,##0.00;[Red]-"₹"#,##0.00';
  });
  dataSheet.views = [{ state: "frozen", ySplit: 3 }];
  const buffer = await workbook.xlsx.writeBuffer();
  return new Blob([buffer], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

async function createPdfBlob(report) {
  const { jsPDF } = await import("jspdf");
  const columns = getColumns(report.type);
  const doc = new jsPDF({
    orientation: columns.length > 7 ? "landscape" : "portrait",
    unit: "pt",
    format: "a4",
  });
  const margin = 30;
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const tableWidth = pageWidth - margin * 2;
  const weights = columns.map((column) => column.weight || 1);
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const widths = weights.map((weight) => (weight / totalWeight) * tableWidth);
  const generated = new Date().toLocaleString();
  let y = 0;

  const drawHeader = () => {
    doc.setFillColor(74, 15, 53);
    doc.rect(0, 0, pageWidth, 86, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.text(`${(report.shopName || DEFAULT_SHOP_NAME).toUpperCase()} · STUDIO REPORT`, margin, 24);
    doc.setFontSize(18);
    doc.text(reportTitle(report), margin, 47, { maxWidth: tableWidth });
    doc.setFont("helvetica", "normal");
    doc.setFontSize(8);
    doc.text(
      `Generated ${generated}  ·  Date range ${report.startDate || "All"} — ${report.endDate || "All"}`,
      margin,
      67,
      { maxWidth: tableWidth },
    );
    y = 106;
    doc.setTextColor(48, 39, 27);
  };

  drawHeader();
  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.text("SUMMARY", margin, y);
  y += 14;

  const metrics = summaryCards(report.type, report.summary || {});
  const metricWidth = tableWidth / Math.min(4, metrics.length || 1);
  metrics.forEach(([label, value, kind], index) => {
    const x = margin + (index % 4) * metricWidth;
    if (index && index % 4 === 0) y += 36;
    doc.setFillColor(253, 245, 249);
    doc.roundedRect(x, y, metricWidth - 7, 32, 4, 4, "F");
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(129, 120, 107);
    doc.text(label, x + 7, y + 11, { maxWidth: metricWidth - 16 });
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(74, 15, 53);
    doc.text(
      kind === "currency" ? formatPdfCurrency(value) : Number(value || 0).toLocaleString("en-IN"),
      x + 7,
      y + 25,
    );
  });
  y += 48;

  const rowHeight = 24;
  const drawTableHeader = () => {
    doc.setFillColor(74, 15, 53);
    doc.rect(margin, y, tableWidth, rowHeight, "F");
    doc.setTextColor(255, 255, 255);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(columns.length > 8 ? 5.2 : 6.4);
    let x = margin + 4;
    columns.forEach((column, index) => {
      doc.text(column.label, x, y + 15, { maxWidth: widths[index] - 8 });
      x += widths[index];
    });
    y += rowHeight;
  };

  drawTableHeader();
  doc.setFont("helvetica", "normal");
  doc.setFontSize(columns.length > 8 ? 5 : 6);

  for (const [rowIndex, record] of (report.rows || []).entries()) {
    if (y + rowHeight > pageHeight - 38) {
      doc.addPage();
      drawHeader();
      drawTableHeader();
    }
    if (rowIndex % 2 === 1) {
      doc.setFillColor(255, 253, 247);
      doc.rect(margin, y, tableWidth, rowHeight, "F");
    }
    doc.setDrawColor(234, 223, 206);
    doc.line(margin, y + rowHeight, pageWidth - margin, y + rowHeight);
    doc.setTextColor(48, 39, 27);
    let x = margin + 4;
    columns.forEach((column, index) => {
      const text = doc.splitTextToSize(
        (column.currency ? formatPdfCurrency(record[column.key]) : displayValue(record, column)).replace(/\s+/g, " "),
        widths[index] - 8,
      )[0] || "";
      doc.text(text, x, y + 14, { maxWidth: widths[index] - 8 });
      x += widths[index];
    });
    y += rowHeight;
  }

  if (y + rowHeight >= pageHeight - 38) {
    doc.addPage();
    drawHeader();
    drawTableHeader();
  }

  if (y + rowHeight < pageHeight - 38) {
    doc.setFillColor(253, 242, 248);
    doc.rect(margin, y, tableWidth, rowHeight, "F");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(columns.length > 8 ? 5.2 : 6.2);
    doc.setTextColor(74, 15, 53);
    let x = margin + 4;
    columns.forEach((column, index) => {
      let total = "";
      if (column.total) {
        const sum = computeColumnTotal(report.rows, column);
        total = column.currency ? formatPdfCurrency(sum) : sum.toLocaleString("en-IN");
      } else if (index === 0) {
        total = "TOTAL";
      }
      if (total) doc.text(total, x, y + 14, { maxWidth: widths[index] - 8 });
      x += widths[index];
    });
  }

  const pageCount = doc.getNumberOfPages();
  for (let page = 1; page <= pageCount; page += 1) {
    doc.setPage(page);
    doc.setDrawColor(234, 223, 206);
    doc.line(margin, pageHeight - 26, pageWidth - margin, pageHeight - 26);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(7);
    doc.setTextColor(129, 120, 107);
    doc.text(`Confidential · Generated from ${report.shopName || DEFAULT_SHOP_NAME} records`, margin, pageHeight - 13);
    doc.text(`Page ${page} of ${pageCount}`, pageWidth - margin, pageHeight - 13, { align: "right" });
  }
  return doc.output("blob");
}

function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const AdminReports = () => {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("orders");
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setFilters((current) => (current.search === searchInput
        ? current
        : { ...current, search: searchInput, page: 1 }));
    }, 250);
    return () => window.clearTimeout(timeout);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    const loadReport = async () => {
      setLoading(true);
      setError("");
      setReport(null);
      try {
        const response = await api.get("/reports", {
          params: {
            type: activeTab,
            ...filters,
            pageSize: PAGE_SIZE,
          },
          signal: controller.signal,
        });
        setReport({ ...response.data, startDate: filters.startDate, endDate: filters.endDate });
      } catch (requestError) {
        if (requestError.name === "CanceledError" || requestError.code === "ERR_CANCELED") return;
        console.error("Failed to load admin report:", requestError);
        setError(requestError.response?.data?.message || "Reports could not be loaded. Please try again.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    loadReport();
    return () => controller.abort();
  }, [activeTab, filters, retry]);

  const updateFilter = useCallback((key, value) => {
    setFilters((current) => ({ ...current, [key]: value, page: 1 }));
  }, []);

  const changeTab = (nextTab) => {
    setActiveTab(nextTab);
    setFilters((current) => ({
      ...current,
      status: "",
      paymentMethod: "",
      page: 1,
    }));
    setShareMenuOpen(false);
  };

  const clearFilters = () => {
    setSearchInput("");
    setFilters(INITIAL_FILTERS);
  };

  const selectedTab = TABS.find((tab) => tab.id === activeTab) || TABS[0];
  const columns = useMemo(() => getColumns(activeTab), [activeTab]);
  const cards = summaryCards(activeTab, report?.summary || {});
  const totalPages = report?.pagination?.totalPages || 0;
  const pageRows = report?.rows || EMPTY_ROWS;
  const showPaymentFilter = activeTab === "orders" || activeTab === "billing" || activeTab === "sales";
  const statusOptions = STATUS_OPTIONS_BY_TAB[activeTab] || [];

  const financialChartData = useMemo(() => {
    const metrics = summaryCards(activeTab, report?.summary || {}).filter(([, , kind]) => kind === "currency");
    return {
      labels: metrics.map(([label]) => label),
      datasets: [{
        label: "Amount (INR)",
        data: metrics.map(([, value]) => Number(value) || 0),
        backgroundColor: ["#7A1F5C", "#A83A72", "#D4A017", "#4A0F35"],
        borderRadius: 6,
        maxBarThickness: 36,
      }],
    };
  }, [activeTab, report?.summary]);

  const statusChartData = useMemo(() => {
    const counts = pageRows.reduce((result, row) => {
      const status = activeTab === "billing"
        ? row.payment_status || "Unknown"
        : activeTab === "sales"
          ? row.category || "Uncategorized"
          : activeTab === "inventory"
            ? row.stock_health || "Unknown"
            : activeTab === "customers"
              ? row.customer_status || "Unknown"
              : row.order_status || "Pending";
      result[status] = (result[status] || 0) + 1;
      return result;
    }, {});
    const labels = Object.keys(counts);
    return {
      labels,
      datasets: [{
        data: labels.map((label) => counts[label]),
        backgroundColor: ["#7A1F5C", "#D4A017", "#16A34A", "#3B82F6", "#DC2626", "#A83A72"],
        borderColor: "#FFFFFF",
        borderWidth: 3,
      }],
    };
  }, [activeTab, pageRows]);

  const financialChartOptions = {
    indexAxis: "y",
    maintainAspectRatio: false,
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (context) => `INR ${formatAmount(context.parsed.x)}`,
        },
      },
    },
    scales: {
      x: {
        beginAtZero: true,
        grid: { color: "rgba(234, 223, 206, 0.45)" },
        ticks: { callback: (value) => Number(value).toLocaleString("en-IN") },
      },
      y: { grid: { display: false } },
    },
  };

  const statusChartOptions = {
    maintainAspectRatio: false,
    responsive: true,
    plugins: {
      legend: { position: "bottom", labels: { usePointStyle: true, padding: 18 } },
      tooltip: { callbacks: { label: (context) => `${context.label}: ${context.parsed} records` } },
    },
  };

  const fetchAllFilteredRecords = async () => {
    const first = await api.get("/reports", {
      params: { type: activeTab, ...filters, search: searchInput, page: 1, pageSize: 100 },
    });
    const fullReport = {
      ...first.data,
      startDate: filters.startDate,
      endDate: filters.endDate,
      rows: [...(first.data.rows || [])],
    };
    const pages = first.data.pagination?.totalPages || 0;
    for (let page = 2; page <= pages; page += 1) {
      const response = await api.get("/reports", {
        params: { type: activeTab, ...filters, search: searchInput, page, pageSize: 100 },
      });
      fullReport.rows.push(...(response.data.rows || []));
    }
    return fullReport;
  };

  const exportReport = async (format) => {
    setExporting(true);
    try {
      const filteredReport = await fetchAllFilteredRecords();
      const datePart = new Date().toISOString().slice(0, 10);
      if (format === "xlsx") {
        const blob = await createExcelBlob(filteredReport);
        downloadBlob(blob, `fashion-hub-${activeTab}-report-${datePart}.xlsx`);
      } else {
        downloadBlob(await createPdfBlob(filteredReport), `fashion-hub-${activeTab}-report-${datePart}.pdf`);
      }
    } catch (exportError) {
      console.error(`Failed to export ${format} report:`, exportError);
      toast.error("The report could not be exported. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const sharePdf = async () => {
    setShareMenuOpen(false);
    try {
      const filteredReport = await fetchAllFilteredRecords();
      const file = new File(
        [await createPdfBlob(filteredReport)],
        `fashion-hub-${activeTab}-report.pdf`,
        { type: "application/pdf" },
      );
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share({
          title: reportTitle(filteredReport),
          text: getSummaryText(filteredReport),
          files: [file],
        });
      } else {
        downloadBlob(file, file.name);
        toast("PDF downloaded. You can now share it manually.");
      }
    } catch (shareError) {
      if (shareError.name !== "AbortError") {
        console.error("Failed to share PDF report:", shareError);
        toast.error("The PDF could not be shared. Try downloading it instead.");
      }
    }
  };

  const shareText = (method) => {
    const summary = report ? getSummaryText(report) : "";
    if (method === "copy") {
      if (!navigator.clipboard?.writeText) {
        toast.error("Copying is not available in this browser.");
      } else {
        navigator.clipboard.writeText(summary)
          .then(() => toast.success("Report summary copied."))
          .catch((copyError) => {
            console.error("Failed to copy report summary:", copyError);
            toast.error("Could not copy the report summary.");
          });
      }
    } else if (method === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(summary)}`, "_blank", "noopener,noreferrer");
    } else {
      window.location.href = `mailto:?subject=${encodeURIComponent(reportTitle(report))}&body=${encodeURIComponent(summary)}`;
    }
    setShareMenuOpen(false);
  };

  const handleSummaryClick = (index) => {
    if (activeTab === "orders") {
      if (index === 0) updateFilter("status", "");
      else if (index === 1 || index === 2) updateFilter("status", "Delivered");
    } else if (activeTab === "billing" && index === 3) {
      updateFilter("status", "Pending");
    } else if (activeTab === "inventory" && index === 3) {
      updateFilter("status", "Low Stock");
    } else if (activeTab === "customers" && index === 3) {
      updateFilter("status", "Balance Due");
    }
    window.requestAnimationFrame(() => {
      document.getElementById("report-records")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  const openRow = (row) => {
    if (activeTab === "billing") {
      navigate("/admin/billings", { state: { viewBillingId: row.id } });
    } else if (activeTab === "orders") {
      if (String(row.order_type || "").toLowerCase() === "shop") {
        navigate("/admin/billings", { state: { viewBillingId: row.id } });
      } else {
        navigate("/admin/orders/all");
      }
    } else if (activeTab === "sales") {
      navigate("/admin/products/all");
    } else if (activeTab === "inventory") {
      navigate(`/admin/products/edit/${row.id}`);
    } else if (activeTab === "customers") {
      navigate("/admin/users/management");
    }
  };

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 pb-8">
      <header className="flex flex-col justify-between gap-5 rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] p-5 text-[var(--brand-surface)] shadow-sm sm:flex-row sm:items-center sm:p-7">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-gold-light)]">
            <BarChart3 size={15} /> Studio Analytics
          </div>
          <h1 className="text-2xl font-black tracking-tight text-white sm:text-3xl">Studio Reports</h1>
          <p className="mt-1 max-w-2xl text-sm text-white/80">
            Track dress orders, boutique billing, product sales, stock health, and customer activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => exportReport("pdf")}
            disabled={!report || loading || exporting}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--brand-surface)] px-3.5 text-sm font-bold text-[var(--brand-primary-dark)] shadow-sm transition hover:bg-[var(--brand-gold-light)] disabled:opacity-50"
          >
            {exporting ? <LoaderCircle className="animate-spin" size={16} /> : <FileText size={16} />} PDF
          </button>
          <button
            type="button"
            onClick={() => exportReport("xlsx")}
            disabled={!report || loading || exporting}
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-[var(--brand-surface)] px-3.5 text-sm font-bold text-[var(--brand-primary-dark)] shadow-sm transition hover:bg-[var(--brand-gold-light)] disabled:opacity-50"
          >
            {exporting ? <LoaderCircle className="animate-spin" size={16} /> : <FileSpreadsheet size={16} />} Excel
          </button>
          <div className="relative">
            <button
              type="button"
              onClick={() => setShareMenuOpen((open) => !open)}
              disabled={!report || loading}
              className="inline-flex h-10 items-center gap-2 rounded-lg border border-white/30 bg-white/10 px-3.5 text-sm font-bold text-white transition hover:bg-white/20 disabled:opacity-50"
            >
              <Share2 size={16} /> Share
            </button>
            {shareMenuOpen && (
              <div className="absolute right-0 z-30 mt-2 w-52 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1.5 text-[var(--brand-text)] shadow-xl">
                <button
                  type="button"
                  onClick={sharePdf}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary-dark)]"
                >
                  <FileText size={15} /> Share PDF
                </button>
                <button
                  type="button"
                  onClick={() => shareText("whatsapp")}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary-dark)]"
                >
                  WhatsApp
                </button>
                <button
                  type="button"
                  onClick={() => shareText("email")}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary-dark)]"
                >
                  Email
                </button>
                <button
                  type="button"
                  onClick={() => shareText("copy")}
                  className="flex w-full items-center gap-2 rounded-lg px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary-dark)]"
                >
                  Copy report summary
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <nav aria-label="Report types" className="overflow-x-auto rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1.5 shadow-sm">
        <div className="flex min-w-max gap-1">
          {TABS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => changeTab(id)}
              aria-current={activeTab === id ? "page" : undefined}
              className={`inline-flex h-10 items-center gap-2 rounded-lg px-3.5 text-sm font-bold transition sm:px-4 ${
                activeTab === id
                  ? "bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-white shadow-sm"
                  : "text-[var(--brand-text)] hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary-dark)]"
              }`}
            >
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
      </nav>

      <section aria-label="Report filters" className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-sm font-extrabold text-[var(--brand-text)]">
            <Search size={16} className="text-[var(--brand-primary)]" /> Filters
          </div>
          <button
            type="button"
            onClick={clearFilters}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-bold text-[var(--brand-muted)] transition hover:bg-[var(--brand-background)] hover:text-[var(--brand-primary-dark)]"
          >
            <FilterX size={14} /> Clear filters
          </button>
        </div>

        <div className={`grid gap-3 sm:grid-cols-2 lg:grid-cols-3 ${showPaymentFilter ? "2xl:grid-cols-5" : "2xl:grid-cols-4"}`}>
          <label className="relative block">
            <span className="mb-1 block text-[11px] font-bold text-[var(--brand-muted)]">Search</span>
            <Search size={15} className="absolute left-3 top-[34px] text-[var(--brand-muted)]" />
            <input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              className={`${inputClass} pl-9`}
              placeholder={SEARCH_PLACEHOLDER_BY_TAB[activeTab] || "Search reports"}
            />
          </label>
          <label>
            <span className="mb-1 block text-[11px] font-bold text-[var(--brand-muted)]">Start date</span>
            <span className="relative block">
              <CalendarDays size={15} className="absolute left-3 top-3 text-[var(--brand-muted)]" />
              <input
                type="date"
                className={`${inputClass} pl-9`}
                value={filters.startDate}
                onChange={(event) => updateFilter("startDate", event.target.value)}
              />
            </span>
          </label>
          <label>
            <span className="mb-1 block text-[11px] font-bold text-[var(--brand-muted)]">End date</span>
            <span className="relative block">
              <CalendarDays size={15} className="absolute left-3 top-3 text-[var(--brand-muted)]" />
              <input
                type="date"
                className={`${inputClass} pl-9`}
                value={filters.endDate}
                onChange={(event) => updateFilter("endDate", event.target.value)}
              />
            </span>
          </label>
          <label>
            <span className="mb-1 block text-[11px] font-bold text-[var(--brand-muted)]">Status</span>
            <CustomSelect
              className={inputClass}
              value={filters.status}
              onChange={(event) => updateFilter("status", event.target.value)}
            >
              <option value="">All statuses</option>
              {statusOptions.map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </CustomSelect>
          </label>
          {showPaymentFilter && (
            <label>
              <span className="mb-1 block text-[11px] font-bold text-[var(--brand-muted)]">Payment method</span>
              <CustomSelect
                className={inputClass}
                value={filters.paymentMethod}
                onChange={(event) => updateFilter("paymentMethod", event.target.value)}
              >
                <option value="">All methods</option>
                {PAYMENT_METHODS.map((method) => (
                  <option key={method} value={method}>{method}</option>
                ))}
              </CustomSelect>
            </label>
          )}
        </div>
      </section>

      <section aria-label={`${selectedTab.label} summary`} className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, kind, Icon], index) => (
          <button
            key={label}
            type="button"
            onClick={() => handleSummaryClick(index)}
            className="group min-h-[112px] rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--brand-primary)] hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">{label}</p>
                {loading ? (
                  <div className="mt-3 h-6 w-28 animate-pulse rounded bg-[var(--brand-border)]/40" />
                ) : (
                  <p className="mt-2 text-xl font-black tabular-nums text-[var(--brand-text)]">
                    {kind === "currency" ? formatCurrency(value) : Number(value || 0).toLocaleString("en-IN")}
                  </p>
                )}
              </div>
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary-dark)] transition group-hover:bg-[var(--brand-primary)] group-hover:text-white">
                <Icon size={19} />
              </span>
            </div>
          </button>
        ))}
      </section>

      <section aria-label="Report charts" className="grid gap-4 lg:grid-cols-2">
        <article className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-extrabold text-[var(--brand-text)]">Financial overview</h2>
            <p className="mt-1 text-xs text-[var(--brand-muted)]">Totals for the selected report and filters</p>
          </div>
          {loading ? (
            <div className="h-64 animate-pulse rounded-lg bg-[var(--brand-border)]/30" />
          ) : financialChartData.datasets[0].data.length > 0 ? (
            <div className="h-64"><Bar data={financialChartData} options={financialChartOptions} /></div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[var(--brand-muted)]">No financial totals available.</div>
          )}
        </article>

        <article className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 shadow-sm sm:p-5">
          <div className="mb-4">
            <h2 className="text-sm font-extrabold text-[var(--brand-text)]">
              {activeTab === "sales" ? "Category breakdown" : "Status distribution"}
            </h2>
            <p className="mt-1 text-xs text-[var(--brand-muted)]">Records on this page</p>
          </div>
          {loading ? (
            <div className="h-64 animate-pulse rounded-lg bg-[var(--brand-border)]/30" />
          ) : statusChartData.labels.length > 0 ? (
            <div className="h-64"><Doughnut data={statusChartData} options={statusChartOptions} /></div>
          ) : (
            <div className="flex h-64 items-center justify-center text-sm text-[var(--brand-muted)]">No records to chart.</div>
          )}
        </article>
      </section>

      <section id="report-records" className="scroll-mt-5 overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--brand-border)]/60 px-4 py-4 sm:px-5">
          <div>
            <h2 className="text-base font-black text-[var(--brand-text)]">{selectedTab.label}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--brand-muted)]">
              <Building2 size={13} /> {report?.shopName || DEFAULT_SHOP_NAME}
            </p>
          </div>
          <span className="rounded-full border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/10 px-3 py-1.5 text-xs font-bold text-[var(--brand-primary-dark)] tabular-nums">
            {report?.pagination?.totalRecords ?? 0} records
          </span>
        </div>

        {error ? (
          <div className="px-5 py-14 text-center">
            <CircleAlert className="mx-auto text-[var(--brand-danger)]" size={28} />
            <p className="mt-3 font-bold text-[var(--brand-text)]">Could not load this report</p>
            <p className="mt-1 text-sm text-[var(--brand-muted)]">{error}</p>
            <button
              type="button"
              onClick={() => setRetry((current) => current + 1)}
              className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[var(--brand-primary-dark)]"
            >
              <RefreshCw size={15} /> Try again
            </button>
          </div>
        ) : loading ? (
          <div className="space-y-3 p-5" aria-label="Loading report">
            {[0, 1, 2, 3, 4].map((item) => (
              <div key={item} className="h-12 animate-pulse rounded-lg bg-[var(--brand-border)]/30" />
            ))}
          </div>
        ) : pageRows.length === 0 ? (
          <div className="px-5 py-16 text-center">
            <Receipt className="mx-auto text-[var(--brand-border)]" size={32} />
            <p className="mt-3 font-bold text-[var(--brand-text)]">No records match these filters</p>
            <p className="mt-1 text-sm text-[var(--brand-muted)]">Try clearing one or more filters to see available records.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-surface)]">
                  {columns.map((column) => (
                    <th
                      key={column.key}
                      scope="col"
                      className="whitespace-nowrap border-b border-[var(--brand-surface)]/15 px-4 py-4"
                    >
                      {column.label}
                    </th>
                  ))}
                  <th
                    scope="col"
                    className="whitespace-nowrap border-b border-[var(--brand-surface)]/15 px-4 py-4 text-right"
                  >
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-border)]/50">
                {pageRows.map((row, rowIndex) => (
                  <tr
                    key={`${row.id ?? rowIndex}-${row.order_ref || row.invoice_no || row.product_code || rowIndex}`}
                    onClick={() => openRow(row)}
                    className="cursor-pointer transition-colors hover:bg-[var(--brand-background)]/70"
                  >
                    {columns.map((column) => (
                      <td key={column.key} className="whitespace-nowrap px-4 py-3.5 text-xs text-[var(--brand-text)]">
                        {column.badge ? (
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${statusBadgeClass(
                              row[column.key],
                            )}`}
                          >
                            {row[column.key] || "—"}
                          </span>
                        ) : (
                          <span className={column.currency ? "font-bold tabular-nums text-[var(--brand-primary-dark)]" : ""}>
                            {displayValue(row, column)}
                          </span>
                        )}
                      </td>
                    ))}
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openRow(row);
                        }}
                        className="rounded-lg border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-3 py-1.5 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)] hover:text-white"
                      >
                        View
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!error && totalPages > 0 && (
          <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--brand-border)]/60 px-4 py-3.5">
            <p className="text-xs font-medium text-[var(--brand-muted)]">
              Page {filters.page} of {totalPages} · {report?.pagination?.totalRecords ?? 0} records
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={filters.page <= 1 || loading}
                onClick={() => updateFilter("page", filters.page - 1)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--brand-border)] px-3 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] disabled:opacity-40"
              >
                <ChevronLeft size={15} /> Previous
              </button>
              <button
                type="button"
                disabled={filters.page >= totalPages || loading}
                onClick={() => updateFilter("page", filters.page + 1)}
                className="inline-flex h-9 items-center gap-1 rounded-lg border border-[var(--brand-border)] px-3 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] disabled:opacity-40"
              >
                Next <ChevronRight size={15} />
              </button>
            </div>
          </footer>
        )}
      </section>

      <p className="flex items-center gap-2 text-xs text-[var(--brand-muted)]">
        <BadgeCheck size={14} className="shrink-0 text-[var(--brand-primary)]" />
        Reports are generated live from Fashion Hub &amp; Dress Studio orders, billing, inventory, and customer records.
      </p>
    </main>
  );
};

export default AdminReports;
