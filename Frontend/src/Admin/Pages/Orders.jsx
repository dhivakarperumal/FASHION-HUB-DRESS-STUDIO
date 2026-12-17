import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock3,
  CreditCard,
  Eye,
  Printer,
  RotateCcw,
  RotateCw,
  ShoppingBag,
  Tag,
  X,
  XCircle,
} from "lucide-react";
import { FiChevronRight, FiRefreshCw } from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";
import ManagementToolbar from "../Components/ManagementToolbar";
import { DATE_RANGE_OPTIONS, resolveDatePreset } from "../Components/dateRange";
import { printOrder } from "../orderPrint";

const ORDER_VIEWS = {
  new: {
    title: "New Orders",
    status: "new",
    empty: "No new orders found.",
    totalLabel: "New Orders",
    totalSub: "Pending & new queue",
    todayLabel: "Today's Orders",
    liveLabel: "Live queue",
  },
  all: {
    title: "All Orders",
    status: "all",
    empty: "No orders found.",
    totalLabel: "Total Orders",
    totalSub: "All studio orders",
    todayLabel: "Today's Orders",
    liveLabel: "Live orders",
  },
  delivered: {
    title: "Delivered Orders",
    status: "delivered",
    empty: "No delivered orders found.",
    totalLabel: "Delivered Orders",
    totalSub: "Completed deliveries",
    todayLabel: "Delivered Today",
    liveLabel: "Completed orders",
  },
  cancelled: {
    title: "Cancelled Orders",
    status: "cancelled",
    empty: "No cancelled orders found.",
    totalLabel: "Cancelled Orders",
    totalSub: "Cancelled requests",
    todayLabel: "Cancelled Today",
    liveLabel: "Cancelled orders",
  },
};

const DEFAULT_FILTERS = {
  datePreset: "all",
  startDate: "",
  endDate: "",
  status: "all",
  orderType: "all",
  paymentStatus: "all",
  paymentMethod: "all",
  amountRange: "all",
  sortBy: "newest",
};

const AMOUNT_RANGE_OPTIONS = [
  { value: "all", label: "All Amounts" },
  { value: "under_1000", label: "Under ₹1,000" },
  { value: "1000_5000", label: "₹1,000 – ₹5,000" },
  { value: "5000_plus", label: "₹5,000+" },
];

const SORT_OPTIONS = [
  { value: "newest", label: "Newest First" },
  { value: "oldest", label: "Oldest First" },
  { value: "amount_desc", label: "Highest Amount" },
  { value: "amount_asc", label: "Lowest Amount" },
];

const ORDER_STATUS_OPTIONS = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Completed",
  "Cancelled",
];

const FORWARD_ORDER_STATUSES = [
  "Order Placed",
  "Confirmed",
  "Processing",
  "Packed",
  "Shipped",
  "Delivered",
  "Completed",
];

const normalizeOrderStatus = (status) => {
  const normalized = String(status || "").trim().toLowerCase();
  if (["new", "pending", "order placed"].includes(normalized)) return "Order Placed";
  if (normalized === "tailoring") return "Processing";
  if (normalized === "dispatched") return "Shipped";
  if (normalized === "canceled") return "Cancelled";
  return ORDER_STATUS_OPTIONS.find((option) => option.toLowerCase() === normalized) || "";
};

const getAvailableOrderStatuses = (currentStatus) => {
  const normalized = normalizeOrderStatus(currentStatus);
  if (!normalized || normalized === "Completed" || normalized === "Cancelled") return [];
  const currentIndex = FORWARD_ORDER_STATUSES.indexOf(normalized);
  return [...FORWARD_ORDER_STATUSES.slice(currentIndex + 1), "Cancelled"];
};

const CANCELLATION_REASONS = [
  "Customer Requested",
  "Customer Changed Mind",
  "Payment Failed",
  "Out of Stock",
  "Product Unavailable",
  "Duplicate Order",
  "Incorrect Order Details",
  "Delivery Address Issue",
  "Delivery Not Available",
  "Other",
];

const ACTIVE_ORDER_STATUSES = new Set([
  "order placed",
  "processing",
  "confirmed",
  "packed",
  "shipped",
]);

const toLocalDateKey = (dateValue) => {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (dateValue) => {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { year: "numeric", month: "short", day: "numeric" });
};

const statusClassName = (status) => {
  const normalized = String(status || "").trim().toLowerCase();
  if (["delivered", "completed"].includes(normalized)) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (["cancelled", "canceled"].includes(normalized)) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (["shipped", "dispatched"].includes(normalized)) {
    return "border-sky-200 bg-sky-50 text-sky-700";
  }
  if (["processing", "confirmed", "tailoring"].includes(normalized)) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-purple-200 bg-purple-50 text-[var(--brand-primary-dark)]";
};

const paymentStatusClassName = (paymentStatus) => {
  const normalized = String(paymentStatus || "").trim().toLowerCase();
  if (["paid", "completed", "settled", "success"].includes(normalized)) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (["failed", "refunded", "cancelled"].includes(normalized)) {
    return "border-rose-200 bg-rose-50 text-rose-700";
  }
  if (["pending", "unpaid", "cod", "partial"].includes(normalized)) {
    return "border-amber-200 bg-amber-50 text-amber-800";
  }
  return "border-[var(--brand-border)] bg-[var(--brand-background)] text-[var(--brand-muted)]";
};

const matchesStatusFilter = (orderStatus, filterStatus) => {
  if (!filterStatus || filterStatus === "all") return true;
  const normalizedOrder = String(orderStatus || "Pending").trim().toLowerCase();
  const normalizedFilter = String(filterStatus).trim().toLowerCase();
  if (normalizedFilter === "active") {
    return ACTIVE_ORDER_STATUSES.has(normalizedOrder);
  }
  if (normalizedFilter === "delivered") {
    return ["delivered", "completed"].includes(normalizedOrder);
  }
  if (normalizedFilter === "cancelled") {
    return ["cancelled", "canceled"].includes(normalizedOrder);
  }
  return normalizedOrder === normalizedFilter;
};

