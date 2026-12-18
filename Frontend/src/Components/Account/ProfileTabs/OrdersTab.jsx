import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  BadgeCheck,
  Box,
  Camera,
  CalendarDays,
  CircleX,
  Clock3,
  CreditCard,
  MapPin,
  PackageCheck,
  RefreshCw,
  ShoppingBag,
  Star,
  Truck,
  UserRound,
  X,
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../../../api";
import CustomSelect from "../../CustomSelect.jsx";
import { SkeletonBlock } from "../../CommenComponents/Skeletons";
import { formatCurrency } from "../../../utils/currency";
import { formatBusinessDayDeliveryWindow } from "../../../utils/deliveryDate";
import { resolveBackendImageUrl } from "../../Home/productDisplay";

const ORDER_STATUS_STYLES = {
  "Order Placed": { Icon: PackageCheck, className: "bg-violet-50 text-violet-700" },
  Confirmed: { Icon: BadgeCheck, className: "bg-indigo-50 text-indigo-700" },
  Processing: { Icon: Clock3, className: "bg-amber-50 text-amber-700" },
  Packed: { Icon: PackageCheck, className: "bg-purple-50 text-purple-700" },
  Shipped: { Icon: Truck, className: "bg-blue-50 text-blue-700" },
  Delivered: { Icon: Box, className: "bg-emerald-50 text-emerald-700" },
  Cancelled: { Icon: CircleX, className: "bg-rose-50 text-rose-700" },
};

const TRACKING_STEPS = ["Order Placed", "Confirmed", "Processing", "Packed", "Shipped", "Delivered"];

function getDisplayStatus(status) {
  switch (String(status || "").trim().toLowerCase()) {
    case "pending":
    case "new":
    case "order placed":
      return "Order Placed";
    case "confirmed":
      return "Confirmed";
    case "processing":
    case "tailoring":
      return "Processing";
    case "packed":
    case "packing":
      return "Packed";
    case "shipped":
    case "dispatched":
      return "Shipped";
    case "delivered":
    case "completed":
      return "Delivered";
    case "cancelled":
    case "canceled":
      return "Cancelled";
    default:
      return "Order Placed";
  }
}

function getStatusStyle(status) {
  return ORDER_STATUS_STYLES[getDisplayStatus(status)];
}

function getTrackingStep(status) {
  return TRACKING_STEPS.indexOf(getDisplayStatus(status)) + 1;
}

function formatOrderDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : date.toLocaleDateString(undefined, { day: "2-digit", month: "short", year: "numeric" });
}

function getOrderDeliveryDateRange(order) {
  const placedDate = new Date(order.created_at);
  return Number.isNaN(placedDate.getTime())
    ? null
    : formatBusinessDayDeliveryWindow(placedDate);
}

function getOrderItems(order) {
  return Array.isArray(order.items) ? order.items : [];
}

function getReviewableItems(order) {
  return getOrderItems(order).filter((item) => {
    const productId = Number(item?.product_id);
    return Number.isSafeInteger(productId) && productId > 0;
  });
}

function getItemCount(order) {
  return getOrderItems(order).reduce((total, item) => total + Number(item.quantity || 0), 0);
}

function getOrderSubtotal(order) {
  return Number(order.sub_total || 0);
}

function getItemImage(item) {
  return item?.images?.[0] ? resolveBackendImageUrl(item.images[0]) : "";
}

