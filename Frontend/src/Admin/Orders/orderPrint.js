import { toast } from "react-hot-toast";
import { formatCurrency } from "../../utils/currency";
import { getReceiptSettings } from "../AllSettings/receiptSettings";
import { resolveBackendImageUrl } from "../../Components/Home/productDisplay";
import { printHtmlDocument } from "./printerAgent";

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (character) => ({
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
})[character]);

const formatOrderDate = (value) => {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

const formatCustomerAddress = (customer) => [
  customer.address,
  customer.city,
  customer.district,
  customer.state,
  customer.pincode,
].filter(Boolean).join(", ");

const resolveLogoUrl = (value) => {
  if (!value) return "";
  if (/^data:image\/(?:png|jpeg|webp);base64,/i.test(value)) return value;

  const parsedUrl = new URL(value, window.location.origin);
  if (!["http:", "https:"].includes(parsedUrl.protocol)) {
    throw new Error("Receipt logo URL must use HTTP or HTTPS.");
  }
  return parsedUrl.href;
};

const resolveItemImageUrl = (item) => {
  const rawImage = Array.isArray(item?.images)
    ? item.images[0]
    : typeof item?.images === "string"
      ? item.images
      : "";
  const resolved = rawImage ? resolveBackendImageUrl(rawImage, "") : "";
  if (!resolved) return "";
  if (/^data:image\/(?:png|jpeg|webp);base64,/i.test(resolved)) return resolved;
  try {
    const parsedUrl = new URL(resolved, window.location.origin);
    return ["http:", "https:"].includes(parsedUrl.protocol) ? parsedUrl.href : "";
  } catch {
    return "";
  }
};

const buildOrderPrintHtml = (order, receiptSettings, logoUrl, options = {}) => {
  const isInvoice = Boolean(options.isInvoice);
  const documentLabel = options.documentLabel || (isInvoice ? "Tax Invoice" : "Order Receipt");
  const orderNumber = isInvoice
    ? (order.invoice_no || order.order_no || order.id)
    : (order.order_no || order.id);
  const customers = Array.isArray(order.customers) ? order.customers : [];
  const items = Array.isArray(order.items) ? order.items : [];
  const itemSubtotal = items.reduce((sum, item) => {
    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    return sum + quantity * price;
  }, 0);
  const storedSubtotal = Number(order.sub_total);
  const subtotal = order.sub_total != null && Number.isFinite(storedSubtotal)
    ? storedSubtotal
    : itemSubtotal;
  const discountAmount = Math.max(0, Number(order.discount_amount) || 0);
  const discountPercent = subtotal > 0 ? (discountAmount / subtotal) * 100 : 0;
  const couponCode = order.coupon_code || "";
  const couponName = order.coupon_name || "";
  const couponApplied = Boolean(order.coupon_id || couponCode || couponName);
  const gstRate = Math.max(0, Number(order.gst_rate) || 0);
  const gstAmount = Math.max(0, Number(order.gst_amount) || 0);
  const deliveryCharge = Math.max(0, Number(order.delivery_charge) || 0);
  const deliveryBaseCharge = order.delivery_base_charge == null ? null : Math.max(0, Number(order.delivery_base_charge) || 0);
  const deliveryDistanceCharge = order.delivery_distance_charge == null ? null : Math.max(0, Number(order.delivery_distance_charge) || 0);
  const deliveryExpressCharge = order.delivery_express_charge == null ? null : Math.max(0, Number(order.delivery_express_charge) || 0);
  const freeDelivery = order.free_delivery == null ? null : Boolean(order.free_delivery);
  const deliveryDistanceKm = order.delivery_distance_km == null ? null : Number(order.delivery_distance_km);
  const expressDelivery = Boolean(order.express_delivery);
  const taxMode = order.tax_mode === "Tax Inclusive" ? "Tax Inclusive" : "Tax Exclusive";
  const calculatedTotal = Math.max(0, subtotal - discountAmount)
    + (taxMode === "Tax Exclusive" ? gstAmount : 0)
    + deliveryCharge;
  const storedTotal = Number(order.total_amount);
  const totalAmount = order.total_amount != null && Number.isFinite(storedTotal)
    ? storedTotal
    : calculatedTotal;
  const paidAmount = order.paid_amount != null && Number.isFinite(Number(order.paid_amount))
    ? Math.max(0, Number(order.paid_amount))
    : null;
  const balanceDue = order.balance_due != null && Number.isFinite(Number(order.balance_due))
    ? Math.max(0, Number(order.balance_due))
    : paidAmount != null
      ? Math.max(0, totalAmount - paidAmount)
      : null;
  const shopName = escapeHtml(receiptSettings.shopName);
  const shopAddress = escapeHtml(receiptSettings.address);
  const shopGstNumber = escapeHtml(receiptSettings.gstNumber);
  const shopPhone = escapeHtml(receiptSettings.phone);
  const shopEmail = escapeHtml(receiptSettings.email);
  const footerMessage = escapeHtml(receiptSettings.footerMessage);
  const statusText = String(order.status || "Pending").trim();
  const normalizedStatus = statusText.toLowerCase();
  const statusTone = ["delivered", "completed"].includes(normalizedStatus)
    ? { bg: "#ecfdf5", border: "#a7f3d0", text: "#047857" }
    : ["cancelled", "canceled"].includes(normalizedStatus)
      ? { bg: "#fff1f2", border: "#fecdd3", text: "#be123c" }
      : ["shipped", "dispatched"].includes(normalizedStatus)
        ? { bg: "#f0f9ff", border: "#bae6fd", text: "#0369a1" }
        : { bg: "#f7eef5", border: "#e2c8db", text: "#4a0f35" };
  const paymentStatusText = String(order.payment_status || "—").trim();
  const normalizedPay = paymentStatusText.toLowerCase();
  const paymentTone = ["paid", "completed", "settled", "success"].includes(normalizedPay)
    ? { bg: "#ecfdf5", border: "#a7f3d0", text: "#047857" }
    : ["failed", "refunded", "cancelled"].includes(normalizedPay)
      ? { bg: "#fff1f2", border: "#fecdd3", text: "#be123c" }
      : { bg: "#fffbeb", border: "#fde68a", text: "#b45309" };

  const customerDetails = customers.length
    ? customers.map((customer) => `
        <div class="customer">
          <div class="customer-name">${escapeHtml(customer.name || order.customer_name || "Guest Customer")}</div>
          ${customer.phone ? `<div class="meta-line"><strong>Phone:</strong> ${escapeHtml(customer.phone)}</div>` : ""}
          ${customer.email ? `<div class="meta-line"><strong>Email:</strong> ${escapeHtml(customer.email)}</div>` : ""}
          ${formatCustomerAddress(customer) ? `<div class="address-line">${escapeHtml(formatCustomerAddress(customer))}</div>` : ""}
        </div>
      `).join("")
    : `<div class="customer">
        <div class="customer-name">${escapeHtml(order.customer_name || "Guest Customer")}</div>
        ${order.customer_phone ? `<div class="meta-line"><strong>Phone:</strong> ${escapeHtml(order.customer_phone)}</div>` : ""}
      </div>`;

  const rows = items.map((item, index) => {
    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    const variant = [item.color, item.size].filter(Boolean).map(escapeHtml).join(" / ");
    const productImageUrl = resolveItemImageUrl(item);
    const productName = escapeHtml(item.product_name || "Product");
    const fallbackLabel = escapeHtml(String(item.product_name || "P").trim().charAt(0).toUpperCase() || "P");
    return `
      <tr>
        <td class="sno">${index + 1}</td>
        <td>
          <div class="product-cell">
            ${productImageUrl
              ? `<img class="product-thumb" src="${escapeHtml(productImageUrl)}" alt="${productName}" onerror="this.style.display='none';this.nextElementSibling.style.display='flex';" /><span class="product-thumb-fallback" style="display:none;">${fallbackLabel}</span>`
              : `<span class="product-thumb-fallback">${fallbackLabel}</span>`}
            <div class="product-info">
              <div class="product-name">${productName}</div>
              ${item.category ? `<div class="product-cat">${escapeHtml(item.category)}</div>` : ""}
            </div>
          </div>
        </td>
        <td>${variant ? `<span class="variant-pill">${variant}</span>` : '<span class="muted">—</span>'}</td>
        <td class="number">${quantity}</td>
        <td class="number">${formatCurrency(price)}</td>
        <td class="number amount">${formatCurrency(quantity * price)}</td>
      </tr>
    `;
  }).join("");

  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>Order #${escapeHtml(orderNumber)}</title>
        <style>
          @page { size: A4; margin: 0; }
          * {
            box-sizing: border-box;
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
          }
          body {
            margin: 0;
            padding: 24px;
            background: #f6f3f6;
            color: #2b2129;
            font: 13px/1.5 -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
          }
          .sheet {
            max-width: 820px;
            margin: 0 auto;
            background: #ffffff;
            border: 1px solid #eadfce;
            border-radius: 14px;
            overflow: hidden;
            box-shadow: 0 10px 30px rgba(74, 15, 53, 0.08);
          }
          .top-accent {
            height: 6px;
            background: linear-gradient(90deg, #4a0f35 0%, #7a1f5c 55%, #d4a017 100%);
          }
          .sheet-body {
            padding: 26px 28px 24px;
          }
          header {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 24px;
            padding-bottom: 18px;
            border-bottom: 1px solid #eadfce;
          }
          .brand {
            display: flex;
            align-items: flex-start;
            gap: 16px;
            min-width: 0;
          }
          .logo-wrap {
            flex-shrink: 0;
            width: 84px;
            height: 84px;
            border: 1px solid #eadfce;
            border-radius: 12px;
            background: #fffdf7;
            padding: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .logo {
            display: block;
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
          }
          h1 {
            margin: 0 0 4px;
            color: #4a0f35;
            font-size: 21px;
            font-weight: 800;
            letter-spacing: -0.01em;
          }
          .shop-contact {
            margin: 2px 0;
            color: #6b5f68;
            font-size: 12px;
            line-height: 1.45;
          }
          .gstin-chip {
            display: inline-block;
            margin-top: 5px;
            padding: 2px 8px;
            border-radius: 6px;
            background: #fffaf0;
            border: 1px solid #eadfce;
            color: #4a0f35;
            font-size: 11px;
            font-weight: 700;
          }
          .order-meta {
            flex-shrink: 0;
            text-align: right;
            min-width: 210px;
          }
          .doc-label {
            margin: 0;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 0.16em;
            text-transform: uppercase;
            color: #7a1f5c;
          }
          .order-no {
            margin: 3px 0 6px;
            font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
            font-size: 16px;
            font-weight: 800;
            color: #2b2129;
          }
          .meta-date {
            margin: 0 0 8px;
            font-size: 12px;
            color: #6b5f68;
          }
          .badge {
            display: inline-block;
            padding: 3px 10px;
            border-radius: 999px;
            font-size: 11px;
            font-weight: 700;
            border: 1px solid;
          }
          .info-grid {
            display: grid;
            grid-template-columns: 1.25fr 1fr;
            gap: 14px;
            margin-top: 18px;
          }
          .info-card {
            border: 1px solid #eadfce;
            border-radius: 10px;
            background: #fffdf9;
            padding: 13px 15px;
          }
          .card-title {
            margin: 0 0 8px;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: #7a1f5c;
          }
          .customer + .customer {
            margin-top: 10px;
            padding-top: 10px;
            border-top: 1px dashed #eadfce;
          }
          .customer-name {
            font-size: 14px;
            font-weight: 700;
            color: #2b2129;
            margin-bottom: 3px;
          }
          .meta-line {
            font-size: 12px;
            color: #4f444d;
            margin: 2px 0;
          }
          .address-line {
            margin-top: 5px;
            font-size: 12px;
            color: #6b5f68;
            line-height: 1.45;
          }
          .detail-rows {
            display: grid;
            gap: 6px;
            font-size: 12px;
          }
          .detail-row {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 10px;
          }
          .detail-label { color: #6b5f68; }
          .detail-value { font-weight: 700; color: #2b2129; text-align: right; }
          .section-heading {
            margin: 20px 0 10px;
            font-size: 11px;
            font-weight: 800;
            letter-spacing: 0.14em;
            text-transform: uppercase;
            color: #4a0f35;
          }
          .table-wrap {
            border: 1px solid #eadfce;
            border-radius: 10px;
            overflow: hidden;
          }
          table {
            width: 100%;
            border-collapse: collapse;
          }
          th, td {
            padding: 10px 12px;
            border-bottom: 1px solid #f0e8df;
            text-align: left;
            vertical-align: middle;
          }
          tbody tr:last-child td {
            border-bottom: none;
          }
          tbody tr:nth-child(even) {
            background: #fdfbf8;
          }
          th {
            background: #4a0f35;
            color: #ffffff;
            font-size: 10px;
            font-weight: 800;
            letter-spacing: 0.08em;
            text-transform: uppercase;
          }
          .sno {
            width: 48px;
            text-align: center;
            color: #6b5f68;
            font-weight: 700;
          }
          th:first-child { text-align: center; }
          .product-cell {
            display: flex;
            align-items: center;
            gap: 10px;
          }
          .product-thumb {
            width: 44px;
            height: 44px;
            flex-shrink: 0;
            border-radius: 8px;
            border: 1px solid #eadfce;
            background: #fffdf7;
            object-fit: cover;
            display: block;
          }
          .product-thumb-fallback {
            width: 44px;
            height: 44px;
            flex-shrink: 0;
            border-radius: 8px;
            border: 1px solid #eadfce;
            background: #f7eef5;
            color: #4a0f35;
            font-size: 14px;
            font-weight: 800;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .product-info { min-width: 0; }
          .product-name {
            font-weight: 700;
            color: #2b2129;
          }
          .product-cat {
            margin-top: 2px;
            font-size: 11px;
            color: #7c6f78;
          }
          .variant-pill {
            display: inline-block;
            padding: 2px 8px;
            border-radius: 6px;
            border: 1px solid #eadfce;
            background: #fffdf7;
            font-size: 11px;
            font-weight: 600;
            color: #4a0f35;
          }
          .muted { color: #8c8089; }
          .number {
            text-align: right;
            white-space: nowrap;
            font-variant-numeric: tabular-nums;
          }
          .amount {
            font-weight: 800;
            color: #4a0f35;
          }
          .bottom-grid {
            display: grid;
            grid-template-columns: 1.1fr 0.9fr;
            gap: 16px;
            margin-top: 18px;
            align-items: start;
          }
          .notes-box {
            border: 1px dashed #dfd2c4;
            border-radius: 10px;
            background: #fffdf9;
            padding: 13px 15px;
            font-size: 12px;
            color: #6b5f68;
          }
          .notes-box strong { color: #2b2129; }
          .summary-box {
            border: 1px solid #eadfce;
            border-radius: 10px;
            background: #fffdf9;
            padding: 12px 15px;
          }
          .summary-row {
            display: flex;
            justify-content: space-between;
            gap: 16px;
            padding: 5px 0;
            font-size: 12.5px;
            color: #4f444d;
            font-variant-numeric: tabular-nums;
          }
          .summary-row span:last-child {
            font-weight: 700;
            color: #2b2129;
          }
          .summary-detail {
            padding-top: 0;
            font-size: 10.5px;
            color: #6b5f68;
          }
          .summary-detail span:last-child {
            font-weight: 400;
            color: #6b5f68;
          }
          .discount-row span:last-child { color: #047857; }
          .grand-total {
            margin-top: 8px;
            padding: 10px 12px;
            border-radius: 8px;
            background: #f7eef5;
            border: 1px solid #e2c8db;
            font-size: 15px;
            font-weight: 800;
            color: #4a0f35;
          }
          .grand-total span:last-child { color: #4a0f35; }
          footer {
            margin-top: 24px;
            padding-top: 14px;
            border-top: 1px solid #eadfce;
            text-align: center;
            color: #6b5f68;
            font-size: 12px;
          }
          .footer-sub {
            margin-top: 4px;
            font-size: 10.5px;
            color: #9a8d96;
          }
          @media print {
            body {
              padding: 12mm;
              background: #ffffff;
            }
            .sheet {
              max-width: none;
              border: none;
              border-radius: 0;
              box-shadow: none;
            }
            .sheet-body {
              padding: 14px 4px 8px;
            }
            tr {
              page-break-inside: avoid;
              break-inside: avoid;
            }
          }
        </style>
      </head>
      <body>
        <div class="sheet">
          <div class="top-accent"></div>
          <div class="sheet-body">
            <header>
              <div class="brand">
                ${logoUrl ? `<div class="logo-wrap"><img id="shop-logo" class="logo" src="${escapeHtml(logoUrl)}" alt="${shopName} logo" /></div>` : ""}
                <div>
                  <h1>${shopName}</h1>
                  ${shopAddress ? `<p class="shop-contact">${shopAddress}</p>` : ""}
                  ${shopPhone || shopEmail ? `<p class="shop-contact">${[shopPhone, shopEmail].filter(Boolean).join(" · ")}</p>` : ""}
                  ${shopGstNumber ? `<span class="gstin-chip">GSTIN: ${shopGstNumber}</span>` : ""}
                </div>
              </div>
              <div class="order-meta">
                <p class="doc-label">${escapeHtml(documentLabel)}</p>
                <p class="order-no">#${escapeHtml(orderNumber)}</p>
                <p class="meta-date">${escapeHtml(formatOrderDate(order.created_at))}</p>
                <span class="badge" style="background:${statusTone.bg};border-color:${statusTone.border};color:${statusTone.text};">
                  ${escapeHtml(statusText)}
                </span>
              </div>
            </header>

            <div class="info-grid">
              <div class="info-card">
                <p class="card-title">Billed &amp; Shipped To</p>
                ${customerDetails}
              </div>
              <div class="info-card">
                <p class="card-title">Order &amp; Payment Details</p>
                <div class="detail-rows">
                  ${isInvoice && order.order_no && String(order.order_no) !== String(orderNumber) ? `
                  <div class="detail-row">
                    <span class="detail-label">Order No</span>
                    <span class="detail-value">#${escapeHtml(order.order_no)}</span>
                  </div>` : ""}
                  <div class="detail-row">
                    <span class="detail-label">Order Type</span>
                    <span class="detail-value">${escapeHtml(order.order_type || "Dress Order")}</span>
                  </div>
                  <div class="detail-row">
                    <span class="detail-label">Payment Method</span>
                    <span class="detail-value">${escapeHtml(order.payment_method || "—")}</span>
                  </div>
                  <div class="detail-row">
                    <span class="detail-label">Payment Status</span>
                    <span class="badge" style="background:${paymentTone.bg};border-color:${paymentTone.border};color:${paymentTone.text};">
                      ${escapeHtml(paymentStatusText)}
                    </span>
                  </div>
                  ${order.courier_name || order.courier_number ? `
                  <div class="detail-row">
                    <span class="detail-label">Courier</span>
                    <span class="detail-value">${escapeHtml([order.courier_name, order.courier_number].filter(Boolean).join(" · "))}</span>
                  </div>` : ""}
                </div>
              </div>
            </div>

            <p class="section-heading">Order Items (${items.length})</p>
            <div class="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>S.No.</th>
                    <th>Product</th>
                    <th>Color / Size</th>
                    <th class="number">Qty</th>
                    <th class="number">Unit Price</th>
                    <th class="number">Amount</th>
                  </tr>
                </thead>
                <tbody>${rows || '<tr><td colspan="6" class="muted" style="text-align:center;padding:18px;">No item breakdown is available for this order.</td></tr>'}</tbody>
              </table>
            </div>

            <div class="bottom-grid">
              <div class="notes-box">
                <p class="card-title" style="margin-bottom:6px;">Summary Notes</p>
                <div><strong>Items count:</strong> ${items.length} product${items.length === 1 ? "" : "s"} (${items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0)} units)</div>
                ${order.invoice_no ? `<div style="margin-top:4px;"><strong>Invoice No:</strong> ${escapeHtml(order.invoice_no)}</div>` : ""}
                ${order.cancellation_reason ? `<div style="margin-top:4px;color:#be123c;"><strong>Cancellation Reason:</strong> ${escapeHtml(order.cancellation_reason)}</div>` : ""}
              </div>

              <div class="summary-box">
                <div class="summary-row"><span>Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
                <div class="summary-row">
                  <span>Coupon</span>
                  <span>${couponApplied
                    ? escapeHtml([couponName, couponCode && `(${couponCode})`].filter(Boolean).join(" ") || "Applied")
                    : discountAmount > 0
                      ? "Discount applied; coupon details unavailable"
                      : "No coupon applied"}</span>
                </div>
                ${discountAmount > 0 ? `
                  <div class="summary-row discount-row"><span>Discount</span><span>&minus;${formatCurrency(discountAmount)}</span></div>
                  <div class="summary-row summary-detail discount-row">
                    <span>Effective savings: ${discountPercent.toFixed(2)}% of subtotal</span>
                    <span></span>
                  </div>
                ` : ""}
                <div class="summary-row">
                  <span>${gstAmount > 0 || gstRate > 0
                    ? `GST (${escapeHtml(gstRate)}%, ${escapeHtml(taxMode)})`
                    : "GST"}</span>
                  <span>${formatCurrency(gstAmount)}</span>
                </div>
                <div class="summary-row summary-detail">
                  <span>${taxMode === "Tax Inclusive"
                    ? gstAmount === 0 && gstRate === 0
                      ? "No GST applied to this order."
                      : "Included in the discounted item total; not added again."
                    : gstAmount === 0 && gstRate === 0
                      ? "No GST applied to this order."
                      : "Added to the discounted subtotal."}</span>
                  <span></span>
                </div>
                ${`
                  <div class="summary-row"><span>Delivery</span><span>${formatCurrency(deliveryCharge)}</span></div>
                  ${[
                    ["Base delivery", deliveryBaseCharge],
                    ["Distance delivery", deliveryDistanceCharge],
                    ["Express delivery", deliveryExpressCharge],
                  ].filter(([, amount]) => amount != null).map(([label, amount]) =>
                    `<div class="summary-row summary-detail"><span>${label}</span><span>${formatCurrency(amount)}</span></div>`
                  ).join("")}
                  ${deliveryCharge === 0
                    ? `<div class="summary-row summary-detail"><span>${freeDelivery === true
                      ? "Free delivery applied: order met the configured minimum at checkout."
                      : "No delivery charge was recorded for this order."}</span><span></span></div>`
                    : ""}
                  ${deliveryDistanceKm != null
                    ? `<div class="summary-row summary-detail"><span>Delivery distance: ${escapeHtml(deliveryDistanceKm)} km${expressDelivery ? " · Express delivery selected" : ""}</span><span></span></div>`
                    : ""}
                `}
                <div class="summary-row grand-total"><span>Grand Total</span><span>${formatCurrency(totalAmount)}</span></div>
                ${isInvoice && paidAmount != null ? `<div class="summary-row" style="margin-top:6px;"><span>Paid</span><span style="color:#047857;">${formatCurrency(paidAmount)}</span></div>` : ""}
                ${isInvoice && balanceDue != null && balanceDue > 0 ? `<div class="summary-row"><span>Balance Due</span><span style="color:#be123c;">${formatCurrency(balanceDue)}</span></div>` : ""}
              </div>
            </div>

            <footer>
              <div>${footerMessage || "Thank you for shopping with us."}</div>
              <div class="footer-sub">${shopName} · Computer-generated ${isInvoice ? "invoice" : "order receipt"}</div>
            </footer>
          </div>
        </div>
      </body>
    </html>`;
};

export async function printOrder(order, options = {}) {
  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    toast.error("Allow pop-ups to print this document.");
    return;
  }

  let logoUrl;
  let html;
  try {
    const receiptSettings = await getReceiptSettings();
    logoUrl = resolveLogoUrl(receiptSettings.logoUrl);
    html = buildOrderPrintHtml(order, receiptSettings, logoUrl, options);
    printWindow.document.open();
    printWindow.document.write(html);
    printWindow.document.close();
    printWindow.focus();
  } catch (error) {
    printWindow.close();
    console.error("Could not load receipt settings or prepare the print document:", error);
    toast.error(error.response?.data?.message || error.message || "Could not load receipt settings for printing.");
    return;
  }

  if (options.routeToPrinterAgent) {
    try {
      const routedToPrinter = await printHtmlDocument(html, {
        context: options.printContext || "invoice",
        title: `${options.isInvoice ? "Bill" : "Order"} ${order.invoice_no || order.order_no || order.id || ""}`.trim(),
      });
      if (routedToPrinter) {
        printWindow.close();
        return;
      }
    } catch (printerError) {
      console.warn("Printer agent unavailable; falling back to browser print dialog:", printerError);
    }
  }

  let started = false;
  const startBrowserPrint = () => {
    if (started || printWindow.closed) return;
    started = true;
    try {
      printWindow.focus();
      printWindow.print();
    } catch (error) {
      console.error("Could not open the order print dialog:", error);
      toast.error("Could not open the order print dialog.");
    }
  };
  try {
    const pendingImages = Array.from(printWindow.document.images || []).filter((img) => !img.complete);
    if (pendingImages.length === 0) {
      printWindow.setTimeout(startBrowserPrint, 250);
    } else {
      Promise.all(
        pendingImages.map(
          (img) =>
            new Promise((resolve) => {
              img.addEventListener("load", resolve, { once: true });
              img.addEventListener("error", resolve, { once: true });
            })
        )
      ).then(() => {
        printWindow.setTimeout(startBrowserPrint, 100);
      });
      printWindow.setTimeout(startBrowserPrint, 1500);
    }
  } catch (error) {
    printWindow.close();
    console.error("Could not prepare the order print dialog:", error);
    toast.error("Could not open the order print dialog.");
  }
}