const matchesAmountRange = (amount, amountRange) => {
  const numericAmount = Number(amount) || 0;
  if (amountRange === "under_1000") return numericAmount < 1000;
  if (amountRange === "1000_5000") return numericAmount >= 1000 && numericAmount <= 5000;
  if (amountRange === "5000_plus") return numericAmount > 5000;
  return true;
};

const formatDatePresetLabel = (preset, startDate, endDate) => {
  if (preset === "custom") {
    if (startDate && endDate) return `${startDate} to ${endDate}`;
    return "Custom Dates";
  }
  const found = DATE_RANGE_OPTIONS.find(([key]) => key === preset);
  return found ? found[1] : preset;
};

function FilterPillGroup({ label, options, value, onSelect }) {
  return (
    <div className="space-y-2">
      <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">
        {label}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const isSelected = value === option.value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onSelect(option.value)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-all ${
                isSelected
                  ? "border-[var(--brand-primary-dark)] bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm"
                  : "border-[var(--brand-border)] bg-[var(--brand-background)]/60 text-[var(--brand-text)] hover:border-[var(--brand-primary)]/50 hover:bg-[var(--brand-surface)]"
              }`}
            >
              {isSelected && <Check className="h-3 w-3 shrink-0" />}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

const Orders = ({ view = "all" }) => <OrdersContent key={view} view={view} />;

const OrdersContent = ({ view = "all" }) => {
  const navigate = useNavigate();
  const config = ORDER_VIEWS[view] || ORDER_VIEWS.all;
  const [response, setResponse] = useState({ key: "", orders: [], error: "" });
  const [search, setSearch] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [viewMode, setViewMode] = useState("table");
  const [refreshKey, setRefreshKey] = useState(0);
  const [customDraft, setCustomDraft] = useState({ startDate: "", endDate: "" });
  const [customDateError, setCustomDateError] = useState("");
  const [updatingOrderId, setUpdatingOrderId] = useState(null);
  const [shipmentModal, setShipmentModal] = useState(null);
  const [cancellationModal, setCancellationModal] = useState(null);

  const requestKey = `${config.status}:${refreshKey}`;
  const loading = response.key !== requestKey;
  const orders = response.orders;
  const error = loading ? "" : response.error;

  useEffect(() => {
    let active = true;
    api
      .get("/orders", { params: { status: config.status } })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error("The orders response was not a list.");
        }
        if (active) setResponse({ key: requestKey, orders: data, error: "" });
      })
      .catch((requestError) => {
        console.error("Could not load orders:", requestError);
        if (active) {
          setResponse({
            key: requestKey,
            orders: [],
            error:
              requestError.response?.data?.message ||
              requestError.message ||
              "Could not load orders.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [config.status, requestKey]);

  const clearAllFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
    setCustomDraft({ startDate: "", endDate: "" });
    setCustomDateError("");
  }, []);

  const clearEverything = useCallback(() => {
    setSearch("");
    clearAllFilters();
  }, [clearAllFilters]);

  const updateOrderStatus = useCallback(async (orderId, status, details = null) => {
    setUpdatingOrderId(orderId);
    try {
      await api.put(`/orders/${orderId}/status`, {
        status,
        courierName: details?.courierName,
        courierNumber: details?.courierNumber,
        cancellationReason: details?.cancellationReason,
        cancellationNotes: details?.cancellationNotes,
      });
      setResponse((previous) => ({
        ...previous,
        orders: previous.orders.map((order) =>
          String(order.id) === String(orderId)
            ? {
                ...order,
                status,
                courier_name: details?.courierName ?? order.courier_name,
                courier_number: details?.courierNumber ?? order.courier_number,
                cancellation_reason: details?.cancellationReason ?? order.cancellation_reason,
                cancellation_notes: details?.cancellationNotes ?? order.cancellation_notes,
              }
            : order
        ),
      }));
      setRefreshKey((previous) => previous + 1);
      return true;
    } catch (requestError) {
      console.error("Could not update order status:", requestError);
      window.alert(requestError.response?.data?.message || "Could not update order status.");
      return false;
    } finally {
      setUpdatingOrderId(null);
    }
  }, []);

  const handleStatusChange = useCallback((order, status) => {
    if (!getAvailableOrderStatuses(order.status).includes(status)) return;
    if (status === "Shipped") {
      setShipmentModal({
        orderId: order.id,
        courierName: order.courier_name || "",
        courierNumber: order.courier_number || "",
        errors: {},
      });
      return;
    }
    if (status === "Cancelled") {
      setCancellationModal({
        orderId: order.id,
        cancellationReason: "",
        cancellationNotes: "",
        error: "",
      });
      return;
    }
    void updateOrderStatus(order.id, status);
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
    const updated = await updateOrderStatus(shipmentModal.orderId, "Shipped", { courierName, courierNumber });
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

  const applyDatePreset = useCallback((preset) => {
    setCustomDateError("");
    if (preset === "custom") {
      setFilters((prev) => ({
        ...prev,
        datePreset: "custom",
      }));
      return;
    }
    const resolved = resolveDatePreset(preset);
    setCustomDraft({ startDate: resolved.startDate, endDate: resolved.endDate });
    setFilters((prev) => ({
      ...prev,
      datePreset: resolved.preset,
      startDate: resolved.startDate,
      endDate: resolved.endDate,
    }));
  }, []);

  const applyCustomDateRange = useCallback(() => {
    if (!customDraft.startDate || !customDraft.endDate) {
      setCustomDateError("Choose both start and end dates.");
      return;
    }
    if (customDraft.startDate > customDraft.endDate) {
      setCustomDateError("Start date cannot be later than end date.");
      return;
    }
    setCustomDateError("");
    setFilters((prev) => ({
      ...prev,
      datePreset: "custom",
      startDate: customDraft.startDate,
      endDate: customDraft.endDate,
    }));
  }, [customDraft.endDate, customDraft.startDate]);

  const toggleDateCardFilter = useCallback(
    (preset) => {
      if (filters.datePreset === preset) {
        applyDatePreset("all");
      } else {
        applyDatePreset(preset);
      }
    },
    [applyDatePreset, filters.datePreset]
  );

  const summaryStats = useMemo(() => {
    const todayRange = resolveDatePreset("today");
    const weekRange = resolveDatePreset("this_week");

    let todayCount = 0;
    let todayAmount = 0;
    let thisWeekCount = 0;
    let thisWeekAmount = 0;
    let activeCount = 0;
    let totalAmount = 0;

    for (const order of orders) {
      const amount = Number(order.total_amount) || 0;
      const dateKey = toLocalDateKey(order.created_at);
      const normalizedStatus = String(order.status || "Pending").trim().toLowerCase();

      totalAmount += amount;

      if (ACTIVE_ORDER_STATUSES.has(normalizedStatus)) {
        activeCount += 1;
      }
      if (dateKey && dateKey >= todayRange.startDate && dateKey <= todayRange.endDate) {
        todayCount += 1;
        todayAmount += amount;
      }
      if (dateKey && dateKey >= weekRange.startDate && dateKey <= weekRange.endDate) {
        thisWeekCount += 1;
        thisWeekAmount += amount;
      }
    }

    const avgAmount = orders.length > 0 ? totalAmount / orders.length : 0;

    return {
      totalCount: orders.length,
      todayCount,
      todayAmount,
      thisWeekCount,
      thisWeekAmount,
      activeCount,
      totalAmount,
      avgAmount,
    };
  }, [orders]);

  const filterOptions = useMemo(() => {
    const statusSet = new Set();
    const orderTypeSet = new Set();
    const paymentStatusSet = new Set();
    const paymentMethodSet = new Set();

    for (const order of orders) {
      if (order.status) statusSet.add(String(order.status).trim());
      if (order.order_type) orderTypeSet.add(String(order.order_type).trim());
      if (order.payment_status) paymentStatusSet.add(String(order.payment_status).trim());
      if (order.payment_method) paymentMethodSet.add(String(order.payment_method).trim());
    }

    const defaultStatusesByView =
      view === "new"
        ? ["Order Placed", "Pending", "New"]
        : view === "delivered"
          ? ["Delivered"]
          : view === "cancelled"
            ? ["Cancelled"]
            : ["Order Placed", "Confirmed", "Processing", "Packed", "Shipped", "Delivered", "Completed", "Cancelled"];

    defaultStatusesByView.forEach((s) => statusSet.add(s));

    const statusOptions = [
      { value: "all", label: "All" },
      ...(view === "all" ? [{ value: "active", label: "Active Queue" }] : []),
      ...Array.from(statusSet)
        .sort((a, b) => a.localeCompare(b))
        .map((status) => ({ value: status.toLowerCase(), label: status })),
    ];

    const orderTypeOptions =
      orderTypeSet.size > 0
        ? [
            { value: "all", label: "All Types" },
            ...Array.from(orderTypeSet)
              .sort((a, b) => a.localeCompare(b))
              .map((type) => ({ value: type.toLowerCase(), label: type })),
          ]
        : [];

    const paymentStatusOptions =
      paymentStatusSet.size > 0
        ? [
            { value: "all", label: "All" },
            ...Array.from(paymentStatusSet)
              .sort((a, b) => a.localeCompare(b))
              .map((ps) => ({ value: ps.toLowerCase(), label: ps })),
          ]
        : [];

    const paymentMethodOptions =
      paymentMethodSet.size > 0
        ? [
            { value: "all", label: "All Methods" },
            ...Array.from(paymentMethodSet)
              .sort((a, b) => a.localeCompare(b))
              .map((pm) => ({ value: pm.toLowerCase(), label: pm })),
          ]
        : [];

    return {
      statusOptions,
      orderTypeOptions,
      paymentStatusOptions,
      paymentMethodOptions,
    };
  }, [orders, view]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();

    const list = orders.filter((order) => {
      if (query) {
        const searchable = [
          order.id,
          order.order_no,
          `#${order.id}`,
          order.order_no ? `#${order.order_no}` : "",
          order.customer_name,
          order.order_type,
          order.status,
          order.payment_status,
          order.payment_method,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();

        if (!searchable.includes(query)) return false;
      }

      if (filters.startDate && filters.endDate) {
        const dateKey = toLocalDateKey(order.created_at);
        if (!dateKey || dateKey < filters.startDate || dateKey > filters.endDate) {
          return false;
        }
      }

      if (!matchesStatusFilter(order.status, filters.status)) {
        return false;
      }

      if (filters.orderType !== "all") {
        const orderType = String(order.order_type || "").trim().toLowerCase();
        if (orderType !== filters.orderType) return false;
      }

      if (filters.paymentStatus !== "all") {
        const paymentStatus = String(order.payment_status || "").trim().toLowerCase();
        if (paymentStatus !== filters.paymentStatus) return false;
      }

      if (filters.paymentMethod !== "all") {
        const paymentMethod = String(order.payment_method || "").trim().toLowerCase();
        if (paymentMethod !== filters.paymentMethod) return false;
      }

      if (!matchesAmountRange(order.total_amount, filters.amountRange)) {
        return false;
      }

      return true;
    });

    const sorted = [...list];
    if (filters.sortBy === "oldest") {
      sorted.sort(
        (a, b) =>
          (new Date(a.created_at || 0).getTime() || 0) -
            (new Date(b.created_at || 0).getTime() || 0) ||
          (Number(a.id) || 0) - (Number(b.id) || 0)
      );
    } else if (filters.sortBy === "amount_desc") {
      sorted.sort((a, b) => (Number(b.total_amount) || 0) - (Number(a.total_amount) || 0));
    } else if (filters.sortBy === "amount_asc") {
      sorted.sort((a, b) => (Number(a.total_amount) || 0) - (Number(b.total_amount) || 0));
    } else {
      sorted.sort(
        (a, b) =>
          (new Date(b.created_at || 0).getTime() || 0) -
            (new Date(a.created_at || 0).getTime() || 0) ||
          (Number(b.id) || 0) - (Number(a.id) || 0)
      );
    }

    return sorted;
  }, [filters, orders, search]);

  const filteredTotalAmount = useMemo(
    () => filteredOrders.reduce((sum, order) => sum + (Number(order.total_amount) || 0), 0),
    [filteredOrders]
  );

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (filters.datePreset !== "all") count += 1;
    if (filters.status !== "all") count += 1;
    if (filters.orderType !== "all") count += 1;
    if (filters.paymentStatus !== "all") count += 1;
    if (filters.paymentMethod !== "all") count += 1;
    if (filters.amountRange !== "all") count += 1;
    if (filters.sortBy !== "newest") count += 1;
    return count;
  }, [filters]);

  const activeFilterChips = useMemo(() => {
    const chips = [];
    if (search.trim()) {
      chips.push({
        key: "search",
        label: `Search: "${search.trim()}"`,
        onRemove: () => setSearch(""),
      });
    }
    if (filters.datePreset !== "all") {
      chips.push({
        key: "date",
        label: `Date: ${formatDatePresetLabel(filters.datePreset, filters.startDate, filters.endDate)}`,
        onRemove: () => applyDatePreset("all"),
      });
    }
    if (filters.status !== "all") {
      const option = filterOptions.statusOptions.find((item) => item.value === filters.status);
      chips.push({
        key: "status",
        label: `Status: ${option?.label || filters.status}`,
        onRemove: () => setFilters((prev) => ({ ...prev, status: "all" })),
      });
    }
    if (filters.orderType !== "all") {
      const option = filterOptions.orderTypeOptions.find((item) => item.value === filters.orderType);
      chips.push({
        key: "orderType",
        label: `Type: ${option?.label || filters.orderType}`,
        onRemove: () => setFilters((prev) => ({ ...prev, orderType: "all" })),
      });
    }
    if (filters.paymentStatus !== "all") {
      const option = filterOptions.paymentStatusOptions.find(
        (item) => item.value === filters.paymentStatus
      );
      chips.push({
        key: "paymentStatus",
        label: `Payment: ${option?.label || filters.paymentStatus}`,
        onRemove: () => setFilters((prev) => ({ ...prev, paymentStatus: "all" })),
      });
    }
    if (filters.paymentMethod !== "all") {
      const option = filterOptions.paymentMethodOptions.find(
        (item) => item.value === filters.paymentMethod
      );
      chips.push({
        key: "paymentMethod",
        label: `Method: ${option?.label || filters.paymentMethod}`,
        onRemove: () => setFilters((prev) => ({ ...prev, paymentMethod: "all" })),
      });
    }
    if (filters.amountRange !== "all") {
      const option = AMOUNT_RANGE_OPTIONS.find((item) => item.value === filters.amountRange);
      chips.push({
        key: "amountRange",
        label: `Amount: ${option?.label || filters.amountRange}`,
        onRemove: () => setFilters((prev) => ({ ...prev, amountRange: "all" })),
      });
    }
    if (filters.sortBy !== "newest") {
      const option = SORT_OPTIONS.find((item) => item.value === filters.sortBy);
      chips.push({
        key: "sortBy",
        label: `Sort: ${option?.label || filters.sortBy}`,
        onRemove: () => setFilters((prev) => ({ ...prev, sortBy: "newest" })),
      });
    }
    return chips;
  }, [applyDatePreset, filterOptions, filters, search]);

  const summaryCards = useMemo(() => {
    const primaryIcon =
      view === "delivered" ? CheckCircle2 : view === "cancelled" ? XCircle : ShoppingBag;

    const thirdCard =
      view === "all"
        ? {
            id: "active_queue",
            label: "Active Queue",
            value: summaryStats.activeCount.toLocaleString("en-IN"),
            sub: "Pending, processing & shipped",
            icon: ClipboardList,
            gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
            glowColor: "#FBBF24",
            accentColor: "#FDE68A",
            borderColor: "rgba(253, 230, 138, 0.30)",
            isSelected: filters.status === "active",
            onClick: () =>
              setFilters((prev) => ({
                ...prev,
                status: prev.status === "active" ? "all" : "active",
              })),
          }
        : {
            id: "this_week",
            label: "This Week",
            value: summaryStats.thisWeekCount.toLocaleString("en-IN"),
            sub:
              summaryStats.thisWeekAmount > 0
                ? `${formatCurrency(summaryStats.thisWeekAmount)} this week`
                : "Received this week",
            icon: CalendarDays,
            gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
            glowColor: "#FBBF24",
            accentColor: "#FDE68A",
            borderColor: "rgba(253, 230, 138, 0.30)",
            isSelected: filters.datePreset === "this_week",
            onClick: () => toggleDateCardFilter("this_week"),
          };

    return [
      {
        id: "total_orders",
        label: config.totalLabel,
        value: loading ? "..." : summaryStats.totalCount.toLocaleString("en-IN"),
        sub: config.totalSub,
        icon: primaryIcon,
        gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
        glowColor: "#F472B6",
        accentColor: "#F9A8D4",
        borderColor: "rgba(249, 168, 212, 0.28)",
        isSelected: activeFilterCount === 0 && !search.trim(),
        onClick: clearEverything,
      },
      {
        id: "today_orders",
        label: config.todayLabel,
        value: loading ? "..." : summaryStats.todayCount.toLocaleString("en-IN"),
        sub:
          summaryStats.todayAmount > 0
            ? `${formatCurrency(summaryStats.todayAmount)} today`
            : "Placed today",
        icon: Clock3,
        gradient: "linear-gradient(135deg, #047857 0%, #065F46 55%, #023B2B 100%)",
        glowColor: "#34D399",
        accentColor: "#6EE7B7",
        borderColor: "rgba(110, 231, 183, 0.28)",
        isSelected: filters.datePreset === "today",
        onClick: () => toggleDateCardFilter("today"),
      },
      {
        ...thirdCard,
        value: loading ? "..." : thirdCard.value,
      },
      {
        id: "total_value",
        label: "Order Value",
        value: loading ? "..." : formatCurrency(summaryStats.totalAmount),
        sub:
          summaryStats.totalCount > 0
            ? `Avg ${formatCurrency(summaryStats.avgAmount)} / order`
            : "Total order value",
        icon: FaRupeeSign,
        gradient: "linear-gradient(135deg, #0369A1 0%, #075985 55%, #082F49 100%)",
        glowColor: "#38BDF8",
        accentColor: "#7DD3FC",
        borderColor: "rgba(125, 211, 252, 0.28)",
        isSelected: filters.sortBy === "amount_desc",
        onClick: () =>
          setFilters((prev) => ({
            ...prev,
            sortBy: prev.sortBy === "amount_desc" ? "newest" : "amount_desc",
          })),
      },
    ];
  }, [
    activeFilterCount,
    clearEverything,
    config.todayLabel,
    config.totalLabel,
    config.totalSub,
    filters.datePreset,
    filters.sortBy,
    filters.status,
    loading,
    search,
    summaryStats,
    toggleDateCardFilter,
    view,
  ]);

  const dateFilterOptions = useMemo(
    () =>
      DATE_RANGE_OPTIONS.filter(([value]) =>
        ["all", "today", "yesterday", "this_week", "this_month", "custom"].includes(value)
      ).map(([value, label]) => ({ value, label })),
    []
  );

  return (
    <div className="space-y-5 pb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Summary Cards */}
      <section
        aria-label={`${config.title} summary`}
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {summaryCards.map((card) => {
          const Icon = card.icon;
          const isSelected = Boolean(card.isSelected);

          return (
            <button
              key={card.id}
              type="button"
              onClick={card.onClick}
              style={{
                background: card.gradient,
                borderColor: isSelected ? "#F5C45E" : card.borderColor,
              }}
              className={`group relative flex min-h-[188px] min-w-0 w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 text-left text-white shadow-[0_14px_30px_rgba(var(--brand-text-rgb),0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb),0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold-light)] sm:p-5 ${
                isSelected ? "ring-2 ring-[var(--brand-gold-light)]/75" : ""
              }`}
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent"
              />
              <div
                aria-hidden="true"
                style={{ background: `radial-gradient(circle, ${card.glowColor} 0%, transparent 70%)` }}
                className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 opacity-35 blur-2xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-55"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -right-2 text-[74px] leading-none text-white/[0.08] transition-transform duration-500 group-hover:scale-110"
              >
                <Icon />
              </span>

              <div className="relative z-10 flex min-w-0 w-full items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/[0.15] text-lg text-white shadow-inner shadow-white/15 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
                    <Icon size={19} />
                  </span>
                  <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.13em] text-white/90">
                    {card.label}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.12] text-white/90 backdrop-blur-sm transition-all duration-200 group-hover:translate-x-0.5 group-hover:bg-white/25"
                >
                  <FiChevronRight />
                </span>
              </div>

              <div className="relative z-10 mt-5 min-w-0 w-full">
                <p className="truncate text-[30px] sm:text-[32px] font-black leading-none tracking-tight text-white tabular-nums drop-shadow-sm">
                  {card.value}
                </p>
                <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                  <span
                    style={{ backgroundColor: error ? "#FDA4AF" : card.accentColor }}
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${!error ? "animate-pulse" : ""}`}
                  />
                  <span className="truncate">{card.sub}</span>
                </div>
              </div>

              <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
                <span className="flex items-center gap-1.5">
                  <FiRefreshCw size={10} className={loading ? "animate-spin" : ""} />
                  {error ? "Load error" : loading ? "Loading…" : config.liveLabel}
                </span>
                <span
                  style={{ color: card.accentColor }}
                  className="font-bold opacity-85 transition-opacity group-hover:opacity-100"
                >
                  {isSelected
                    ? card.id === "total_orders"
                      ? "All shown"
                      : card.id === "total_value"
                        ? "Sorted"
                        : "Filtered"
                    : card.id === "total_value"
                      ? "Sort →"
                      : "View →"}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* Filter Management Toolbar */}
      <ManagementToolbar
        searchQuery={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search by order ID, customer, status, or type..."
        filters={filters}
        defaultFilters={DEFAULT_FILTERS}
        activeFilterCount={activeFilterCount}
        onClearFilters={clearAllFilters}
        renderFilterPanel={() => (
          <div className="max-h-[68vh] space-y-4 overflow-y-auto pr-0.5">
            <FilterPillGroup
              label="Date Range"
              options={dateFilterOptions}
              value={filters.datePreset}
              onSelect={applyDatePreset}
            />

            {filters.datePreset === "custom" && (
              <div className="space-y-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/70 p-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <label className="text-[11px] font-semibold text-[var(--brand-text)]">
                    From
                    <input
                      type="date"
                      value={customDraft.startDate}
                      onChange={(event) => {
                        setCustomDateError("");
                        setCustomDraft((prev) => ({ ...prev, startDate: event.target.value }));
                      }}
                      className="mt-1 h-9 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2 text-xs text-[var(--brand-text)] focus:border-[var(--brand-primary)] focus:outline-none"
                    />
                  </label>
                  <label className="text-[11px] font-semibold text-[var(--brand-text)]">
                    To
                    <input
                      type="date"
                      value={customDraft.endDate}
                      min={customDraft.startDate || undefined}
                      onChange={(event) => {
                        setCustomDateError("");
                        setCustomDraft((prev) => ({ ...prev, endDate: event.target.value }));
                      }}
                      className="mt-1 h-9 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2 text-xs text-[var(--brand-text)] focus:border-[var(--brand-primary)] focus:outline-none"
                    />
                  </label>
                </div>
                {customDateError && (
                  <p role="alert" className="text-[11px] font-semibold text-[var(--brand-danger)]">
                    {customDateError}
                  </p>
                )}
                <button
                  type="button"
                  onClick={applyCustomDateRange}
                  className="w-full rounded-lg bg-[var(--brand-primary-dark)] py-1.5 text-xs font-bold text-white transition hover:bg-[var(--brand-primary)]"
                >
                  Apply Custom Dates
                </button>
              </div>
            )}

            <FilterPillGroup
              label="Order Status"
              options={filterOptions.statusOptions}
              value={filters.status}
              onSelect={(value) => setFilters((prev) => ({ ...prev, status: value }))}
            />

            {filterOptions.orderTypeOptions.length > 0 && (
              <FilterPillGroup
                label="Order Type"
                options={filterOptions.orderTypeOptions}
                value={filters.orderType}
                onSelect={(value) => setFilters((prev) => ({ ...prev, orderType: value }))}
              />
            )}

            {filterOptions.paymentStatusOptions.length > 0 && (
              <FilterPillGroup
                label="Payment Status"
                options={filterOptions.paymentStatusOptions}
                value={filters.paymentStatus}
                onSelect={(value) => setFilters((prev) => ({ ...prev, paymentStatus: value }))}
              />
            )}

            {filterOptions.paymentMethodOptions.length > 0 && (
              <FilterPillGroup
                label="Payment Method"
                options={filterOptions.paymentMethodOptions}
                value={filters.paymentMethod}
                onSelect={(value) => setFilters((prev) => ({ ...prev, paymentMethod: value }))}
              />
            )}

            <FilterPillGroup
              label="Amount Range"
              options={AMOUNT_RANGE_OPTIONS}
              value={filters.amountRange}
              onSelect={(value) => setFilters((prev) => ({ ...prev, amountRange: value }))}
            />

            <FilterPillGroup
              label="Sort Orders"
              options={SORT_OPTIONS}
              value={filters.sortBy}
              onSelect={(value) => setFilters((prev) => ({ ...prev, sortBy: value }))}
            />
          </div>
        )}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        showAddNew={false}
      />

      {/* Active Filters & Result Meta Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--brand-border)]/70 bg-[var(--brand-surface)] px-4 py-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[var(--brand-text)]">
            Showing{" "}
            <span className="text-[var(--brand-primary)] tabular-nums">
              {filteredOrders.length}
            </span>{" "}
            of <span className="tabular-nums">{orders.length}</span> orders
          </span>
          <span className="hidden text-[var(--brand-border)] sm:inline">|</span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[var(--brand-gold)]/30 bg-[var(--brand-gold-light)]/15 px-2.5 py-0.5 text-xs font-extrabold text-[var(--brand-primary-dark)] tabular-nums">
            Total: {formatCurrency(filteredTotalAmount)}
          </span>

          {activeFilterChips.map((chip) => (
            <span
              key={chip.key}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-2.5 py-1 text-[11px] font-bold text-[var(--brand-primary-dark)]"
            >
              <span>{chip.label}</span>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove ${chip.label}`}
                className="rounded-full p-0.5 text-[var(--brand-primary-dark)]/80 transition hover:bg-[var(--brand-primary)]/20 hover:text-[var(--brand-primary-dark)]"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}

          {activeFilterChips.length > 0 && (
            <button
              type="button"
              onClick={clearEverything}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)]/10"
            >
              <RotateCcw className="h-3 w-3" />
              Clear all
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setRefreshKey((key) => key + 1)}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/70 px-3.5 py-2 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)]/40 hover:bg-[var(--brand-surface)] disabled:opacity-50"
        >
          <RotateCw size={14} className={loading ? "animate-spin text-[var(--brand-primary)]" : ""} />
          Refresh
        </button>
      </div>

      {/* Orders Content */}
      {error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center rounded-2xl border border-rose-200 bg-rose-50/90 p-10 text-center shadow-sm"
        >
          <p className="text-sm font-bold text-rose-700">{error}</p>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            className="mt-4 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white shadow-sm transition hover:brightness-110"
          >
            Try again
          </button>
        </div>
      ) : loading ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-12 shadow-sm">
          <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--brand-primary)]/20 border-t-[var(--brand-primary)]" />
          <p className="text-xs font-extrabold uppercase tracking-widest text-[var(--brand-muted)]">
            Loading {config.title.toLowerCase()}...
          </p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="flex min-h-[280px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)] p-12 text-center shadow-sm">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--brand-background)] text-[var(--brand-primary)]/50">
            <ShoppingBag size={28} />
          </span>
          <p className="text-base font-extrabold text-[var(--brand-text)]">
            {activeFilterChips.length > 0 ? "No orders match your filters" : config.empty}
          </p>
          <p className="max-w-md text-xs font-medium text-[var(--brand-muted)]">
            {activeFilterChips.length > 0
              ? "Try adjusting your search query, date range, or status filters."
              : "Orders placed in this category will appear here automatically."}
          </p>
          {activeFilterChips.length > 0 && (
            <button
              type="button"
              onClick={clearEverything}
              className="mt-2 inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary-dark)] px-5 py-2.5 text-xs font-extrabold uppercase tracking-wider text-white transition hover:bg-[var(--brand-primary)]"
            >
              <RotateCcw size={13} />
              Reset All Filters
            </button>
          )}
        </div>
      ) : viewMode === "table" ? (
        <div className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-surface)]">
                  {[
                    { label: "S No", className: "px-4 text-center" },
                    { label: "Order ID", className: "px-5" },
                    { label: "Customer", className: "px-5" },
                    { label: "Order Type", className: "px-5" },
                    { label: "Payment", className: "px-5" },
                    { label: "Amount", className: "px-5" },
                    { label: "Status", className: "px-5" },
                    { label: "Action", className: "px-5 text-right" },
                  ].map((heading) => (
                    <th
                      key={heading.label}
                      scope="col"
                      className={`whitespace-nowrap border-b border-[var(--brand-surface)]/15 py-4 ${heading.className}`}
                    >
                      {heading.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-border)]/50">
                {filteredOrders.map((order, index) => (
                  <tr
                    key={order.id}
                    className="transition-colors hover:bg-[var(--brand-background)]/70"
                  >
                    <td className="px-4 py-4 text-center text-sm font-bold tabular-nums text-[var(--brand-muted)]">
                      {index + 1}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-mono font-extrabold text-[var(--brand-primary-dark)]">
                      #{order.order_no || order.id}
                    </td>
                    <td className="px-5 py-4 font-bold text-[var(--brand-text)]">
                      {order.customer_name || "Guest Customer"}
                    </td>
                    <td className="px-5 py-4 text-[var(--brand-muted)] font-medium">
                      {order.order_type || "Dress order"}
                    </td>
                    <td className="px-5 py-4">
                      {order.payment_status || order.payment_method ? (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {order.payment_method && (
                            <span className="rounded-md border border-[var(--brand-border)] bg-[var(--brand-background)] px-2 py-0.5 text-[11px] font-bold text-[var(--brand-text)]">
                              {order.payment_method}
                            </span>
                          )}
                          {order.payment_status && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${paymentStatusClassName(
                                order.payment_status
                              )}`}
                            >
                              {order.payment_status}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-[var(--brand-muted)]">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 font-extrabold tabular-nums text-[var(--brand-primary-dark)]">
                      {formatCurrency(Number(order.total_amount) || 0)}
                    </td>
                    <td className="px-5 py-4">
                      <select
                        value=""
                        onChange={(event) => handleStatusChange(order, event.target.value)}
                        disabled={updatingOrderId === order.id || getAvailableOrderStatuses(order.status).length === 0}
                        aria-label={`Update status for order #${order.order_no || order.id}`}
                        className={`max-w-[150px] rounded-lg border px-2.5 py-1.5 text-[11px] font-bold outline-none transition focus:ring-2 focus:ring-[var(--brand-primary)]/20 disabled:cursor-wait disabled:opacity-60 ${statusClassName(order.status)}`}
                      >
                        <option value="" disabled>
                          {normalizeOrderStatus(order.status) || order.status || "Unknown"}
                        </option>
                        {getAvailableOrderStatuses(order.status).map((status) => (
                          <option key={status} value={status}>{status}</option>
                        ))}
                      </select>
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => void printOrder(order)}
                          aria-label={`Print order #${order.order_no || order.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-background)] px-3 py-1.5 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
                        >
                          <Printer size={13} />
                          Print
                        </button>
                        <button
                          type="button"
                          onClick={() => navigate(`/admin/orders/${order.id}`)}
                          aria-label={`View order #${order.order_no || order.id}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/10 px-3 py-1.5 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)] hover:text-white"
                        >
                          <Eye size={13} />
                          View
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredOrders.map((order, index) => (
            <article
              key={order.id}
              className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 border-t-4 border-t-[var(--brand-primary)] bg-[var(--brand-surface)] p-5 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-md bg-[var(--brand-primary-dark)] px-2 py-0.5 text-[10px] font-black uppercase tracking-wider text-white">
                      #{order.order_no || order.id}
                    </span>
                    <span className="text-[11px] font-bold text-[var(--brand-muted)]">
                      S No. {index + 1}
                    </span>
                  </div>
                  <select
                    value=""
                    onChange={(event) => handleStatusChange(order, event.target.value)}
                    disabled={updatingOrderId === order.id || getAvailableOrderStatuses(order.status).length === 0}
                    aria-label={`Update status for order #${order.order_no || order.id}`}
                    className={`max-w-[150px] rounded-full border px-2.5 py-1 text-[11px] font-bold outline-none transition focus:ring-2 focus:ring-[var(--brand-primary)]/20 disabled:cursor-wait disabled:opacity-60 ${statusClassName(order.status)}`}
                  >
                    <option value="" disabled>
                      {normalizeOrderStatus(order.status) || order.status || "Unknown"}
                    </option>
                    {getAvailableOrderStatuses(order.status).map((status) => (
                      <option key={status} value={status}>{status}</option>
                    ))}
                  </select>
                </div>

                <div className="mt-4">
                  <h3 className="truncate text-base font-extrabold text-[var(--brand-text)]">
                    {order.customer_name || "Guest Customer"}
                  </h3>
                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[var(--brand-muted)]">
                    <span className="inline-flex items-center gap-1">
                      <Tag size={12} className="text-[var(--brand-primary)]" />
                      {order.order_type || "Dress order"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays size={12} className="text-[var(--brand-primary)]" />
                      {formatDate(order.created_at)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 border-t border-[var(--brand-border)]/60 pt-4">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">
                      Order Amount
                    </p>
                    <p className="text-lg font-black tabular-nums text-[var(--brand-primary-dark)]">
                      {formatCurrency(Number(order.total_amount) || 0)}
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => void printOrder(order)}
                      aria-label={`Print order #${order.order_no || order.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--brand-border)] px-3 py-2 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-white"
                    >
                      <Printer size={13} />
                      Print
                    </button>
                    <button
                      type="button"
                      onClick={() => navigate(`/admin/orders/${order.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-3.5 py-2 text-xs font-bold text-white shadow-sm transition hover:brightness-110"
                    >
                      <Eye size={13} />
                      Details
                    </button>
                  </div>
                </div>

                {(order.payment_method || order.payment_status) && (
                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    {order.payment_method && (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--brand-border)] bg-[var(--brand-background)] px-2 py-0.5 text-[11px] font-bold text-[var(--brand-text)]">
                        <CreditCard size={11} className="text-[var(--brand-primary)]" />
                        {order.payment_method}
                      </span>
                    )}
                    {order.payment_status && (
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${paymentStatusClassName(
                          order.payment_status
                        )}`}
                      >
                        {order.payment_status}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </article>
          ))}
        </div>
      )}

      {shipmentModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="shipment-modal-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--brand-surface)]/60 bg-[var(--brand-surface)] shadow-[0_24px_80px_rgba(var(--brand-text-rgb),0.35)]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[var(--brand-border)] px-5 py-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-primary)]">Shipment Details</p>
                <h2 id="shipment-modal-title" className="mt-1 text-xl font-black text-[var(--brand-text)]">Confirm Shipment</h2>
              </div>
              <button
                type="button"
                onClick={() => setShipmentModal(null)}
                disabled={updatingOrderId === shipmentModal.orderId}
                aria-label="Cancel shipment"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-background)] disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </header>
            <div className="space-y-4 p-5">
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Courier Name <span className="text-rose-600">*</span>
                <input
                  type="text"
                  value={shipmentModal.courierName}
                  onChange={(event) => setShipmentModal((previous) => ({
                    ...previous,
                    courierName: event.target.value,
                    errors: { ...previous.errors, courierName: "" },
                  }))}
                  placeholder="e.g. Blue Dart"
                  className="mt-2 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-3 text-sm font-semibold text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                />
                {shipmentModal.errors.courierName && (
                  <span className="mt-1.5 block text-xs font-semibold text-rose-600">{shipmentModal.errors.courierName}</span>
                )}
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Courier Number <span className="text-rose-600">*</span>
                <input
                  type="text"
                  value={shipmentModal.courierNumber}
                  onChange={(event) => setShipmentModal((previous) => ({
                    ...previous,
                    courierNumber: event.target.value,
                    errors: { ...previous.errors, courierNumber: "" },
                  }))}
                  placeholder="e.g. BD123456789"
                  className="mt-2 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-3 text-sm font-semibold text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                />
                {shipmentModal.errors.courierNumber && (
                  <span className="mt-1.5 block text-xs font-semibold text-rose-600">{shipmentModal.errors.courierNumber}</span>
                )}
              </label>
            </div>
            <footer className="flex justify-end gap-2 border-t border-[var(--brand-border)] bg-[var(--brand-background)]/50 px-5 py-4">
              <button
                type="button"
                onClick={() => setShipmentModal(null)}
                disabled={updatingOrderId === shipmentModal.orderId}
                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] hover:bg-[var(--brand-background)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmShipment()}
                disabled={updatingOrderId === shipmentModal.orderId}
                className="rounded-xl bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-60"
              >
                {updatingOrderId === shipmentModal.orderId ? "Saving..." : "Confirm Shipment"}
              </button>
            </footer>
          </section>
        </div>,
        document.body
      )}

      {cancellationModal && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-sm">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="cancellation-modal-title"
            className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--brand-surface)]/60 bg-[var(--brand-surface)] shadow-[0_24px_80px_rgba(var(--brand-text-rgb),0.35)]"
          >
            <header className="flex items-start justify-between gap-4 border-b border-[var(--brand-border)] px-5 py-4">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-primary)]">Order Cancellation</p>
                <h2 id="cancellation-modal-title" className="mt-1 text-xl font-black text-[var(--brand-text)]">Cancel Order</h2>
              </div>
              <button
                type="button"
                onClick={() => setCancellationModal(null)}
                disabled={updatingOrderId === cancellationModal.orderId}
                aria-label="Close cancellation dialog"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-background)] disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </header>
            <div className="space-y-4 p-5">
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Cancellation Reason <span className="text-rose-600">*</span>
                <select
                  required
                  value={cancellationModal.cancellationReason}
                  onChange={(event) => setCancellationModal((previous) => ({
                    ...previous,
                    cancellationReason: event.target.value,
                    error: "",
                  }))}
                  className="mt-2 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-3 text-sm font-semibold text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                >
                  <option value="">Select a reason</option>
                  {CANCELLATION_REASONS.map((reason) => (
                    <option key={reason} value={reason}>{reason}</option>
                  ))}
                </select>
                {cancellationModal.error && (
                  <span role="alert" className="mt-1.5 block text-xs font-semibold text-rose-600">{cancellationModal.error}</span>
                )}
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Additional Notes <span className="font-medium text-[var(--brand-muted)]">(Optional)</span>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={cancellationModal.cancellationNotes}
                  onChange={(event) => setCancellationModal((previous) => ({
                    ...previous,
                    cancellationNotes: event.target.value,
                  }))}
                  placeholder="Add any useful context..."
                  className="mt-2 w-full resize-y rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-3 text-sm font-medium text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                />
              </label>
            </div>
            <footer className="flex justify-end gap-2 border-t border-[var(--brand-border)] bg-[var(--brand-background)]/50 px-5 py-4">
              <button
                type="button"
                onClick={() => setCancellationModal(null)}
                disabled={updatingOrderId === cancellationModal.orderId}
                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] hover:bg-[var(--brand-background)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void confirmCancellation()}
                disabled={updatingOrderId === cancellationModal.orderId}
                className="rounded-xl bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-60"
              >
                {updatingOrderId === cancellationModal.orderId ? "Saving..." : "Confirm Cancellation"}
              </button>
            </footer>
          </section>
        </div>,
        document.body
      )}

    </div>
  );
};

export default Orders;
