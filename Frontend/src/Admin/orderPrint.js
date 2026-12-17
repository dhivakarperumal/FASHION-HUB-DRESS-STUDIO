import { toast } from "react-hot-toast";
import { formatCurrency } from "../utils/currency";
import { getReceiptSettings } from "./Pages/receiptSettings";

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

const buildOrderPrintHtml = (order, receiptSettings, logoUrl) => {
  const orderNumber = order.order_no || order.id;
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
  const gstRate = Math.max(0, Number(order.gst_rate) || 0);
  const gstAmount = Math.max(0, Number(order.gst_amount) || 0);
  const deliveryCharge = Math.max(0, Number(order.delivery_charge) || 0);
  const taxMode = order.tax_mode === "Tax Inclusive" ? "Tax Inclusive" : "Tax Exclusive";
  const calculatedTotal = Math.max(0, subtotal - discountAmount)
    + (taxMode === "Tax Exclusive" ? gstAmount : 0)
    + deliveryCharge;
  const storedTotal = Number(order.total_amount);
  const totalAmount = order.total_amount != null && Number.isFinite(storedTotal)
    ? storedTotal
    : calculatedTotal;
  const shopName = escapeHtml(receiptSettings.shopName);
  const shopAddress = escapeHtml(receiptSettings.address);
  const shopGstNumber = escapeHtml(receiptSettings.gstNumber);
  const shopPhone = escapeHtml(receiptSettings.phone);
  const shopEmail = escapeHtml(receiptSettings.email);
  const footerMessage = escapeHtml(receiptSettings.footerMessage);
  const customerDetails = customers.length
    ? customers.map((customer) => `
        <div class="customer">
          <strong>${escapeHtml(customer.name || order.customer_name || "Guest Customer")}</strong>
          ${customer.phone ? `<div>${escapeHtml(customer.phone)}</div>` : ""}
          ${customer.email ? `<div>${escapeHtml(customer.email)}</div>` : ""}
          ${formatCustomerAddress(customer) ? `<div>${escapeHtml(formatCustomerAddress(customer))}</div>` : ""}
        </div>
      `).join("")
    : `<div class="customer"><strong>${escapeHtml(order.customer_name || "Guest Customer")}</strong></div>`;
  const rows = items.map((item, index) => {
    const quantity = Number(item.quantity) || 0;
    const price = Number(item.price) || 0;
    const variant = [item.color, item.size].filter(Boolean).map(escapeHtml).join(" / ");
    return `
      <tr>
        <td>${index + 1}</td>
        <td><strong>${escapeHtml(item.product_name || "Product")}</strong>${item.category ? `<br /><small>${escapeHtml(item.category)}</small>` : ""}</td>
        <td>${variant || "—"}</td>
        <td class="number">${quantity}</td>
        <td class="number">${formatCurrency(price)}</td>
        <td class="number">${formatCurrency(quantity * price)}</td>
      </tr>
    `;
  }).join("");

  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="utf-8" />
        <title>Order ${escapeHtml(orderNumber)}</title>
        <style>
          * { box-sizing: border-box; }
          body { margin: 0; padding: 32px; color: #24202a; font: 14px Arial, sans-serif; }
          header { display: flex; justify-content: space-between; gap: 20px; padding-bottom: 16px; border-bottom: 2px solid #4a0f35; }
          .brand { display: flex; align-items: center; gap: 16px; }
          .logo { display: block; width: 96px; height: 76px; object-fit: contain; }
          h1 { margin: 0; color: #4a0f35; font-size: 24px; }
          h2 { margin: 24px 0 10px; font-size: 16px; }
          p { margin: 5px 0; }
          .muted, small, .shop-contact { color: #625a66; }
          .shop-contact { line-height: 1.5; }
          .order-meta { text-align: right; }
          .customers { display: flex; flex-wrap: wrap; gap: 24px; }
          .customer { min-width: 220px; line-height: 1.6; }
          table { width: 100%; margin-top: 12px; border-collapse: collapse; }
          th, td { padding: 9px 8px; border-bottom: 1px solid #ddd7df; text-align: left; vertical-align: top; }
          th { background: #f5f1f5; color: #4a0f35; font-size: 11px; text-transform: uppercase; }
          .number { text-align: right; white-space: nowrap; }
          .totals { display: flex; justify-content: flex-end; margin-top: 18px; }
          .summary { width: min(100%, 360px); }
          .summary-row { display: flex; justify-content: space-between; gap: 20px; padding: 6px 0; }
          .grand-total { margin-top: 6px; padding-top: 12px; border-top: 2px solid #4a0f35; font-size: 18px; font-weight: 700; }
          footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #ddd7df; text-align: center; color: #625a66; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <header>
          <div class="brand">
            ${logoUrl ? `<img id="shop-logo" class="logo" src="${escapeHtml(logoUrl)}" alt="${shopName} logo" />` : ""}
            <div>
              <h1>${shopName}</h1>
              ${shopAddress ? `<p class="shop-contact">${shopAddress}</p>` : ""}
              ${shopPhone ? `<p class="shop-contact">${shopPhone}</p>` : ""}
              ${shopEmail ? `<p class="shop-contact">${shopEmail}</p>` : ""}
              ${shopGstNumber ? `<p class="shop-contact"><strong>GSTIN:</strong> ${shopGstNumber}</p>` : ""}
            </div>
          </div>
          <div class="order-meta">
            <p>Order No: <strong>#${escapeHtml(orderNumber)}</strong></p>
            <p>Date: ${escapeHtml(formatOrderDate(order.created_at))}</p>
            <p>Status: <strong>${escapeHtml(order.status || "Pending")}</strong></p>
          </div>
        </header>
        <h2>Customer</h2>
        <div class="customers">${customerDetails}</div>
        <h2>Order items</h2>
        <table>
          <thead><tr><th>S.No.</th><th>Product</th><th>Color / Size</th><th class="number">Qty</th><th class="number">Unit price</th><th class="number">Amount</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="6">No item breakdown is available for this order.</td></tr>'}</tbody>
        </table>
        <div class="totals">
          <div class="summary">
            <div class="summary-row"><span>Subtotal</span><span>${formatCurrency(subtotal)}</span></div>
            ${discountAmount > 0 ? `<div class="summary-row"><span>Discount</span><span>&minus;${formatCurrency(discountAmount)}</span></div>` : ""}
            <div class="summary-row">
              <span>GST (${escapeHtml(gstRate)}%, ${escapeHtml(taxMode)}${taxMode === "Tax Inclusive" ? " — included" : ""})</span>
              <span>${formatCurrency(gstAmount)}</span>
            </div>
            <div class="summary-row"><span>Delivery</span><span>${formatCurrency(deliveryCharge)}</span></div>
            <div class="summary-row grand-total"><span>Total</span><span>${formatCurrency(totalAmount)}</span></div>
          </div>
        </div>
        <p>Payment method: ${escapeHtml(order.payment_method || "—")} · Payment status: ${escapeHtml(order.payment_status || "—")}</p>
        <footer>${footerMessage || "Thank you for shopping with us."}</footer>
      </body>
    </html>`;
};

export async function printOrder(order) {
  const printWindow = window.open("", "_blank", "width=900,height=700");
  if (!printWindow) {
    toast.error("Allow pop-ups to print this order.");
    return;
  }

  let logoUrl;
  try {
    const receiptSettings = await getReceiptSettings();
    logoUrl = resolveLogoUrl(receiptSettings.logoUrl);
    printWindow.document.open();
    printWindow.document.write(buildOrderPrintHtml(order, receiptSettings, logoUrl));
    printWindow.document.close();
    printWindow.focus();
  } catch (error) {
    printWindow.close();
    console.error("Could not load receipt settings or prepare the order print document:", error);
    toast.error(error.response?.data?.message || error.message || "Could not load receipt settings for printing.");
    return;
  }

  const startBrowserPrint = () => {
    if (printWindow.closed) return;
    try {
      printWindow.focus();
      printWindow.print();
    } catch (error) {
      console.error("Could not open the order print dialog:", error);
      toast.error("Could not open the order print dialog.");
    }
  };
  try {
    const logo = printWindow.document.getElementById("shop-logo");
    if (!logo || logo.complete) printWindow.setTimeout(startBrowserPrint, 250);
    else {
      logo.addEventListener("load", startBrowserPrint, { once: true });
      logo.addEventListener("error", startBrowserPrint, { once: true });
      printWindow.setTimeout(startBrowserPrint, 1000);
    }
  } catch (error) {
    printWindow.close();
    console.error("Could not prepare the order print dialog:", error);
    toast.error("Could not open the order print dialog.");
  }
}
