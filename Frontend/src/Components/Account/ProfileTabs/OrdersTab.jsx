import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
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
import {
  profileGlassCardClass,
  profileInputClass,
  profileModalCloseBtnClass,
  profileModalShellClass,
  profileRoyalHeaderClass,
} from "./profileStyles";
import { FiligreeDivider, RoyalHeaderBadge, RoyalHeaderSwoop } from "./ProfileThemeElements";

const ORDER_STATUS_STYLES = {
  "Order Placed": { Icon: PackageCheck, className: "border border-violet-200/80 bg-violet-50/90 text-violet-800" },
  Confirmed: { Icon: BadgeCheck, className: "border border-indigo-200/80 bg-indigo-50/90 text-indigo-800" },
  Processing: { Icon: Clock3, className: "border border-amber-300/80 bg-amber-50/90 text-amber-800" },
  Packed: { Icon: PackageCheck, className: "border border-purple-200/80 bg-purple-50/90 text-purple-800" },
  Shipped: { Icon: Truck, className: "border border-blue-200/80 bg-blue-50/90 text-blue-800" },
  Delivered: { Icon: Box, className: "border border-emerald-200/80 bg-emerald-50/90 text-emerald-800" },
  Cancelled: { Icon: CircleX, className: "border border-rose-200/80 bg-rose-50/90 text-rose-800" },
};

const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very Good",
  5: "Excellent",
};

const TRACKING_STEPS = ["Order Placed", "Confirmed", "Processing", "Packed", "Shipped", "Delivered"];

const ORDER_DETAILS_HEADER_BASE_CLASS =
  "flex items-center gap-2.5 border-b px-4 py-2.5";

const ORDER_DETAILS_HEADER_CLASSES = {
  tracking: `${ORDER_DETAILS_HEADER_BASE_CLASS} border-[#e8cc78] bg-gradient-to-r from-[#fff8d8] via-[#fffdf4] to-[#fef2c7]`,
  customer: `${ORDER_DETAILS_HEADER_BASE_CLASS} border-[#e7bdc5] bg-gradient-to-r from-[#fff1f3] via-[#fffafa] to-[#fce8ec]`,
  delivery: `${ORDER_DETAILS_HEADER_BASE_CLASS} border-[#bdd8e8] bg-gradient-to-r from-[#eef8ff] via-[#fbfdff] to-[#e5f3fb]`,
  items: `${ORDER_DETAILS_HEADER_BASE_CLASS} border-[#b9dccb] bg-gradient-to-r from-[#edf9f3] via-[#fbfffd] to-[#e3f4eb]`,
  shipment: `${ORDER_DETAILS_HEADER_BASE_CLASS} border-[#b8dce0] bg-gradient-to-r from-[#edfafa] via-[#fbffff] to-[#e3f4f5]`,
  payment: `${ORDER_DETAILS_HEADER_BASE_CLASS} border-[#e7c8b2] bg-gradient-to-r from-[#fff4e9] via-[#fffafa] to-[#fcebdc]`,
};

const ORDER_DETAILS_HEADER_ICON_CLASS =
  "flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#d9ae57]/70 bg-white/80 text-[#6e164c]";