const OrdersTab = ({
  orderToOpen = null,
  initialOrders = null,
  modalOnly = false,
  onDetailsClose,
}) => {
  const [orders, setOrders] = useState(() => (
    Array.isArray(initialOrders) ? initialOrders : []
  ));
  const [loading, setLoading] = useState(() => !Array.isArray(initialOrders));
  const [error, setError] = useState("");
  const [selectedOrderId, setSelectedOrderId] = useState("");
  const [dismissedAutoOrderKey, setDismissedAutoOrderKey] = useState("");
  const [reviewOrder, setReviewOrder] = useState(null);
  const [reviewProductIndex, setReviewProductIndex] = useState(0);
  const [reviewName, setReviewName] = useState("");
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState("");
  const [reviewImageUrl, setReviewImageUrl] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [uploadingReviewImage, setUploadingReviewImage] = useState(false);
  const reviewSubmissionInFlightRef = useRef(false);

  const requestOrders = useCallback(async () => {
    const { data } = await api.get("/orders/my");
    if (!Array.isArray(data)) throw new Error("The orders response was not a list.");
    return data;
  }, []);

  useEffect(() => {
    if (Array.isArray(initialOrders)) return undefined;

    let active = true;
    requestOrders()
      .then((data) => {
        if (active) setOrders(data);
      })
      .catch((requestError) => {
        console.error("Could not load the signed-in customer's orders:", requestError);
        if (active) {
          setOrders([]);
          setError(
            requestError.response?.data?.message ||
            requestError.message ||
            "Could not load your orders.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [initialOrders, requestOrders]);

  const requestedOrder = orderToOpen
    ? orders.find((candidate) =>
      (orderToOpen.id && String(candidate.id) === orderToOpen.id) ||
        (orderToOpen.orderNo && candidate.order_no === orderToOpen.orderNo),
    )
    : null;
  const requestedOrderKey = orderToOpen?.requestId ||
    (orderToOpen ? `${orderToOpen.id || ""}:${orderToOpen.orderNo || ""}` : "");
  const selectedOrder = orders.find((order) => String(order.id) === selectedOrderId) ||
    (dismissedAutoOrderKey === requestedOrderKey ? null : requestedOrder);
  const closeOrderDetails = useCallback(() => {
    setSelectedOrderId("");
    setDismissedAutoOrderKey(requestedOrderKey);
    onDetailsClose?.();
  }, [onDetailsClose, requestedOrderKey]);

  useEffect(() => {
    if (!selectedOrder && !reviewOrder) return undefined;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (reviewOrder) {
        if (!submittingReview && !uploadingReviewImage) setReviewOrder(null);
      } else {
        closeOrderDetails();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [closeOrderDetails, reviewOrder, selectedOrder, submittingReview, uploadingReviewImage]);

  const openReviewDialog = (order) => {
    if (getDisplayStatus(order.status) !== "Delivered") return;
    setReviewOrder(order);
    setReviewProductIndex(0);
    setReviewName(order.customers?.[0]?.name || order.customer_name || "");
    setReviewRating(5);
    setReviewComment("");
    setReviewImageUrl("");
  };

  const uploadReviewImage = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error("Review image is too large. Maximum size is 5 MB.");
      return;
    }

    setUploadingReviewImage(true);
    try {
      const formData = new FormData();
      formData.append("image", file);
      const { data } = await api.post("/reviews/upload", formData);
      if (typeof data?.url !== "string" || !data.url.trim()) {
        throw new Error("The review image upload response did not include a URL.");
      }
      setReviewImageUrl(data.url);
      toast.success("Review image uploaded.");
    } catch (requestError) {
      console.error("Could not upload review image:", requestError);
      toast.error(requestError.response?.data?.message || requestError.message || "Could not upload review image.");
    } finally {
      setUploadingReviewImage(false);
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    if (reviewSubmissionInFlightRef.current) return;
    if (uploadingReviewImage) {
      toast.error("Please wait for the review image to finish uploading.");
      return;
    }
    if (!reviewOrder || getDisplayStatus(reviewOrder.status) !== "Delivered") {
      toast.error("You can review an order after it has been delivered.");
      return;
    }

    const reviewableItems = getReviewableItems(reviewOrder);
    const product = reviewableItems[reviewProductIndex];
    if (!product) {
      toast.error("This order does not contain a product that can be reviewed.");
      return;
    }
    if (!reviewName.trim() || !reviewComment.trim()) {
      toast.error("Please enter your name and review before submitting.");
      return;
    }

    reviewSubmissionInFlightRef.current = true;
    setSubmittingReview(true);
    try {
      const { data } = await api.post("/reviews", {
        order_id: Number(reviewOrder.id),
        user_name: reviewName.trim(),
        product_id: Number(product.product_id),
        product_name: product.product_name || "Ordered product",
        rating: reviewRating,
        comment: reviewComment.trim(),
        review_image: reviewImageUrl || null,
      });
      setOrders((currentOrders) => currentOrders.map((order) => (
        String(order.id) === String(reviewOrder.id)
          ? { ...order, review: data }
          : order
      )));
      setReviewOrder(null);
      setReviewName("");
      setReviewComment("");
      setReviewImageUrl("");
      toast.success(
        data?.status === "Published"
          ? "Thank you for sharing your review."
          : "Review submitted and awaiting approval.",
      );
    } catch (requestError) {
      console.error("Could not submit order review:", requestError);
      if (requestError.response?.status === 409) {
        try {
          setOrders(await requestOrders());
          setReviewOrder(null);
        } catch (refreshError) {
          console.error("Could not refresh orders after the review conflict:", refreshError);
        }
      }
      toast.error(requestError.response?.data?.message || "Could not submit your review.");
    } finally {
      reviewSubmissionInFlightRef.current = false;
      setSubmittingReview(false);
    }
  };

  const retryOrders = async () => {
    setLoading(true);
    setError("");
    try {
      setOrders(await requestOrders());
    } catch (requestError) {
      console.error("Could not load the signed-in customer's orders:", requestError);
      setOrders([]);
      setError(
        requestError.response?.data?.message ||
        requestError.message ||
        "Could not load your orders.",
      );
    } finally {
      setLoading(false);
    }
  };

  const selectedOrderStatus = selectedOrder ? getStatusStyle(selectedOrder.status) : null;
  const SelectedOrderStatusIcon = selectedOrderStatus?.Icon;
  const reviewDialogBusy = submittingReview || uploadingReviewImage;
  const selectedTrackingStep = selectedOrder ? getTrackingStep(selectedOrder.status) : 0;
  const selectedOrderStatusLabel = selectedOrder ? getDisplayStatus(selectedOrder.status) : "";
  const selectedOrderDeliveryDateRange = selectedOrder &&
    !["Delivered", "Cancelled"].includes(selectedOrderStatusLabel)
    ? getOrderDeliveryDateRange(selectedOrder)
    : null;
  const selectedItems = selectedOrder ? getOrderItems(selectedOrder) : [];
  const selectedCustomer = selectedOrder?.customers?.[0];
  const orderSubtotal = selectedOrder ? getOrderSubtotal(selectedOrder) : 0;
  const orderDiscount = Number(selectedOrder?.discount_amount || 0);
  const afterCouponSubtotal = Math.max(0, orderSubtotal - orderDiscount);
  const orderTax = Number(selectedOrder?.gst_amount || 0);
  const deliveryCharge = Number(selectedOrder?.delivery_charge || 0);
  const taxIncluded = selectedOrder?.tax_mode === "Tax Inclusive";
  const hasDeliveryBreakdown = selectedOrder?.delivery_base_charge != null &&
    selectedOrder?.delivery_distance_charge != null &&
    selectedOrder?.delivery_express_charge != null;
  const deliveryBaseCharge = Number(selectedOrder?.delivery_base_charge || 0);
  const deliveryDistanceCharge = Number(selectedOrder?.delivery_distance_charge || 0);
  const deliveryExpressCharge = Number(selectedOrder?.delivery_express_charge || 0);
  const deliveryDistanceKm = selectedOrder?.delivery_distance_km == null
    ? null
    : Number(selectedOrder.delivery_distance_km);
  const freeDelivery = Number(selectedOrder?.free_delivery) === 1;
  const expressDelivery = Number(selectedOrder?.express_delivery) === 1;

  return (
    <div className={modalOnly ? "" : "p-5 sm:p-7"}>
      <div className={modalOnly ? "hidden" : ""}>
      <div className="mb-5 border-b border-[#f0dfd4] pb-5">
        <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Order history</p>
        <h3 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Track and manage your orders</h3>
      </div>

      {loading ? (
        <div className="grid gap-4 xl:grid-cols-2" role="status" aria-label="Loading orders">
          {[0, 1, 2, 3].map((item) => (
            <article key={item} aria-hidden="true" className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#f0dfd4] bg-white p-3.5 shadow-sm sm:flex-row sm:items-center sm:p-4">
              <SkeletonBlock className="h-36 w-full shrink-0 rounded-xl sm:h-32 sm:w-28" />
              <div className="min-w-0 flex-1 space-y-3">
                <SkeletonBlock className="h-5 w-2/3" />
                <SkeletonBlock className="h-3 w-1/2" />
                <SkeletonBlock className="h-6 w-1/3 rounded-full" />
                <SkeletonBlock className="h-4 w-4/5" />
              </div>
              <SkeletonBlock className="h-10 w-28 shrink-0 rounded-full" />
            </article>
          ))}
        </div>
      ) : error ? (
        <div className="rounded-2xl border border-red-200 bg-white px-6 py-10 text-center" role="alert">
          <p className="text-sm font-semibold text-red-700">{error}</p>
          <button
            type="button"
            onClick={retryOrders}
            className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-full bg-[var(--brand-primary)] px-5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-dark)]"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Try again
          </button>
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-[#f0dfd4] bg-white px-6 py-12 text-center">
          <ShoppingBag size={30} className="mx-auto text-[var(--brand-primary)]" aria-hidden="true" />
          <p className="mt-3 text-sm text-[var(--brand-muted)]">No orders to show yet.</p>
          <Link to="/explore" className="mt-4 inline-flex min-h-10 items-center justify-center rounded-full bg-[var(--brand-primary)] px-5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-dark)]">
            Explore products
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-4 xl:grid-cols-2">
            {orders.map((order) => {
              const status = getStatusStyle(order.status);
              const StatusIcon = status.Icon;
              const items = getOrderItems(order);
              const previewItem = items[0];
              const image = getItemImage(previewItem);
              const itemName = items.length > 1
                ? `${previewItem?.product_name || "Product"} and ${items.length - 1} more`
                : previewItem?.product_name || "Order items";
              const itemCount = getItemCount(order);
              const deliveryDateRange = !["Delivered", "Cancelled"].includes(getDisplayStatus(order.status))
                ? getOrderDeliveryDateRange(order)
                : null;
              const canReview = getDisplayStatus(order.status) === "Delivered" &&
                getReviewableItems(order).length > 0 &&
                !order.review;
              return (
                <article key={order.id} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#f0dfd4] bg-white p-3.5 shadow-[0_5px_16px_rgba(74,15,53,0.06)] sm:flex-row sm:items-center sm:p-4">
                  {image ? (
                    <img
                      src={image}
                      alt={previewItem?.product_name || "Order item"}
                      className="h-36 w-full shrink-0 rounded-xl bg-[#f9eee5] object-cover sm:h-32 sm:w-28"
                    />
                  ) : (
                    <div className="flex h-36 w-full shrink-0 items-center justify-center rounded-xl bg-[#f9eee5] text-[var(--brand-primary)] sm:h-32 sm:w-28">
                      <PackageCheck size={30} aria-hidden="true" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-serif text-lg font-bold text-[var(--brand-primary-dark)]">
                      Order #{order.order_no || order.id}
                    </h3>
                    <p className="mt-1 text-sm text-[var(--brand-muted)]">Placed on: {formatOrderDate(order.created_at)}</p>
                    {deliveryDateRange && (
                      <p className="mt-1 text-xs font-semibold text-[var(--brand-primary)]">
                        Estimated delivery: {deliveryDateRange}
                      </p>
                    )}
                    <span className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${status.className}`}>
                      <StatusIcon size={14} aria-hidden="true" /> {getDisplayStatus(order.status)}
                    </span>
                    <p className="mt-3 truncate text-sm font-bold text-[var(--brand-primary-dark)]">
                      {itemCount} {itemCount === 1 ? "Item" : "Items"} <span className="px-1">·</span> {formatCurrency(Number(order.total_amount || 0))}
                    </p>
                    <p className="mt-1 truncate text-xs text-[var(--brand-muted)]">{itemName}</p>
                    {order.review && (
                      <div className="mt-3 rounded-xl border border-[var(--brand-gold)]/35 bg-[#fffaf2] p-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-xs font-bold text-[var(--brand-primary-dark)]">Your submitted review</p>
                          <span className="rounded-full bg-[var(--brand-gold)]/15 px-2.5 py-1 text-[10px] font-bold text-[var(--brand-primary-dark)]">
                            {order.review.status === "Pending" ? "Awaiting approval" : order.review.status}
                          </span>
                        </div>
                        <div className="mt-1 flex text-[var(--brand-gold)]" aria-label={`${order.review.rating} out of 5 stars`}>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <Star
                              key={star}
                              size={13}
                              className={star <= Number(order.review.rating) ? "fill-current" : "opacity-30"}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <p className="mt-1 whitespace-pre-line text-xs leading-5 text-[var(--brand-text)]">
                          {order.review.comment}
                        </p>
                        {order.review.review_image && (
                          <img
                            src={resolveBackendImageUrl(order.review.review_image)}
                            alt="Photo attached to your review"
                            loading="lazy"
                            className="mt-2 h-16 w-16 rounded-lg object-cover"
                          />
                        )}
                      </div>
                    )}
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                    {canReview && (
                      <button
                        type="button"
                        onClick={() => openReviewDialog(order)}
                        className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full bg-[var(--brand-primary)] px-3 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-dark)]"
                      >
                        <Star size={14} aria-hidden="true" />
                        Write review
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedOrderId(String(order.id));
                        setDismissedAutoOrderKey(requestedOrderKey);
                      }}
                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-full border border-[var(--brand-primary)]/50 px-4 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)] hover:text-white"
                    >
                      View Details <ArrowRight size={15} aria-hidden="true" />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
          <p className="mt-5 text-sm font-medium text-[var(--brand-muted)]">
            Showing 1–{orders.length} of {orders.length} orders
          </p>
        </>
      )}
      </div>

      {selectedOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[var(--brand-primary-dark)]/55 p-3 backdrop-blur-sm sm:p-5">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[var(--brand-gold)]/60 bg-[#fffaf7] shadow-[0_30px_90px_rgba(53,16,39,0.38)]"
          >
            <header className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[#8f176b] px-5 py-4 text-white sm:px-7">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white">
                  <ShoppingBag size={21} aria-hidden="true" />
                </span>
                <div className="min-w-0 border-l border-white/30 pl-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">
                    Order #{selectedOrder.order_no || selectedOrder.id}
                  </p>
                  <h2 id="order-details-title" className="font-serif text-xl font-bold sm:text-2xl">Order Details</h2>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                <span className={`hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold sm:inline-flex ${selectedOrderStatus.className}`}>
                  {SelectedOrderStatusIcon && <SelectedOrderStatusIcon size={14} aria-hidden="true" />}
                  {selectedOrderStatusLabel}
                </span>
                <button
                  type="button"
                  onClick={closeOrderDetails}
                  aria-label="Close order details"
                  className="rounded-full p-2 text-white/85 transition hover:bg-white/10 hover:text-white"
                >
                  <X size={21} aria-hidden="true" />
                </button>
              </div>
            </header>

            <div className="space-y-3 p-4 sm:space-y-4 sm:p-6">
              <section className="grid gap-3 rounded-xl border border-[#f2d9d4] bg-gradient-to-r from-[#fff1ed] to-[#fffaf7] p-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[var(--brand-primary)] shadow-sm">
                    <CalendarDays size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs text-[var(--brand-muted)]">Placed On</p>
                    <p className="text-sm font-bold text-[var(--brand-primary-dark)]">{formatOrderDate(selectedOrder.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-t border-[#edcbb9] pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[var(--brand-primary)] shadow-sm">
                    <CreditCard size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs text-[var(--brand-muted)]">Payment Method</p>
                    <p className="text-sm font-bold text-[var(--brand-primary-dark)]">
                      {selectedOrder.payment_method || "Not specified"} · {selectedOrder.payment_status || "Pending"}
                    </p>
                  </div>
                </div>
              </section>

              {selectedOrderDeliveryDateRange && (
                <section className="flex items-start gap-3 rounded-xl border border-[var(--brand-gold)]/35 bg-[#fffaf2] p-4">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[var(--brand-primary)] shadow-sm">
                    <Truck size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs text-[var(--brand-muted)]">Estimated delivery</p>
                    <p className="text-sm font-bold text-[var(--brand-primary-dark)]">{selectedOrderDeliveryDateRange}</p>
                    <p className="mt-1 text-xs leading-5 text-[var(--brand-muted)]">
                      Usually within 3–5 working days from the order date. It may arrive earlier or later depending on the courier.
                    </p>
                  </div>
                </section>
              )}

              <section className="rounded-xl border border-[#f2d9d4] bg-gradient-to-r from-[#fff5f2] to-[#fffaf7] p-4">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-serif text-base font-bold text-[var(--brand-primary-dark)]">
                    <Truck size={19} aria-hidden="true" /> Order Tracking
                  </h3>
                  <span className="rounded-full bg-[var(--brand-primary)]/10 px-3 py-1 text-[10px] font-bold text-[var(--brand-primary-dark)]">
                    Current: {selectedOrderStatusLabel}
                  </span>
                </div>
                {selectedOrderStatusLabel === "Cancelled" ? (
                  <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-semibold text-rose-700">
                    <CircleX size={20} aria-hidden="true" />
                    This order has been cancelled.
                  </div>
                ) : (
                  <div className="relative grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-6 sm:gap-x-0 sm:gap-y-0">
                    <div className="absolute left-[10%] right-[10%] top-3.5 hidden h-px bg-[var(--brand-primary)]/25 sm:block" />
                    <div
                      className="absolute left-[10%] top-3.5 hidden h-px bg-[var(--brand-primary)] sm:block"
                      style={{
                        width: `${((selectedTrackingStep - 1) / (TRACKING_STEPS.length - 1)) * 80}%`,
                      }}
                    />
                    {TRACKING_STEPS.map((step, index) => {
                      const complete = index < selectedTrackingStep;
                      const current = index === selectedTrackingStep - 1;
                      return (
                        <div key={step} className="relative z-[1] flex min-w-0 items-center gap-2 sm:flex-col sm:gap-0 sm:text-center">
                          <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-[11px] font-bold ${complete || current ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white" : "border-[var(--brand-primary)]/45 bg-white text-[var(--brand-primary)]"}`}>
                            {index + 1}
                          </span>
                          <span className="flex min-w-0 flex-col sm:items-center">
                            <span className={`text-[11px] font-semibold leading-4 sm:mt-2 sm:px-0.5 ${current ? "text-[var(--brand-primary-dark)]" : "text-[var(--brand-muted)]"}`}>
                              {step}
                            </span>
                            {current && <span className="mt-0.5 text-[9px] font-bold text-[var(--brand-primary)]">Current</span>}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]">
                    <UserRound size={18} aria-hidden="true" /> Customer Details
                  </h3>
                  <dl className="space-y-1.5 text-xs">
                    <div className="grid grid-cols-[7rem_1fr] gap-2">
                      <dt className="text-[var(--brand-muted)]">Full Name</dt>
                      <dd className="break-words font-medium text-[var(--brand-text)]">{selectedCustomer?.name || selectedOrder.customer_name || "Not provided"}</dd>
                    </div>
                    <div className="grid grid-cols-[7rem_1fr] gap-2">
                      <dt className="text-[var(--brand-muted)]">Email Address</dt>
                      <dd className="break-all font-medium text-[var(--brand-text)]">{selectedCustomer?.email || "Not provided"}</dd>
                    </div>
                    <div className="grid grid-cols-[7rem_1fr] gap-2">
                      <dt className="text-[var(--brand-muted)]">Phone Number</dt>
                      <dd className="font-medium text-[var(--brand-text)]">{selectedCustomer?.phone || selectedOrder.customer_phone || "Not provided"}</dd>
                    </div>
                  </dl>
                </section>
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]">
                    <MapPin size={18} aria-hidden="true" /> Delivery Address
                  </h3>
                  {selectedCustomer ? (
                    <p className="text-xs leading-5 text-[var(--brand-text)]">
                      {[selectedCustomer.address, selectedCustomer.city, selectedCustomer.district, selectedCustomer.state, selectedCustomer.pincode]
                        .filter(Boolean)
                        .join(", ")}
                    </p>
                  ) : (
                    <p className="text-xs text-[var(--brand-muted)]">No delivery address is available.</p>
                  )}
                </section>
              </div>

              <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]">
                  <ShoppingBag size={18} aria-hidden="true" /> Items ({getItemCount(selectedOrder)})
                </h3>
                <div className="space-y-3">
                  {selectedItems.map((item, index) => {
                    const image = getItemImage(item);
                    const quantity = Number(item.quantity || 0);
                    const unitPrice = Number(item.price || 0);
                    const lineTotal = unitPrice * quantity;
                    return (
                      <div key={`${selectedOrder.id}-${item.product_id || item.product_name}-${index}`} className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-3 gap-y-1 sm:flex sm:gap-3">
                        {image ? (
                          <img src={image} alt={item.product_name || "Ordered product"} className="h-16 w-16 shrink-0 rounded-lg bg-[#f9eee5] object-cover" />
                        ) : (
                          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-[#f9eee5] text-[var(--brand-primary)]">
                            <PackageCheck size={20} aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="break-words whitespace-normal text-sm font-bold leading-5 text-[var(--brand-primary-dark)]" title={item.product_name}>
                            {item.product_name}
                          </p>
                          <p className="mt-1 text-xs text-[var(--brand-primary)]">
                            Qty: {quantity}
                            {(item.color || item.size) && ` · ${[item.color, item.size].filter(Boolean).join(" · ")}`}
                          </p>
                          <p className="mt-1 text-[11px] font-medium text-[var(--brand-muted)]">
                            {quantity} × {formatCurrency(unitPrice)} = {formatCurrency(lineTotal)}
                          </p>
                        </div>
                        <p className="col-start-2 justify-self-end text-sm font-extrabold text-[var(--brand-primary-dark)] sm:shrink-0">
                          {formatCurrency(lineTotal)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="min-h-24 rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-2 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]">
                    <Truck size={18} aria-hidden="true" /> Shipment Details
                  </h3>
                  <p className="text-xs text-[var(--brand-primary)]">
                    {["Shipped", "Delivered"].includes(selectedOrderStatusLabel)
                      ? `Order status: ${selectedOrderStatusLabel}`
                      : "Tracking details will appear here when available."}
                  </p>
                  {(selectedOrder.courier_name || selectedOrder.courier_number) && (
                    <dl className="mt-2 space-y-1.5 text-xs">
                      {selectedOrder.courier_name && (
                        <div className="grid grid-cols-[7rem_1fr] gap-2">
                          <dt className="text-[var(--brand-muted)]">Courier Name</dt>
                          <dd className="break-words font-semibold text-[var(--brand-text)]">{selectedOrder.courier_name}</dd>
                        </div>
                      )}
                      {selectedOrder.courier_number && (
                        <div className="grid grid-cols-[7rem_1fr] gap-2">
                          <dt className="text-[var(--brand-muted)]">Tracking ID</dt>
                          <dd className="break-all font-semibold text-[var(--brand-text)]">{selectedOrder.courier_number}</dd>
                        </div>
                      )}
                    </dl>
                  )}
                </section>
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-2 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]">
                    <CreditCard size={18} aria-hidden="true" /> Payment Summary
                  </h3>
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--brand-muted)]">Subtotal</dt>
                      <dd className="font-medium text-[var(--brand-text)]">{formatCurrency(orderSubtotal)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--brand-muted)]">Coupon applied</dt>
                      <dd className="text-right font-medium text-[var(--brand-text)]">
                        {selectedOrder.coupon_code ||
                          (selectedOrder.coupon_id || selectedOrder.coupon_name
                            ? "Applied"
                            : Number(selectedOrder.discount_amount) > 0
                              ? "Discount applied; coupon details unavailable"
                              : "None")}
                        {selectedOrder.coupon_name && <span className="block text-[10px] text-[var(--brand-muted)]">{selectedOrder.coupon_name}</span>}
                      </dd>
                    </div>
                    {orderDiscount > 0 && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-[var(--brand-muted)]">Coupon discount</dt>
                        <dd className="font-medium text-green-700">−{formatCurrency(orderDiscount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--brand-muted)]">Subtotal after coupon</dt>
                      <dd className="font-medium text-[var(--brand-text)]">{formatCurrency(afterCouponSubtotal)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[var(--brand-muted)]">
                        GST ({selectedOrder.gst_rate || 0}%, {taxIncluded ? "Tax Inclusive" : "Tax Exclusive"})
                      </dt>
                      <dd className="font-medium text-[var(--brand-text)]">{formatCurrency(orderTax)}</dd>
                    </div>
                    <p className="text-right text-[10px] leading-4 text-[var(--brand-muted)]">
                      {orderTax === 0
                        ? "No GST was charged."
                        : taxIncluded
                          ? `${formatCurrency(orderTax)} GST is included in the after-coupon subtotal; it is not added again.`
                          : `${formatCurrency(afterCouponSubtotal)} × ${Number(selectedOrder.gst_rate || 0)}% = ${formatCurrency(orderTax)} GST added.`}
                    </p>
                    {hasDeliveryBreakdown ? (
                      <>
                        <div className="flex justify-between gap-3">
                          <dt className="text-[var(--brand-muted)]">Base delivery</dt>
                          <dd className="font-medium text-[var(--brand-text)]">
                            {freeDelivery && deliveryBaseCharge === 0 ? "Waived" : formatCurrency(deliveryBaseCharge)}
                          </dd>
                        </div>
                        {deliveryDistanceKm != null && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[var(--brand-muted)]">Distance charge ({deliveryDistanceKm.toFixed(2)} km)</dt>
                            <dd className="font-medium text-[var(--brand-text)]">
                              {freeDelivery && deliveryDistanceCharge === 0 ? "Waived" : formatCurrency(deliveryDistanceCharge)}
                            </dd>
                          </div>
                        )}
                        {(expressDelivery || deliveryExpressCharge > 0) && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[var(--brand-muted)]">Express delivery</dt>
                            <dd className="font-medium text-[var(--brand-text)]">
                              {freeDelivery && deliveryExpressCharge === 0 ? "Waived" : formatCurrency(deliveryExpressCharge)}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between gap-3">
                          <dt className="text-[var(--brand-muted)]">Delivery total</dt>
                          <dd className="font-medium text-[var(--brand-text)]">
                            {deliveryCharge === 0 ? "Free" : formatCurrency(deliveryCharge)}
                          </dd>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between gap-3">
                          <dt className="text-[var(--brand-muted)]">Delivery total</dt>
                          <dd className="font-medium text-[var(--brand-text)]">
                            {deliveryCharge === 0 ? "Free" : formatCurrency(deliveryCharge)}
                          </dd>
                        </div>
                        {deliveryDistanceKm != null && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[var(--brand-muted)]">Delivery distance</dt>
                            <dd className="font-medium text-[var(--brand-text)]">{deliveryDistanceKm.toFixed(2)} km</dd>
                          </div>
                        )}
                        {expressDelivery && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[var(--brand-muted)]">Express delivery</dt>
                            <dd className="font-medium text-[var(--brand-text)]">Selected</dd>
                          </div>
                        )}
                      </>
                    )}
                    <div className="flex justify-between gap-3 rounded-lg bg-[var(--brand-primary)]/10 px-2.5 py-2 font-bold text-[var(--brand-primary-dark)]">
                      <dt>Order Total</dt>
                      <dd>{formatCurrency(Number(selectedOrder.total_amount || 0))}</dd>
                    </div>
                    <p className="text-right text-[10px] leading-4 text-[var(--brand-muted)]">
                      Order total = {formatCurrency(afterCouponSubtotal)}
                      {taxIncluded
                        ? " (GST included)"
                        : ` + ${formatCurrency(orderTax)} GST`}
                      {` + ${formatCurrency(deliveryCharge)} delivery.`}
                    </p>
                  </dl>
                </section>
              </div>
            </div>
            <div className="flex justify-center border-t border-[#f0dfd4] px-5 py-4">
              <button
                type="button"
                onClick={closeOrderDetails}
                className="min-h-11 rounded-xl bg-[var(--brand-primary)] px-8 font-serif text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)]"
              >
                Close
              </button>
            </div>
          </section>
        </div>
      )}

      {reviewOrder && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-[var(--brand-primary-dark)]/60 p-3 backdrop-blur-sm sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget && !reviewDialogBusy) setReviewOrder(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-review-title"
            className="max-h-[94vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[var(--brand-gold)]/60 bg-[#fffaf7] shadow-[0_30px_90px_rgba(53,16,39,0.38)]"
          >
            <header className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[#8f176b] px-5 py-4 text-white">
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">
                  Order #{reviewOrder.order_no || reviewOrder.id}
                </p>
                <h2 id="order-review-title" className="font-serif text-xl font-bold">Write a review</h2>
              </div>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                disabled={reviewDialogBusy}
                aria-label="Close review form"
                className="rounded-full p-2 text-white/85 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
              >
                <X size={21} aria-hidden="true" />
              </button>
            </header>

            <form onSubmit={submitReview} className="space-y-4 p-4 sm:p-5">
              {getReviewableItems(reviewOrder).length > 1 ? (
                <div>
                  <label htmlFor="order-review-product" className="block text-xs font-bold text-[var(--brand-text)]">
                    Product
                  </label>
                  <CustomSelect
                    id="order-review-product"
                    value={reviewProductIndex}
                    onChange={(event) => setReviewProductIndex(Number(event.target.value))}
                    className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--brand-border)] bg-white px-3 text-sm text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                  >
                    {getReviewableItems(reviewOrder).map((item, index) => (
                      <option key={`${item.product_id}-${index}`} value={index}>
                        {item.product_name || "Ordered product"}
                      </option>
                    ))}
                  </CustomSelect>
                </div>
              ) : (
                <p className="text-sm font-semibold text-[var(--brand-primary-dark)]">
                  {getReviewableItems(reviewOrder)[0]?.product_name || "Ordered product"}
                </p>
              )}

              <div>
                <label htmlFor="order-review-name" className="block text-xs font-bold text-[var(--brand-text)]">
                  Your name
                </label>
                <input
                  id="order-review-name"
                  type="text"
                  value={reviewName}
                  onChange={(event) => setReviewName(event.target.value)}
                  maxLength={150}
                  required
                  autoComplete="name"
                  className="mt-1.5 min-h-11 w-full rounded-xl border border-[var(--brand-border)] bg-white px-3 text-sm text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                />
              </div>

              <div>
                <p className="text-xs font-bold text-[var(--brand-text)]">Your rating</p>
                <div className="mt-1 flex gap-1" role="radiogroup" aria-label="Choose a rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      role="radio"
                      aria-checked={reviewRating === star}
                      aria-label={`${star} star${star === 1 ? "" : "s"}`}
                      className="p-1 text-[var(--brand-gold)]"
                    >
                      <Star size={21} className={star <= reviewRating ? "fill-current" : ""} />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="order-review-comment" className="block text-xs font-bold text-[var(--brand-text)]">
                  Your review
                </label>
                <textarea
                  id="order-review-comment"
                  value={reviewComment}
                  onChange={(event) => setReviewComment(event.target.value)}
                  maxLength={2000}
                  rows={4}
                  required
                  placeholder="Share your experience with this product"
                  className="mt-1.5 w-full resize-y rounded-xl border border-[var(--brand-border)] bg-white p-3 text-sm text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                />
              </div>

              <div>
                <label htmlFor="order-review-image" className="flex items-center gap-1.5 text-xs font-bold text-[var(--brand-text)]">
                  <Camera size={15} aria-hidden="true" />
                  Add a photo <span className="font-normal text-[var(--brand-muted)]">(optional)</span>
                </label>
                <input
                  id="order-review-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={uploadReviewImage}
                  disabled={reviewDialogBusy}
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-[var(--brand-border)] bg-white text-xs text-[var(--brand-text)] file:mr-3 file:min-h-10 file:rounded-l-xl file:border-0 file:bg-[var(--brand-primary)] file:px-3 file:font-bold file:text-white hover:file:bg-[var(--brand-primary-dark)] disabled:cursor-wait disabled:opacity-60"
                />
                <p className="mt-1 text-[11px] text-[var(--brand-muted)]">JPG, PNG, or WebP · maximum 5 MB</p>
                {uploadingReviewImage && (
                  <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-[var(--brand-primary)]" role="status">
                    <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                    Uploading image…
                  </p>
                )}
                {reviewImageUrl && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-[var(--brand-border)] bg-white p-2">
                    <img
                      src={resolveBackendImageUrl(reviewImageUrl)}
                      alt="Review image preview"
                      className="h-16 w-16 rounded-lg object-cover"
                    />
                    <span className="min-w-0 flex-1 text-xs font-semibold text-[var(--brand-text)]">Photo ready to submit</span>
                    <button
                      type="button"
                      onClick={() => setReviewImageUrl("")}
                      disabled={reviewDialogBusy}
                      className="rounded-lg px-3 py-2 text-xs font-bold text-[var(--brand-danger)] hover:bg-rose-50 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2 border-t border-[#f0dfd4] pt-4">
                <button
                  type="button"
                  onClick={() => setReviewOrder(null)}
                  disabled={reviewDialogBusy}
                  className="min-h-10 rounded-xl border border-[var(--brand-border)] px-4 text-xs font-bold text-[var(--brand-text)] disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewDialogBusy}
                  className="min-h-10 rounded-xl bg-[var(--brand-primary)] px-5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-wait disabled:opacity-60"
                >
                  {uploadingReviewImage ? "Uploading image…" : submittingReview ? "Submitting…" : "Submit review"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
};

export default OrdersTab;
