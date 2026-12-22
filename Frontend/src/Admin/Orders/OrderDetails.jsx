import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  CalendarDays,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  Package,
  Phone,
  Printer,
  RotateCw,
  ShoppingBag,
  Truck,
  UserRound,
  XCircle,
} from "lucide-react";
import CustomSelect from "../../Components/CustomSelect.jsx";
import { Link, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api";
import { printOrder } from "./orderPrint";
import { formatCurrency } from "../../utils/currency";
import { resolveBackendImageUrl } from "../../Components/Home/productDisplay";
import {
  CANCELLATION_REASONS,
  FORWARD_ORDER_STATUSES,
  getAvailableOrderStatuses,
  normalizeOrderStatus,
  paymentStatusClassName,
  statusClassName,
} from "./orderStatusHelpers";
import { CancellationModal, ShipmentModal } from "./OrderActionModals";
import { AdminDetailSkeleton } from "../Components/AdminSkeletons";

const formatDateTime = (value) => {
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

const formatAddress = (customer) => [
  customer.address,
  customer.city,
  customer.district,
  customer.state,
  customer.pincode,
].filter(Boolean).join(", ");

const getInitials = (name) => {
  const parts = String(name || "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "GC";
  return parts.slice(0, 2).map((part) => part[0].toUpperCase()).join("");
};

function OrderItemThumb({ images, name }) {
  const [failed, setFailed] = useState(false);
  const rawImage = Array.isArray(images)
    ? images[0]
    : typeof images === "string"
      ? images
      : "";
  const resolved = rawImage ? resolveBackendImageUrl(rawImage, "") : "";

  if (!resolved || failed) {
    return (
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] text-[var(--brand-primary)]/70">
        <Package size={20} aria-hidden="true" />
      </span>
    );
  }

  return (
    <img
      src={resolved}
      alt={name || "Ordered product"}
      onError={() => setFailed(true)}
      className="h-14 w-14 shrink-0 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] object-cover"
    />
  );
}

function OrderTimeline({ status }) {
  const normalized = normalizeOrderStatus(status);
  const isCancelled = normalized === "Cancelled";
  const activeIndex = FORWARD_ORDER_STATUSES.indexOf(normalized);
  const currentStep = activeIndex >= 0 ? activeIndex : 0;
  const progressPercent = FORWARD_ORDER_STATUSES.length > 1
    ? (currentStep / (FORWARD_ORDER_STATUSES.length - 1)) * 100
    : 0;

  if (isCancelled) {
    return (
      <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/80 px-4 py-3.5 text-rose-700">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-600">
          <XCircle size={19} aria-hidden="true" />
        </span>
        <div>
          <p className="text-sm font-extrabold">Order Cancelled</p>
          <p className="text-xs font-medium text-rose-600/90">
            Fulfillment has been stopped for this order.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-1">
      <div className="relative min-w-[600px] px-2 pt-1">
        <div className="absolute left-8 right-8 top-4 h-1 rounded-full bg-[var(--brand-border)]/70" />
        <div
          className="absolute left-8 top-4 h-1 rounded-full bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] transition-all duration-500"
          style={{ width: `calc((100% - 4rem) * ${progressPercent / 100})` }}
        />
        <div className="relative grid grid-cols-7 gap-2">
          {FORWARD_ORDER_STATUSES.map((step, index) => {
            const isComplete = index < currentStep;
            const isCurrent = index === currentStep;
            return (
              <div key={step} className="flex flex-col items-center text-center">
                <span
                  className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-extrabold transition-all ${
                    isComplete
                      ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white shadow-sm"
                      : isCurrent
                        ? "border-[var(--brand-primary-dark)] bg-[var(--brand-primary-dark)] text-white ring-4 ring-[var(--brand-primary)]/15 shadow-md"
                        : "border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-muted)]"
                  }`}
                >
                  {isComplete ? <Check size={14} strokeWidth={3} aria-hidden="true" /> : index + 1}
                </span>
                <span
                  className={`mt-2 text-[11px] font-bold leading-tight ${
                    isCurrent
                      ? "text-[var(--brand-primary-dark)]"
                      : isComplete
                        ? "text-[var(--brand-text)]"
                        : "text-[var(--brand-muted)]"
                  }`}
                >
                  {step}
                </span>
                {isCurrent && (
                  <span className="mt-1 rounded-full bg-[var(--brand-primary)]/10 px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-[var(--brand-primary)]">
                    Current
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function OrderDetails() {
  const { id } = useParams();
  const [refreshKey, setRefreshKey] = useState(0);
  const requestKey = `${id}:${refreshKey}`;
  const [state, setState] = useState({ key: "", order: null, error: "" });
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [shipmentModal, setShipmentModal] = useState(null);
  const [cancellationModal, setCancellationModal] = useState(null);
  const loading = state.key !== requestKey;

  useEffect(() => {
    let active = true;

    api.get("/orders", { params: { status: "all" } })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error("The orders response was not a list.");
        }
        const order = data.find((item) =>
          String(item.id) === id || String(item.order_no) === id
        );
        if (active) setState({ key: requestKey, order: order || null, error: "" });
      })
      .catch((error) => {
        console.error("Could not load order details:", error);
        if (active) {
          setState({
            key: requestKey,
            order: null,
            error: error.response?.data?.message || error.message || "Could not load order details.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [id, requestKey]);

  const updateOrderStatus = useCallback(async (orderId, status, details = null) => {
    setUpdatingStatus(true);
    try {
      await api.put(`/orders/${orderId}/status`, {
        status,
        courierName: details?.courierName,
        courierNumber: details?.courierNumber,
        cancellationReason: details?.cancellationReason,
        cancellationNotes: details?.cancellationNotes,
      });
      setState((previous) => ({
        ...previous,
        order: previous.order
          ? {
              ...previous.order,
              status,
              courier_name: details?.courierName ?? previous.order.courier_name,
              courier_number: details?.courierNumber ?? previous.order.courier_number,
              cancellation_reason: details?.cancellationReason ?? previous.order.cancellation_reason,
              cancellation_notes: details?.cancellationNotes ?? previous.order.cancellation_notes,
            }
          : null,
      }));
      toast.success(`Order status updated to ${status}.`);
      setRefreshKey((previous) => previous + 1);
      return true;
    } catch (requestError) {
      console.error("Could not update order status:", requestError);
      toast.error(requestError.response?.data?.message || "Could not update order status.");
      return false;
    } finally {
      setUpdatingStatus(false);
    }
  }, []);

  const handleStatusChange = useCallback((order, nextStatus) => {
    if (!getAvailableOrderStatuses(order.status).includes(nextStatus)) return;
    if (nextStatus === "Shipped" || nextStatus === "Delivered") {
      setShipmentModal({
        orderId: order.id,
        nextStatus,
        courierName: order.courier_name || "",
        courierNumber: order.courier_number || "",
        errors: {},
      });
      return;
    }
    if (nextStatus === "Cancelled") {
      setCancellationModal({
        orderId: order.id,
        cancellationReason: "",
        cancellationNotes: "",
        error: "",
      });
      return;
    }
    void updateOrderStatus(order.id, nextStatus);
  }, [updateOrderStatus]);

  const confirmShipment = useCallback(async () => {
    if (!shipmentModal) return;
    const courierName = shipmentModal.courierName.trim();
    const courierNumber = shipmentModal.courierNumber.trim();
    const errors = {};
    if (!courierName) errors.courierName = "Courier name is required.";
    if (!courierNumber) errors.courierNumber = "Courier number is required.";
    if (Object.keys(errors).length > 0) {
      setShipmentModal((previous) => ({ ...previous, errors }));
      return;
    }
    const updated = await updateOrderStatus(shipmentModal.orderId, shipmentModal.nextStatus, { courierName, courierNumber });
    if (updated) setShipmentModal(null);
  }, [shipmentModal, updateOrderStatus]);

  const confirmCancellation = useCallback(async () => {
    if (!cancellationModal) return;
    const cancellationReason = cancellationModal.cancellationReason;
    if (!CANCELLATION_REASONS.includes(cancellationReason)) {
      setCancellationModal((previous) => ({
        ...previous,
        error: "Select a cancellation reason.",
      }));
      return;
    }
    const updated = await updateOrderStatus(cancellationModal.orderId, "Cancelled", {
      cancellationReason,
      cancellationNotes: cancellationModal.cancellationNotes.trim(),
    });
    if (updated) setCancellationModal(null);
  }, [cancellationModal, updateOrderStatus]);

  const copyTrackingNumber = useCallback(async (value) => {
    if (!value) return;
    try {
      await navigator.clipboard.writeText(String(value));
      toast.success("Tracking number copied.");
    } catch {
      toast.error("Could not copy tracking number.");
    }
  }, []);

  const pricing = useMemo(() => {
    const order = state.order;
    if (!order) return null;
    const items = Array.isArray(order.items) ? order.items : [];
    const itemSubtotal = items.reduce((sum, item) => {
      const quantity = Number(item.quantity) || 0;
      const price = Number(item.price) || 0;
      return sum + quantity * price;
    }, 0);
    const totalUnits = items.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
    const storedSubtotal = Number(order.sub_total);
    const subtotal = order.sub_total != null && Number.isFinite(storedSubtotal)
      ? storedSubtotal
      : itemSubtotal;
    const discountAmount = Math.max(0, Number(order.discount_amount) || 0);
    const discountPercent = subtotal > 0 ? (discountAmount / subtotal) * 100 : 0;
    const afterCouponSubtotal = Math.max(0, subtotal - discountAmount);
    const gstRate = Math.max(0, Number(order.gst_rate) || 0);
    const gstAmount = Math.max(0, Number(order.gst_amount) || 0);
    const deliveryCharge = Math.max(0, Number(order.delivery_charge) || 0);
    const deliveryBaseCharge = order.delivery_base_charge == null ? null : Math.max(0, Number(order.delivery_base_charge) || 0);
    const deliveryDistanceCharge = order.delivery_distance_charge == null ? null : Math.max(0, Number(order.delivery_distance_charge) || 0);
    const deliveryExpressCharge = order.delivery_express_charge == null ? null : Math.max(0, Number(order.delivery_express_charge) || 0);
    const taxMode = order.tax_mode === "Tax Inclusive" ? "Tax Inclusive" : "Tax Exclusive";
    const calculatedTotal = afterCouponSubtotal
      + (taxMode === "Tax Exclusive" ? gstAmount : 0)
      + deliveryCharge;
    const storedTotal = Number(order.total_amount);
    const totalAmount = order.total_amount != null && Number.isFinite(storedTotal)
      ? storedTotal
      : calculatedTotal;
    const paidAmount = order.paid_amount != null && Number.isFinite(Number(order.paid_amount))
      ? Number(order.paid_amount)
      : null;
    const balanceDue = order.balance_due != null && Number.isFinite(Number(order.balance_due))
      ? Number(order.balance_due)
      : null;

    return {
      itemCount: items.length,
      totalUnits,
      subtotal,
      discountAmount,
      discountPercent,
      afterCouponSubtotal,
      couponApplied: Boolean(order.coupon_id || order.coupon_code || order.coupon_name),
      couponCode: order.coupon_code || "",
      couponName: order.coupon_name || "",
      gstRate,
      gstAmount,
      deliveryCharge,
      deliveryBaseCharge,
      deliveryDistanceCharge,
      deliveryExpressCharge,
      freeDelivery: order.free_delivery == null ? null : Boolean(order.free_delivery),
      deliveryDistanceKm: order.delivery_distance_km == null ? null : Number(order.delivery_distance_km),
      expressDelivery: Boolean(order.express_delivery),
      taxMode,
      totalAmount,
      paidAmount,
      balanceDue,
    };
  }, [state.order]);

  if (loading && !state.order) {
    return (
      <section className="mx-auto max-w-7xl space-y-5 pb-8">
        <div className="flex items-center justify-between gap-3">
          <Link
            to="/admin/orders/all"
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2 text-xs font-bold text-[var(--brand-text)] shadow-sm transition hover:border-[var(--brand-primary)]/40 hover:text-[var(--brand-primary)]"
          >
            <ArrowLeft size={15} aria-hidden="true" /> Back to All Orders
          </Link>
        </div>
        <AdminDetailSkeleton />
      </section>
    );
  }

  if (!loading && (state.error || !state.order)) {
    return (
      <section className="mx-auto max-w-7xl space-y-5 pb-8">
        <Link
          to="/admin/orders/all"
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2 text-xs font-bold text-[var(--brand-text)] shadow-sm transition hover:border-[var(--brand-primary)]/40 hover:text-[var(--brand-primary)]"
        >
          <ArrowLeft size={15} aria-hidden="true" /> Back to All Orders
        </Link>
        <div role="alert" className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/90 p-10 text-center shadow-sm">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-600">
            <XCircle size={24} aria-hidden="true" />
          </span>
          <h1 className="mt-3 text-lg font-extrabold text-rose-800">
            {state.error ? "Could not load order" : "Order not found"}
          </h1>
          <p className="mt-1 max-w-md text-sm text-rose-700">
            {state.error || `Order #${id} does not exist or may have been removed.`}
          </p>
          <div className="mt-5 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:brightness-110"
            >
              <RotateCw size={14} aria-hidden="true" /> Retry
            </button>
            <Link
              to="/admin/orders/all"
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2 text-xs font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-background)]"
            >
              View All Orders
            </Link>
          </div>
        </div>
      </section>
    );
  }

  const { order } = state;
  const customers = Array.isArray(order.customers) ? order.customers : [];
  const items = Array.isArray(order.items) ? order.items : [];
  const orderNumber = order.order_no || order.id;
  const normalizedStatus = normalizeOrderStatus(order.status) || order.status || "Pending";
  const availableNextStatuses = getAvailableOrderStatuses(order.status);
  const showCourierCard = Boolean(order.courier_name || order.courier_number)
    || ["shipped", "delivered", "completed"].includes(normalizedStatus.toLowerCase());
  const isCancelled = normalizedStatus.toLowerCase() === "cancelled";

  return (
    <section className="mx-auto max-w-7xl space-y-5 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Hero Order Banner */}
      <header className="relative overflow-hidden rounded-2xl border border-white/15 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-accent)] p-5 text-white shadow-[0_16px_36px_rgba(var(--brand-text-rgb),0.18)] sm:p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/70 to-transparent"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-4 right-4 text-white/[0.07]"
        >
          <ShoppingBag size={112} />
        </span>

        {/* Integrated Top Navigation & Actions */}
        <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-white/15 pb-4">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            <Link
              to="/admin/orders/all"
              className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/25 bg-white/12 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20"
            >
              <ArrowLeft size={15} aria-hidden="true" /> Back to Orders
            </Link>
            <nav aria-label="Breadcrumb" className="hidden min-w-0 items-center gap-2 text-xs font-semibold text-white/70 sm:flex">
              <Link to="/admin/orders/all" className="shrink-0 transition hover:text-white">
                Orders
              </Link>
              <span className="text-white/40">/</span>
              <span className="font-bold text-white/95">Order Details</span>
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/12 px-3.5 py-2 text-xs font-bold text-white backdrop-blur-sm transition hover:bg-white/20 disabled:opacity-50"
            >
              <RotateCw size={14} className={loading ? "animate-spin text-[var(--brand-gold-light)]" : ""} aria-hidden="true" />
              Refresh
            </button>
            <button
              type="button"
              onClick={() => void printOrder(order)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-[var(--brand-primary-dark)] shadow-sm transition hover:bg-[var(--brand-gold-light)]"
            >
              <Printer size={14} aria-hidden="true" />
              Print Order
            </button>
          </div>
        </div>

        <div className="relative z-10 flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-white/25 bg-white/15 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-white/95">
                {order.order_type || "Dress Order"}
              </span>
              {Boolean(order.express_delivery) && (
                <span className="rounded-full border border-[var(--brand-gold-light)]/50 bg-[var(--brand-gold-light)]/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--brand-gold-light)]">
                  Express Delivery
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <h1 className="break-all font-mono text-xl font-black tracking-tight text-white sm:break-normal sm:text-2xl lg:text-3xl">
                Order #{orderNumber}
              </h1>
              <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-extrabold shadow-sm ${statusClassName(normalizedStatus)}`}>
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                {normalizedStatus}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-medium text-white/85">
              <span className="inline-flex items-center gap-1.5">
                <CalendarDays size={14} aria-hidden="true" />
                Placed {formatDateTime(order.created_at)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <UserRound size={14} aria-hidden="true" />
                {order.customer_name || customers[0]?.name || "Guest Customer"}
              </span>
              {order.invoice_no && (
                <span className="inline-flex items-center gap-1.5 font-mono">
                  <FileText size={14} aria-hidden="true" />
                  {order.invoice_no}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {availableNextStatuses.length > 0 ? (
              <div className="flex items-center gap-2 rounded-xl border border-white/25 bg-black/20 px-3 py-1.5 backdrop-blur-sm">
                <span className="text-[10px] font-extrabold uppercase tracking-wider text-white/75">
                  Update Status
                </span>
                <CustomSelect
                  value=""
                  onChange={(event) => handleStatusChange(order, event.target.value)}
                  disabled={updatingStatus}
                  aria-label={`Update status for order #${orderNumber}`}
                  className="rounded-lg border border-white/25 bg-white px-2.5 py-1.5 text-xs font-bold text-[var(--brand-primary-dark)] outline-none transition focus:ring-2 focus:ring-[var(--brand-gold-light)] disabled:cursor-wait disabled:opacity-60"
                >
                  <option value="" disabled>
                    Move to…
                  </option>
                  {availableNextStatuses.map((statusOption) => (
                    <option key={statusOption} value={statusOption}>
                      {statusOption}
                    </option>
                  ))}
                </CustomSelect>
              </div>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-bold text-white/90">
                <CheckCircle2 size={14} aria-hidden="true" />
                Finalized ({normalizedStatus})
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Order Status Timeline */}
      <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <Truck size={17} aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-extrabold text-[var(--brand-text)]">Order Fulfillment Progress</h2>
              <p className="text-[11px] font-medium text-[var(--brand-muted)]">
                Current stage: <span className="font-bold text-[var(--brand-primary-dark)]">{normalizedStatus}</span>
              </p>
            </div>
          </div>

          {order.payment_status && (
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${paymentStatusClassName(order.payment_status)}`}>
              <CreditCard size={12} aria-hidden="true" />
              Payment: {order.payment_status}
            </span>
          )}
        </div>

        <OrderTimeline status={order.status} />
      </section>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <article className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">Order Total</p>
            <p className="mt-1.5 text-2xl font-black tabular-nums text-[var(--brand-primary-dark)]">
              {formatCurrency(pricing.totalAmount)}
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--brand-muted)]">
              {pricing.itemCount} {pricing.itemCount === 1 ? "product" : "products"} · {pricing.totalUnits} {pricing.totalUnits === 1 ? "unit" : "units"}
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
            <ShoppingBag size={18} aria-hidden="true" />
          </span>
        </article>

        <article className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">Payment</p>
            <p className="mt-1.5 truncate text-lg font-extrabold text-[var(--brand-text)]">
              {order.payment_method || "Not specified"}
            </p>
            <div className="mt-1.5">
              <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold capitalize ${paymentStatusClassName(order.payment_status)}`}>
                {order.payment_status || "Status unavailable"}
              </span>
            </div>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
            <CreditCard size={18} aria-hidden="true" />
          </span>
        </article>

        <article className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">Order Type</p>
            <p className="mt-1.5 truncate text-lg font-extrabold capitalize text-[var(--brand-text)]">
              {order.order_type || "Dress Order"}
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--brand-muted)]">
              {order.express_delivery
                ? "Express shipping"
                : order.delivery_distance_km != null
                  ? `${order.delivery_distance_km} km delivery`
                  : pricing.deliveryCharge > 0
                    ? `Delivery: ${formatCurrency(pricing.deliveryCharge)}`
                    : "Standard fulfillment"}
            </p>
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            <Package size={18} aria-hidden="true" />
          </span>
        </article>

        <article className="flex items-start justify-between gap-3 rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm">
          <div className="min-w-0">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">
              {pricing.paidAmount != null ? "Payment Balance" : "Customer"}
            </p>
            {pricing.paidAmount != null ? (
              <>
                <p className="mt-1.5 text-lg font-extrabold tabular-nums text-[var(--brand-text)]">
                  Paid {formatCurrency(pricing.paidAmount)}
                </p>
                <p className="mt-1 text-xs font-semibold tabular-nums text-[var(--brand-muted)]">
                  {pricing.balanceDue > 0 ? `Due: ${formatCurrency(pricing.balanceDue)}` : "Settled in full"}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1.5 truncate text-lg font-extrabold text-[var(--brand-text)]">
                  {customers[0]?.name || order.customer_name || "Guest Customer"}
                </p>
                <p className="mt-1 truncate text-xs font-medium text-[var(--brand-muted)]">
                  {customers[0]?.phone || order.customer_phone || "No phone recorded"}
                </p>
              </>
            )}
          </div>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <UserRound size={18} aria-hidden="true" />
          </span>
        </article>
      </div>

      {/* Main 2-Column Content */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Column: Items & Price Breakdown */}
        <div className="space-y-5 lg:col-span-8">
          <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--brand-border)] px-5 py-4">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                  <ShoppingBag size={16} aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[var(--brand-text)]">Ordered Items</h2>
                  <p className="text-xs font-medium text-[var(--brand-muted)]">
                    {pricing.itemCount} {pricing.itemCount === 1 ? "line item" : "line items"} · {pricing.totalUnits} total {pricing.totalUnits === 1 ? "qty" : "qty"}
                  </p>
                </div>
              </div>
            </div>

            {items.length ? (
              <>
                {/* Desktop / Tablet Table */}
                <div className="hidden overflow-x-auto sm:block">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead>
                      <tr className="bg-[var(--brand-background)] text-[11px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">
                        <th className="px-5 py-3.5">Product</th>
                        <th className="px-4 py-3.5">Variant</th>
                        <th className="px-4 py-3.5 text-right">Qty</th>
                        <th className="px-4 py-3.5 text-right">Unit Price</th>
                        <th className="px-5 py-3.5 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--brand-border)]/70">
                      {items.map((item, index) => {
                        const quantity = Number(item.quantity) || 0;
                        const price = Number(item.price) || 0;
                        const lineTotal = quantity * price;
                        return (
                          <tr
                            key={`${item.product_id || item.product_name}-${index}`}
                            className="transition-colors hover:bg-[var(--brand-background)]/60"
                          >
                            <td className="px-5 py-4">
                              <div className="flex items-center gap-3.5">
                                <OrderItemThumb images={item.images} name={item.product_name} />
                                <div className="min-w-0">
                                  {item.product_id ? (
                                    <Link
                                      to={`/admin/products/${item.product_id}`}
                                      className="font-bold text-[var(--brand-text)] transition hover:text-[var(--brand-primary)] hover:underline"
                                    >
                                      {item.product_name || "Product"}
                                    </Link>
                                  ) : (
                                    <p className="font-bold text-[var(--brand-text)]">{item.product_name || "Product"}</p>
                                  )}
                                  {item.category && (
                                    <p className="mt-1 inline-flex rounded-md bg-[var(--brand-background)] px-2 py-0.5 text-[11px] font-semibold text-[var(--brand-muted)]">
                                      {item.category}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-4">
                              {item.color || item.size ? (
                                <div className="flex flex-wrap gap-1.5">
                                  {item.color && (
                                    <span className="rounded-md border border-[var(--brand-border)] bg-[var(--brand-background)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-text)]">
                                      {item.color}
                                    </span>
                                  )}
                                  {item.size && (
                                    <span className="rounded-md border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/8 px-2 py-0.5 text-xs font-bold text-[var(--brand-primary-dark)]">
                                      {item.size}
                                    </span>
                                  )}
                                </div>
                              ) : (
                                <span className="text-xs text-[var(--brand-muted)]">—</span>
                              )}
                            </td>
                            <td className="px-4 py-4 text-right font-bold tabular-nums text-[var(--brand-text)]">
                              {quantity}
                            </td>
                            <td className="px-4 py-4 text-right font-medium tabular-nums text-[var(--brand-muted)]">
                              {formatCurrency(price)}
                            </td>
                            <td className="px-5 py-4 text-right font-extrabold tabular-nums text-[var(--brand-primary-dark)]">
                              {formatCurrency(lineTotal)}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Card List */}
                <div className="divide-y divide-[var(--brand-border)]/70 sm:hidden">
                  {items.map((item, index) => {
                    const quantity = Number(item.quantity) || 0;
                    const price = Number(item.price) || 0;
                    return (
                      <div key={`${item.product_id || item.product_name}-mobile-${index}`} className="flex items-start gap-3 p-4">
                        <OrderItemThumb images={item.images} name={item.product_name} />
                        <div className="min-w-0 flex-1">
                          {item.product_id ? (
                            <Link
                              to={`/admin/products/${item.product_id}`}
                              className="block truncate text-sm font-bold text-[var(--brand-text)] hover:text-[var(--brand-primary)]"
                            >
                              {item.product_name || "Product"}
                            </Link>
                          ) : (
                            <p className="truncate text-sm font-bold text-[var(--brand-text)]">{item.product_name || "Product"}</p>
                          )}
                          {item.category && (
                            <p className="mt-0.5 text-[11px] font-medium text-[var(--brand-muted)]">{item.category}</p>
                          )}
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
                            {item.color && (
                              <span className="rounded bg-[var(--brand-background)] px-1.5 py-0.5 font-semibold text-[var(--brand-text)]">
                                {item.color}
                              </span>
                            )}
                            {item.size && (
                              <span className="rounded bg-[var(--brand-primary)]/10 px-1.5 py-0.5 font-bold text-[var(--brand-primary-dark)]">
                                {item.size}
                              </span>
                            )}
                            <span className="text-[var(--brand-muted)]">
                              {quantity} × {formatCurrency(price)}
                            </span>
                          </div>
                        </div>
                        <p className="shrink-0 text-sm font-extrabold tabular-nums text-[var(--brand-primary-dark)]">
                          {formatCurrency(quantity * price)}
                        </p>
                      </div>
                    );
                  })}
                </div>

                {/* Order Amount Breakdown */}
                <div className="border-t border-[var(--brand-border)] bg-[var(--brand-background)]/45 px-5 py-5">
                  <div className="ml-auto max-w-sm space-y-2 text-sm">
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium text-[var(--brand-muted)]">Subtotal</span>
                      <span className="font-bold tabular-nums text-[var(--brand-text)]">
                        {formatCurrency(pricing.subtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium text-[var(--brand-muted)]">Coupon</span>
                      <span className="font-semibold text-[var(--brand-text)]">
                        {pricing.couponApplied
                          ? [pricing.couponName, pricing.couponCode && `(${pricing.couponCode})`].filter(Boolean).join(" ") || "Applied"
                          : pricing.discountAmount > 0
                            ? "Discount applied; coupon details unavailable"
                            : "No coupon applied"}
                      </span>
                    </div>
                    {pricing.discountAmount > 0 && (
                      <>
                        <div className="flex items-center justify-between gap-4">
                          <span className="font-medium text-[var(--brand-muted)]">Discount</span>
                          <span className="font-bold tabular-nums text-emerald-700">
                            −{formatCurrency(pricing.discountAmount)}
                          </span>
                        </div>
                        <p className="-mt-1 text-right text-xs text-[var(--brand-muted)]">
                          Effective savings: {pricing.discountPercent.toFixed(2)}% of subtotal
                        </p>
                      </>
                    )}
                    <div className="flex items-center justify-between gap-4 border-t border-[var(--brand-border)]/70 pt-2">
                      <span className="font-semibold text-[var(--brand-text)]">Subtotal after coupon</span>
                      <span className="font-bold tabular-nums text-[var(--brand-text)]">
                        {formatCurrency(pricing.afterCouponSubtotal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium text-[var(--brand-muted)]">
                        {pricing.gstAmount > 0 || pricing.gstRate > 0
                          ? `GST (${pricing.gstRate}%, ${pricing.taxMode === "Tax Inclusive" ? "inclusive" : "exclusive"})`
                          : "GST"}
                      </span>
                      <span className="font-bold tabular-nums text-[var(--brand-text)]">
                        {formatCurrency(pricing.gstAmount)}
                      </span>
                    </div>
                    <p className="-mt-1 text-right text-xs text-[var(--brand-muted)]">
                      {pricing.gstAmount === 0 && pricing.gstRate === 0
                        ? "No GST applied to this order."
                        : pricing.taxMode === "Tax Inclusive"
                          ? "Included in the discounted item total; not added again."
                          : "Added to the discounted subtotal."}
                    </p>
                    {[
                      ["Base delivery", pricing.deliveryBaseCharge],
                      ["Distance delivery", pricing.deliveryDistanceCharge],
                      ["Express delivery", pricing.deliveryExpressCharge],
                    ].filter(([, amount]) => amount != null).map(([label, amount]) => (
                      <div key={label} className="flex items-center justify-between gap-4 pl-3 text-xs">
                        <span className="text-[var(--brand-muted)]">{label}</span>
                        <span className="font-semibold tabular-nums text-[var(--brand-muted)]">
                          {formatCurrency(amount)}
                        </span>
                      </div>
                    ))}
                    <div className="flex items-center justify-between gap-4">
                      <span className="font-medium text-[var(--brand-muted)]">Delivery total</span>
                      <span className="font-bold tabular-nums text-[var(--brand-text)]">
                        {formatCurrency(pricing.deliveryCharge)}
                      </span>
                    </div>
                    {pricing.deliveryCharge === 0 && (
                      <p className="-mt-1 text-right text-xs text-[var(--brand-muted)]">
                        {pricing.freeDelivery === true
                          ? "Free delivery applied because the order met the configured minimum at checkout."
                          : "No delivery charge was recorded for this order."}
                      </p>
                    )}
                    {pricing.deliveryDistanceKm != null && (
                      <p className="-mt-1 text-right text-xs text-[var(--brand-muted)]">
                        Delivery distance: {pricing.deliveryDistanceKm} km
                        {pricing.expressDelivery ? " · Express delivery selected" : ""}
                      </p>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-4 rounded-xl border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/8 px-3.5 py-2.5">
                      <span className="text-sm font-extrabold text-[var(--brand-primary-dark)]">Grand Total</span>
                      <span className="text-lg font-black tabular-nums text-[var(--brand-primary-dark)]">
                        {formatCurrency(pricing.totalAmount)}
                      </span>
                    </div>
                    <p className="text-right text-xs leading-5 text-[var(--brand-muted)]">
                      Order total = {formatCurrency(pricing.afterCouponSubtotal)}
                      {pricing.taxMode === "Tax Inclusive"
                        ? " (GST included)"
                        : ` + ${formatCurrency(pricing.gstAmount)} GST`}
                      {` + ${formatCurrency(pricing.deliveryCharge)} delivery.`}
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center p-10 text-center">
                <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-background)] text-[var(--brand-muted)]">
                  <Package size={22} aria-hidden="true" />
                </span>
                <p className="mt-3 text-sm font-bold text-[var(--brand-text)]">No item breakdown available</p>
                <p className="mt-1 text-xs text-[var(--brand-muted)]">Line items were not recorded for this order.</p>
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Customer, Shipping & Status Details */}
        <aside className="space-y-5 lg:col-span-4">
          <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-sm">
            <div className="flex items-center gap-2.5 border-b border-[var(--brand-border)] px-5 py-4">
              <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                <UserRound size={16} aria-hidden="true" />
              </span>
              <h2 className="text-base font-extrabold text-[var(--brand-text)]">Customer Information</h2>
            </div>

            {customers.length ? (
              <div className="divide-y divide-[var(--brand-border)]/70">
                {customers.map((customer, index) => {
                  const displayName = customer.name || order.customer_name || "Guest Customer";
                  const fullAddress = formatAddress(customer);
                  return (
                    <article key={`${customer.customer_id || customer.phone || displayName}-${index}`} className="space-y-3.5 p-5">
                      <div className="flex items-center gap-3">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-xs font-black text-white shadow-sm">
                          {getInitials(displayName)}
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-extrabold text-[var(--brand-text)]">{displayName}</h3>
                          {customers.length > 1 && (
                            <p className="text-[11px] font-semibold text-[var(--brand-muted)]">Recipient #{index + 1}</p>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 text-xs">
                        {customer.phone && (
                          <a
                            href={`tel:${customer.phone}`}
                            className="flex items-center gap-2.5 font-semibold text-[var(--brand-text)] transition hover:text-[var(--brand-primary)]"
                          >
                            <Phone size={14} className="shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
                            <span>{customer.phone}</span>
                          </a>
                        )}
                        {customer.email && (
                          <a
                            href={`mailto:${customer.email}`}
                            className="flex items-center gap-2.5 break-all font-semibold text-[var(--brand-text)] transition hover:text-[var(--brand-primary)]"
                          >
                            <Mail size={14} className="shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
                            <span>{customer.email}</span>
                          </a>
                        )}
                      </div>

                      {fullAddress && (
                        <div className="rounded-xl border border-[var(--brand-border)]/80 bg-[var(--brand-background)]/65 p-3.5">
                          <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">
                            <MapPin size={12} className="text-[var(--brand-primary)]" aria-hidden="true" />
                            Delivery Address
                          </p>
                          <p className="text-xs font-medium leading-relaxed text-[var(--brand-text)]">
                            {fullAddress}
                          </p>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-3 p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-xs font-black text-white">
                    {getInitials(order.customer_name || "Guest Customer")}
                  </span>
                  <div className="min-w-0">
                    <h3 className="truncate text-sm font-extrabold text-[var(--brand-text)]">
                      {order.customer_name || "Guest Customer"}
                    </h3>
                    {order.customer_phone && (
                      <p className="text-xs font-medium text-[var(--brand-muted)]">{order.customer_phone}</p>
                    )}
                  </div>
                </div>
                <p className="rounded-xl border border-dashed border-[var(--brand-border)] bg-[var(--brand-background)]/50 p-3 text-xs text-[var(--brand-muted)]">
                  Full delivery address details are not available for this order.
                </p>
              </div>
            )}
          </section>

          {showCourierCard && (
            <section className="overflow-hidden rounded-2xl border border-sky-200/80 bg-[var(--brand-surface)] shadow-sm">
              <div className="flex items-center justify-between gap-2 border-b border-sky-100 bg-sky-50/70 px-5 py-3.5">
                <div className="flex items-center gap-2">
                  <Truck size={16} className="text-sky-700" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold text-sky-950">Courier & Tracking</h2>
                </div>
                <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-sky-700">
                  {normalizedStatus}
                </span>
              </div>
              <div className="space-y-3 p-5">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">
                    Courier Partner
                  </p>
                  <p className="mt-1 text-sm font-bold text-[var(--brand-text)]">
                    {order.courier_name || "Not specified"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--brand-muted)]">
                    Tracking Number
                  </p>
                  <div className="mt-1 flex items-center justify-between gap-2">
                    <p className="truncate font-mono text-sm font-extrabold text-[var(--brand-primary-dark)]">
                      {order.courier_number || "Not assigned"}
                    </p>
                    {order.courier_number && (
                      <button
                        type="button"
                        onClick={() => void copyTrackingNumber(order.courier_number)}
                        aria-label="Copy tracking number"
                        className="inline-flex items-center gap-1 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-background)] px-2.5 py-1 text-[11px] font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"
                      >
                        <Copy size={12} aria-hidden="true" /> Copy
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {isCancelled && (order.cancellation_reason || order.cancellation_notes) && (
            <section className="overflow-hidden rounded-2xl border border-rose-200 bg-rose-50/60 shadow-sm">
              <div className="flex items-center gap-2 border-b border-rose-200/80 bg-rose-100/60 px-5 py-3.5">
                <XCircle size={16} className="text-rose-700" aria-hidden="true" />
                <h2 className="text-sm font-extrabold text-rose-900">Cancellation Details</h2>
              </div>
              <div className="space-y-2.5 p-5">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700/80">Reason</p>
                  <p className="mt-1 text-sm font-extrabold text-rose-950">
                    {order.cancellation_reason || "No reason specified"}
                  </p>
                </div>
                {order.cancellation_notes && (
                  <div>
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700/80">Notes</p>
                    <p className="mt-1 whitespace-pre-wrap text-xs font-medium leading-relaxed text-rose-900">
                      {order.cancellation_notes}
                    </p>
                  </div>
                )}
              </div>
            </section>
          )}
        </aside>
      </div>

      <ShipmentModal
        modal={shipmentModal}
        saving={Boolean(shipmentModal && updatingStatus)}
        onChange={setShipmentModal}
        onClose={() => setShipmentModal(null)}
        onConfirm={() => void confirmShipment()}
      />

      <CancellationModal
        modal={cancellationModal}
        saving={Boolean(cancellationModal && updatingStatus)}
        onChange={setCancellationModal}
        onClose={() => setCancellationModal(null)}
        onConfirm={() => void confirmCancellation()}
      />
    </section>
  );
}

export default OrderDetails;