const ORDER_DETAILS_HEADER_TITLE_CLASS =
  "font-serif text-[15.5px] font-bold text-[#4a0b33]";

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
        <div>
          <p className="inline-flex items-center rounded-full border border-[#e3ba5a]/80 bg-gradient-to-r from-[#fef2c7] via-[#fae39a] to-[#f8db84] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#470a30]">
            Order history
          </p>
          <h3 className="mt-1.5 font-serif text-2xl font-bold text-[#4a0b33]">
            Track and manage your orders
          </h3>
        </div>

        <FiligreeDivider className="my-5" />

        {loading ? (
          <div className="grid gap-4 xl:grid-cols-2" role="status" aria-label="Loading orders">
            {[0, 1, 2, 3].map((item) => (
              <article key={item} aria-hidden="true" className={`${profileGlassCardClass} flex min-w-0 flex-col gap-4 p-3.5 sm:flex-row sm:items-center sm:p-4`}>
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
          <div className={`${profileGlassCardClass} px-6 py-10 text-center`} role="alert">
            <p className="text-sm font-semibold text-[#9b2c2c]">{error}</p>
            <button
              type="button"
              onClick={retryOrders}
              className="luxury-card-btn-gold mt-4 inline-flex min-h-10 items-center gap-2 rounded-full px-5 text-xs font-bold text-[#3d0728] transition hover:-translate-y-0.5"
            >
              <RefreshCw size={14} aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : orders.length === 0 ? (
          <div className="rounded-[18px] border-[1.5px] border-dashed border-[#d9ae57] bg-gradient-to-b from-[#fffdf9]/85 to-[#faefe0]/75 px-6 py-12 text-center backdrop-blur-md">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#e2b85b] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a] shadow-md">
              <ShoppingBag size={22} aria-hidden="true" />
            </span>
            <p className="mt-3 font-serif text-[18px] font-bold text-[#4a0b33]">No orders to show yet</p>
            <p className="mt-1 text-[13px] text-[#6f4f58]">Explore our collection to find your next favorite style.</p>
            <Link
              to="/explore"
              className="luxury-card-btn mt-5 inline-flex min-h-11 items-center justify-center rounded-full px-6 text-xs font-bold text-white transition hover:-translate-y-0.5"
            >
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
                  <article
                    key={order.id}
                    className={`${profileGlassCardClass} flex min-w-0 flex-col gap-4 p-3.5 transition duration-200 hover:-translate-y-0.5 hover:border-[#c99635] hover:shadow-[0_14px_28px_-12px_rgba(74,15,53,0.22)] sm:flex-row sm:items-center sm:p-4`}
                  >
                    {image ? (
                      <div className="h-36 w-full shrink-0 overflow-hidden rounded-xl border-[1.5px] border-[#dfc082] bg-[#f7ece0] p-[2px] sm:h-32 sm:w-28">
                        <img
                          src={image}
                          alt={previewItem?.product_name || "Order item"}
                          className="h-full w-full rounded-[9px] object-cover object-top"
                        />
                      </div>
                    ) : (
                      <div className="flex h-36 w-full shrink-0 items-center justify-center rounded-xl border-[1.5px] border-[#dfc082] bg-gradient-to-br from-[#fcf1df] to-[#f4e2c5] text-[#6e164c] sm:h-32 sm:w-28">
                        <PackageCheck size={30} aria-hidden="true" />
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <h3 className="truncate font-serif text-[18px] font-bold text-[#4a0b33]">
                        Order #{order.order_no || order.id}
                      </h3>
                      <p className="mt-0.5 text-[12.5px] font-medium text-[#6f4f58]">
                        Placed on: {formatOrderDate(order.created_at)}
                      </p>
                      {deliveryDateRange && (
                        <p className="mt-1 text-[11.5px] font-bold text-[#6e164c]">
                          Estimated delivery: {deliveryDateRange}
                        </p>
                      )}
                      <span className={`mt-2.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11.5px] font-bold shadow-sm ${status.className}`}>
                        <StatusIcon size={13} aria-hidden="true" />
                        {getDisplayStatus(order.status)}
                      </span>
                      <p className="mt-2.5 truncate text-[13.5px] font-extrabold tabular-nums text-[#4a0b33]">
                        {itemCount} {itemCount === 1 ? "Item" : "Items"}
                        <span className="px-1.5 text-[#c99021]">·</span>
                        {formatCurrency(Number(order.total_amount || 0))}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-[#755e59]">{itemName}</p>

                      {order.review && (
                        <div className="mt-3 rounded-xl border border-[#d9ae57]/70 bg-gradient-to-r from-[#fff8e8]/95 to-[#faeec9]/80 p-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-[11.5px] font-bold text-[#4a0b33]">Your submitted review</p>
                            <span className="rounded-full border border-[#e3ba5a] bg-[#fff5d8] px-2.5 py-0.5 text-[10px] font-bold text-[#530d3b]">
                              {order.review.status === "Pending" ? "Awaiting approval" : order.review.status}
                            </span>
                          </div>
                          <div className="mt-1 flex text-[#e6aa28]" aria-label={`${order.review.rating} out of 5 stars`}>
                            {[1, 2, 3, 4, 5].map((star) => (
                              <Star
                                key={star}
                                size={13}
                                className={star <= Number(order.review.rating) ? "fill-current" : "opacity-30"}
                                aria-hidden="true"
                              />
                            ))}
                          </div>
                          <p className="mt-1 whitespace-pre-line text-xs leading-5 text-[#3d2532]">
                            {order.review.comment}
                          </p>
                          {order.review.review_image && (
                            <img
                              src={resolveBackendImageUrl(order.review.review_image)}
                              alt="Photo attached to your review"
                              loading="lazy"
                              className="mt-2 h-16 w-16 rounded-lg border border-[#dfc082] object-cover"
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
                          className="luxury-card-btn inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold text-white transition hover:-translate-y-0.5"
                        >
                          <Star size={13} className="fill-current text-[#f7da8a]" aria-hidden="true" />
                          Write review
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOrderId(String(order.id));
                          setDismissedAutoOrderKey(requestedOrderKey);
                        }}
                        className="luxury-card-btn-gold inline-flex min-h-10 items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold text-[#3d0728] transition hover:-translate-y-0.5"
                      >
                        View Details
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
            <p className="mt-5 text-[12.5px] font-semibold text-[#755e59]">
              Showing 1–{orders.length} of {orders.length} orders
            </p>
          </>
        )}
      </div>

      {selectedOrder && createPortal(
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2a061c]/55 p-3 backdrop-blur-[4px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeOrderDetails();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className={`${profileModalShellClass} flex max-h-[94vh] w-full max-w-4xl flex-col`}
          >
            <header className={`${profileRoyalHeaderClass} flex shrink-0 items-center justify-between gap-4 px-5 py-3.5 sm:px-7`}>
              <RoyalHeaderSwoop />
              <div className="relative z-10 flex min-w-0 items-center gap-3">
                <RoyalHeaderBadge icon={ShoppingBag} size={18} />
                <div className="min-w-0 border-l border-[#f3d17a]/40 pl-3.5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#f5dfb2]">
                    Order #{selectedOrder.order_no || selectedOrder.id}
                  </p>
                  <h2 id="order-details-title" className="font-serif text-[20px] font-bold leading-tight text-[#fff9f0] sm:text-[23px]">
                    Order Details
                  </h2>
                </div>
              </div>
              <div className="relative z-10 flex shrink-0 items-center gap-2 sm:gap-3">
                <span className={`hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold shadow-sm sm:inline-flex ${selectedOrderStatus.className}`}>
                  {SelectedOrderStatusIcon && <SelectedOrderStatusIcon size={14} aria-hidden="true" />}
                  {selectedOrderStatusLabel}
                </span>
                <button
                  type="button"
                  onClick={closeOrderDetails}
                  aria-label="Close order details"
                  className={profileModalCloseBtnClass}
                >
                  <X size={15} strokeWidth={2.5} aria-hidden="true" />
                </button>
              </div>
            </header>

            <div className="space-y-4 overflow-y-auto p-4 sm:p-6">
              <section className={`${profileGlassCardClass} grid gap-3 p-4 sm:grid-cols-2`}>
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e3ba5a] bg-gradient-to-b from-[#fef2c7] to-[#f7dc8d] text-[#4a0b33] shadow-sm">
                    <CalendarDays size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#755e59]">Placed On</p>
                    <p className="text-[13.5px] font-bold text-[#3f0a2c]">{formatOrderDate(selectedOrder.created_at)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 border-t border-[#e2c9a6]/80 pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full border border-[#e3ba5a] bg-gradient-to-b from-[#fef2c7] to-[#f7dc8d] text-[#4a0b33] shadow-sm">
                    <CreditCard size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#755e59]">Payment Method</p>
                    <p className="text-[13.5px] font-bold text-[#3f0a2c]">
                      {selectedOrder.payment_method || "Not specified"} · {selectedOrder.payment_status || "Pending"}
                    </p>
                  </div>
                </div>
              </section>

              {selectedOrderDeliveryDateRange && (
                <section className="flex items-start gap-3 rounded-[18px] border-[1.5px] border-[#d9ae57]/80 bg-gradient-to-r from-[#fff8e8]/95 via-[#fef2d8]/85 to-[#fff9f0]/95 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)]">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#e2b85b] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a]">
                    <Truck size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#6e164c]">Estimated delivery</p>
                    <p className="text-[14px] font-bold text-[#3f0a2c]">{selectedOrderDeliveryDateRange}</p>
                    <p className="mt-1 text-xs leading-5 text-[#6f4f58]">
                      Usually within 3–5 working days from the order date. It may arrive earlier or later depending on the courier.
                    </p>
                  </div>
                </section>
              )}

              <section className={profileGlassCardClass}>
                <div className={`${ORDER_DETAILS_HEADER_CLASSES.tracking} justify-between`}>
                  <div className="flex items-center gap-2.5">
                    <span className={ORDER_DETAILS_HEADER_ICON_CLASS}>
                      <Truck size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h3 className={ORDER_DETAILS_HEADER_TITLE_CLASS}>Order Tracking</h3>
                  </div>
                  <span className="rounded-full border border-[#d9ae57]/65 bg-white/75 px-3 py-0.5 text-[10.5px] font-bold text-[#6e164c]">
                    Current: {selectedOrderStatusLabel}
                  </span>
                </div>
                <div className="p-4 sm:p-5">
                  {selectedOrderStatusLabel === "Cancelled" ? (
                    <div className="flex items-center gap-3 rounded-xl border border-rose-200 bg-rose-50/90 px-4 py-3 text-sm font-semibold text-rose-700">
                      <CircleX size={20} aria-hidden="true" />
                      This order has been cancelled.
                    </div>
                  ) : (
                    <div className="relative grid grid-cols-2 gap-x-3 gap-y-3 sm:grid-cols-6 sm:gap-x-0 sm:gap-y-0">
                      <div className="absolute left-[10%] right-[10%] top-3.5 hidden h-[2px] rounded-full bg-[#e5cfa9] sm:block" />
                      <div
                        className="absolute left-[10%] top-3.5 hidden h-[2px] rounded-full bg-gradient-to-r from-[#5e1241] via-[#c99021] to-[#6e164c] sm:block"
                        style={{
                          width: `${((selectedTrackingStep - 1) / (TRACKING_STEPS.length - 1)) * 80}%`,
                        }}
                      />
                      {TRACKING_STEPS.map((step, index) => {
                        const complete = index < selectedTrackingStep;
                        const current = index === selectedTrackingStep - 1;
                        return (
                          <div key={step} className="relative z-[1] flex min-w-0 items-center gap-2 sm:flex-col sm:gap-0 sm:text-center">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-[1.5px] text-[11px] font-bold transition ${
                                complete || current
                                  ? "border-[#e3ba5a] bg-gradient-to-b from-[#7a1653] to-[#43072d] text-[#f7da8a] shadow-[0_3px_10px_-2px_rgba(74,15,53,0.4)]"
                                  : "border-[#dfc082] bg-[#fffdf8] text-[#8a6d65]"
                              }`}
                            >
                              {index + 1}
                            </span>
                            <span className="flex min-w-0 flex-col sm:items-center">
                              <span className={`text-[11px] font-bold leading-4 sm:mt-2 sm:px-0.5 ${current ? "text-[#4a0b33]" : "text-[#755e59]"}`}>
                                {step}
                              </span>
                              {current && <span className="mt-0.5 text-[9.5px] font-extrabold uppercase tracking-[0.06em] text-[#c99021]">Current</span>}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </section>

              <div className="grid gap-4 sm:grid-cols-2">
                <section className={profileGlassCardClass}>
                  <div className={ORDER_DETAILS_HEADER_CLASSES.customer}>
                    <span className={ORDER_DETAILS_HEADER_ICON_CLASS}>
                      <UserRound size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h3 className={ORDER_DETAILS_HEADER_TITLE_CLASS}>Customer Details</h3>
                  </div>
                  <dl className="space-y-2 p-4 text-[12.5px]">
                    <div className="flex items-start justify-between gap-3 border-b border-[#e2c9a6]/70 pb-2">
                      <dt className="text-[#6f4f58]">Full Name</dt>
                      <dd className="break-words text-right font-bold text-[#3f0a2c]">{selectedCustomer?.name || selectedOrder.customer_name || "Not provided"}</dd>
                    </div>
                    <div className="flex items-start justify-between gap-3 border-b border-[#e2c9a6]/70 pb-2">
                      <dt className="text-[#6f4f58]">Email Address</dt>
                      <dd className="break-all text-right font-bold text-[#3f0a2c]">{selectedCustomer?.email || "Not provided"}</dd>
                    </div>
                    <div className="flex items-start justify-between gap-3">
                      <dt className="text-[#6f4f58]">Phone Number</dt>
                      <dd className="text-right font-bold text-[#3f0a2c]">{selectedCustomer?.phone || selectedOrder.customer_phone || "Not provided"}</dd>
                    </div>
                  </dl>
                </section>

                <section className={profileGlassCardClass}>
                  <div className={ORDER_DETAILS_HEADER_CLASSES.delivery}>
                    <span className={ORDER_DETAILS_HEADER_ICON_CLASS}>
                      <MapPin size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h3 className={ORDER_DETAILS_HEADER_TITLE_CLASS}>Delivery Address</h3>
                  </div>
                  <div className="p-4">
                    {selectedCustomer ? (
                      <p className="text-[13px] leading-6 text-[#3d2532]">
                        {[selectedCustomer.address, selectedCustomer.city, selectedCustomer.district, selectedCustomer.state, selectedCustomer.pincode]
                          .filter(Boolean)
                          .join(", ")}
                      </p>
                    ) : (
                      <p className="text-[13px] text-[#755e59]">No delivery address is available.</p>
                    )}
                  </div>
                </section>
              </div>

              <section className={profileGlassCardClass}>
                <div className={ORDER_DETAILS_HEADER_CLASSES.items}>
                  <span className={ORDER_DETAILS_HEADER_ICON_CLASS}>
                    <ShoppingBag size={13} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <h3 className={ORDER_DETAILS_HEADER_TITLE_CLASS}>
                    Items ({getItemCount(selectedOrder)})
                  </h3>
                </div>
                <div className="divide-y divide-[#e2c9a6]/75 p-4">
                  {selectedItems.map((item, index) => {
                    const image = getItemImage(item);
                    const quantity = Number(item.quantity || 0);
                    const unitPrice = Number(item.price || 0);
                    const lineTotal = unitPrice * quantity;
                    return (
                      <div
                        key={`${selectedOrder.id}-${item.product_id || item.product_name}-${index}`}
                        className="grid grid-cols-[4rem_minmax(0,1fr)] items-center gap-x-3.5 gap-y-1 py-3 first:pt-0 last:pb-0 sm:flex sm:gap-4"
                      >
                        {image ? (
                          <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-[#dfc082] bg-[#f7ece0] p-[2px]">
                            <img src={image} alt={item.product_name || "Ordered product"} className="h-full w-full rounded-[8px] object-cover object-top" />
                          </div>
                        ) : (
                          <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl border border-[#dfc082] bg-[#f7ece0] text-[#6e164c]">
                            <PackageCheck size={20} aria-hidden="true" />
                          </span>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="break-words whitespace-normal font-serif text-[14.5px] font-bold leading-5 text-[#4a0b33]" title={item.product_name}>
                            {item.product_name}
                          </p>
                          <p className="mt-1 text-xs font-semibold text-[#6e164c]">
                            Qty: {quantity}
                            {(item.color || item.size) && ` · ${[item.color, item.size].filter(Boolean).join(" · ")}`}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium tabular-nums text-[#755e59]">
                            {quantity} × {formatCurrency(unitPrice)} = {formatCurrency(lineTotal)}
                          </p>
                        </div>
                        <p className="col-start-2 justify-self-end font-sans text-[14px] font-extrabold tabular-nums text-[#4a0b33] sm:shrink-0">
                          {formatCurrency(lineTotal)}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="grid gap-4 sm:grid-cols-2">
                <section className={profileGlassCardClass}>
                  <div className={ORDER_DETAILS_HEADER_CLASSES.shipment}>
                    <span className={ORDER_DETAILS_HEADER_ICON_CLASS}>
                      <Truck size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h3 className={ORDER_DETAILS_HEADER_TITLE_CLASS}>Shipment Details</h3>
                  </div>
                  <div className="p-4">
                    <p className="text-[12.5px] font-semibold text-[#6e164c]">
                      {["Shipped", "Delivered"].includes(selectedOrderStatusLabel)
                        ? `Order status: ${selectedOrderStatusLabel}`
                        : "Tracking details will appear here when available."}
                    </p>
                    {(selectedOrder.courier_name || selectedOrder.courier_number) && (
                      <dl className="mt-3 space-y-2 border-t border-[#e2c9a6]/75 pt-3 text-[12.5px]">
                        {selectedOrder.courier_name && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-[#6f4f58]">Courier Name</dt>
                            <dd className="break-words text-right font-bold text-[#3f0a2c]">{selectedOrder.courier_name}</dd>
                          </div>
                        )}
                        {selectedOrder.courier_number && (
                          <div className="flex items-start justify-between gap-3">
                            <dt className="text-[#6f4f58]">Tracking ID</dt>
                            <dd className="break-all text-right font-bold text-[#3f0a2c]">{selectedOrder.courier_number}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>
                </section>

                <section className={profileGlassCardClass}>
                  <div className={ORDER_DETAILS_HEADER_CLASSES.payment}>
                    <span className={ORDER_DETAILS_HEADER_ICON_CLASS}>
                      <CreditCard size={13} strokeWidth={2.2} aria-hidden="true" />
                    </span>
                    <h3 className={ORDER_DETAILS_HEADER_TITLE_CLASS}>Payment Summary</h3>
                  </div>
                  <dl className="space-y-1.5 p-4 text-[12.5px] tabular-nums">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#6f4f58]">Subtotal</dt>
                      <dd className="font-semibold text-[#3f0a2c]">{formatCurrency(orderSubtotal)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#6f4f58]">Coupon applied</dt>
                      <dd className="text-right font-semibold text-[#3f0a2c]">
                        {selectedOrder.coupon_code ||
                          (selectedOrder.coupon_id || selectedOrder.coupon_name
                            ? "Applied"
                            : Number(selectedOrder.discount_amount) > 0
                              ? "Discount applied; coupon details unavailable"
                              : "None")}
                        {selectedOrder.coupon_name && <span className="block text-[10px] text-[#755e59]">{selectedOrder.coupon_name}</span>}
                      </dd>
                    </div>
                    {orderDiscount > 0 && (
                      <div className="flex justify-between gap-3">
                        <dt className="text-[#6f4f58]">Coupon discount</dt>
                        <dd className="font-bold text-emerald-700">−{formatCurrency(orderDiscount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#6f4f58]">Subtotal after coupon</dt>
                      <dd className="font-semibold text-[#3f0a2c]">{formatCurrency(afterCouponSubtotal)}</dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#6f4f58]">
                        GST ({selectedOrder.gst_rate || 0}%, {taxIncluded ? "Tax Inclusive" : "Tax Exclusive"})
                      </dt>
                      <dd className="font-semibold text-[#3f0a2c]">{formatCurrency(orderTax)}</dd>
                    </div>
                    <p className="text-right text-[10px] leading-4 text-[#755e59]">
                      {orderTax === 0
                        ? "No GST was charged."
                        : taxIncluded
                          ? `${formatCurrency(orderTax)} GST is included in the after-coupon subtotal; it is not added again.`
                          : `${formatCurrency(afterCouponSubtotal)} × ${Number(selectedOrder.gst_rate || 0)}% = ${formatCurrency(orderTax)} GST added.`}
                    </p>
                    {hasDeliveryBreakdown ? (
                      <>
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#6f4f58]">Base delivery</dt>
                          <dd className="font-semibold text-[#3f0a2c]">
                            {freeDelivery && deliveryBaseCharge === 0 ? "Waived" : formatCurrency(deliveryBaseCharge)}
                          </dd>
                        </div>
                        {deliveryDistanceKm != null && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#6f4f58]">Distance charge ({deliveryDistanceKm.toFixed(2)} km)</dt>
                            <dd className="font-semibold text-[#3f0a2c]">
                              {freeDelivery && deliveryDistanceCharge === 0 ? "Waived" : formatCurrency(deliveryDistanceCharge)}
                            </dd>
                          </div>
                        )}
                        {(expressDelivery || deliveryExpressCharge > 0) && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#6f4f58]">Express delivery</dt>
                            <dd className="font-semibold text-[#3f0a2c]">
                              {freeDelivery && deliveryExpressCharge === 0 ? "Waived" : formatCurrency(deliveryExpressCharge)}
                            </dd>
                          </div>
                        )}
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#6f4f58]">Delivery total</dt>
                          <dd className="font-semibold text-[#3f0a2c]">
                            {deliveryCharge === 0 ? "Free" : formatCurrency(deliveryCharge)}
                          </dd>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="flex justify-between gap-3">
                          <dt className="text-[#6f4f58]">Delivery total</dt>
                          <dd className="font-semibold text-[#3f0a2c]">
                            {deliveryCharge === 0 ? "Free" : formatCurrency(deliveryCharge)}
                          </dd>
                        </div>
                        {deliveryDistanceKm != null && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#6f4f58]">Delivery distance</dt>
                            <dd className="font-semibold text-[#3f0a2c]">{deliveryDistanceKm.toFixed(2)} km</dd>
                          </div>
                        )}
                        {expressDelivery && (
                          <div className="flex justify-between gap-3">
                            <dt className="text-[#6f4f58]">Express delivery</dt>
                            <dd className="font-semibold text-[#3f0a2c]">Selected</dd>
                          </div>
                        )}
                      </>
                    )}
                    <div className="mt-2 flex justify-between gap-3 rounded-xl border border-[#e3ba5a] bg-gradient-to-r from-[#fef2c7] via-[#fae39a] to-[#f8db84] px-3 py-2 text-[13.5px] font-extrabold text-[#470a30]">
                      <dt>Order Total</dt>
                      <dd>{formatCurrency(Number(selectedOrder.total_amount || 0))}</dd>
                    </div>
                    <p className="text-right text-[10px] leading-4 text-[#755e59]">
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

            <div className="flex shrink-0 justify-center border-t border-[#d9ae57]/55 bg-[#fff8ee]/80 px-5 py-3.5 backdrop-blur-md">
              <button
                type="button"
                onClick={closeOrderDetails}
                className="luxury-card-btn min-h-11 rounded-full px-10 text-[13.5px] font-bold text-white transition hover:-translate-y-0.5"
              >
                Close
              </button>
            </div>
          </section>
        </div>,
        document.body,
      )}

      {reviewOrder && createPortal(
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-[#2a061c]/55 p-3 backdrop-blur-[4px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget && !reviewDialogBusy) setReviewOrder(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-review-title"
            className={`${profileModalShellClass} flex max-h-[94vh] w-full max-w-lg flex-col`}
          >
            <header className={`${profileRoyalHeaderClass} flex shrink-0 items-center justify-between gap-4 px-5 py-3.5 sm:px-6`}>
              <RoyalHeaderSwoop />
              <div className="relative z-10 flex min-w-0 items-center gap-3">
                <RoyalHeaderBadge icon={Star} size={17} />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#f5dfb2]">
                    Order #{reviewOrder.order_no || reviewOrder.id}
                  </p>
                  <h2 id="order-review-title" className="font-serif text-[19px] font-bold leading-tight text-[#fff9f0]">
                    Write a Review
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReviewOrder(null)}
                disabled={reviewDialogBusy}
                aria-label="Close review form"
                className={profileModalCloseBtnClass}
              >
                <X size={15} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </header>

            <form onSubmit={submitReview} className="space-y-4 overflow-y-auto p-5 sm:p-6">
              {getReviewableItems(reviewOrder).length > 1 ? (
                <div>
                  <label htmlFor="order-review-product" className="block text-[12.5px] font-bold text-[#3a0a29]">
                    Product
                  </label>
                  <CustomSelect
                    id="order-review-product"
                    value={reviewProductIndex}
                    onChange={(event) => setReviewProductIndex(Number(event.target.value))}
                    className={`${profileInputClass} mt-1.5 min-h-11`}
                  >
                    {getReviewableItems(reviewOrder).map((item, index) => (
                      <option key={`${item.product_id}-${index}`} value={index}>
                        {item.product_name || "Ordered product"}
                      </option>
                    ))}
                  </CustomSelect>
                </div>
              ) : (
                <div className="rounded-2xl border border-[#e3c894]/80 bg-[#fffaf2]/90 px-3.5 py-2.5">
                  <p className="font-serif text-[14.5px] font-bold text-[#4a0b33]">
                    {getReviewableItems(reviewOrder)[0]?.product_name || "Ordered product"}
                  </p>
                </div>
              )}

              <div>
                <label htmlFor="order-review-name" className="block text-[12.5px] font-bold text-[#3a0a29]">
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
                  className={`${profileInputClass} mt-1.5 min-h-11`}
                />
              </div>

              <div>
                <p className="mb-1.5 text-[12.5px] font-bold text-[#3a0a29]">Your rating</p>
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#dfc28b] bg-white/85 px-3.5 py-2">
                  <div className="flex gap-1" role="radiogroup" aria-label="Choose a rating">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        role="radio"
                        aria-checked={reviewRating === star}
                        aria-label={`${star} star${star === 1 ? "" : "s"}`}
                        className="rounded-full p-1 transition hover:scale-110"
                      >
                        <Star
                          size={23}
                          className={star <= reviewRating ? "fill-[#f0b429] text-[#d99116]" : "text-[#d6c2ab]"}
                        />
                      </button>
                    ))}
                  </div>
                  <span className="rounded-full border border-[#e3ba5a]/75 bg-[#fdf3d7] px-3 py-0.5 text-[11px] font-bold text-[#5e1241]">
                    {RATING_LABELS[reviewRating] || `${reviewRating} / 5`}
                  </span>
                </div>
              </div>

              <div>
                <label htmlFor="order-review-comment" className="block text-[12.5px] font-bold text-[#3a0a29]">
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
                  className="mt-1.5 w-full resize-y rounded-xl border border-[#dfc28b] bg-white/85 p-3.5 text-[13.5px] leading-6 text-[#351329] outline-none transition placeholder:text-[#9c867f] focus:border-[#6e164c] focus:ring-2 focus:ring-[#d9ae57]/40"
                />
              </div>

              <div>
                <label htmlFor="order-review-image" className="flex items-center gap-1.5 text-[12.5px] font-bold text-[#3a0a29]">
                  <Camera size={15} className="text-[#6e164c]" aria-hidden="true" />
                  Add a photo <span className="font-normal text-[#755e59]">(optional)</span>
                </label>
                <input
                  id="order-review-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={uploadReviewImage}
                  disabled={reviewDialogBusy}
                  className="mt-1.5 block w-full cursor-pointer rounded-xl border border-[#dfc28b] bg-white/85 text-xs text-[#351329] file:mr-3 file:min-h-10 file:rounded-l-xl file:border-0 file:bg-gradient-to-r file:from-[#530d3b] file:to-[#6e164c] file:px-4 file:font-bold file:text-[#fff9f0] hover:file:brightness-110 disabled:cursor-wait disabled:opacity-60"
                />
                <p className="mt-1 text-[11px] text-[#755e59]">JPG, PNG, or WebP · maximum 5 MB</p>
                {uploadingReviewImage && (
                  <p className="mt-2 flex items-center gap-2 text-xs font-semibold text-[#6e164c]" role="status">
                    <RefreshCw size={14} className="animate-spin" aria-hidden="true" />
                    Uploading image…
                  </p>
                )}
                {reviewImageUrl && (
                  <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#dfc28b] bg-[#fffaf2] p-2">
                    <img
                      src={resolveBackendImageUrl(reviewImageUrl)}
                      alt="Review image preview"
                      className="h-16 w-16 rounded-lg border border-[#e3c894] object-cover"
                    />
                    <span className="min-w-0 flex-1 text-xs font-semibold text-[#3f0a2c]">Photo ready to submit</span>
                    <button
                      type="button"
                      onClick={() => setReviewImageUrl("")}
                      disabled={reviewDialogBusy}
                      className="rounded-full px-3 py-1.5 text-xs font-bold text-[#9b2c2c] transition hover:bg-rose-50 disabled:opacity-50"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              <FiligreeDivider className="my-4" />

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setReviewOrder(null)}
                  disabled={reviewDialogBusy}
                  className="luxury-card-btn-light min-h-[44px] rounded-full px-4 text-[13px] font-bold text-[#4a0b33] transition hover:-translate-y-0.5 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={reviewDialogBusy}
                  className="luxury-card-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
                >
                  <Star size={14} className="fill-current text-[#f7da8a]" aria-hidden="true" />
                  {uploadingReviewImage ? "Uploading image…" : submittingReview ? "Submitting…" : "Submit Review"}
                </button>
              </div>
            </form>
          </section>
        </div>,
        document.body,
      )}
    </div>
  );
};

export default OrdersTab;
