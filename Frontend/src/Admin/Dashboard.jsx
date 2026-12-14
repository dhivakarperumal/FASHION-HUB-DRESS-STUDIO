import React, { useEffect, useState, useCallback } from "react";
import { useAdmin } from "../PrivateRouter/AdminContext";
import api from "../api";
import DateRangeFilter from "./Components/DateRangeFilter";
import { formatCurrency } from "../utils/currency";
import { Toaster } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import {
  FiUsers,
  FiBox,
  FiArrowRight,
  FiMoreHorizontal,
  FiChevronRight,
  FiLayers,
  FiAlertTriangle,
  FiFileText,
  FiActivity,
  FiCalendar,
  FiRefreshCw
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";
import {
  Shirt,
  Scissors,
  ShoppingBag,
  ClipboardList,
  CheckCircle2,
  Tag
} from "lucide-react";
import { Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
} from "chart.js";

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
  Filler
);

const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");
const FALLBACK_DRESS_IMAGE = "/Images/logo1.png";

const getDashboardImageUrl = (image) => {
  if (!image) return FALLBACK_DRESS_IMAGE;
  if (/^(https?:|data:|blob:|\/images\/)/i.test(image)) return image;
  return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const DEFAULT_DASHBOARD_DATA = {
  stats: [
    {
      id: "total_customers",
      label: "Total Customers",
      value: "—",
      trend: "Registered boutique shoppers",
      trendUp: true,
      color: "emerald"
    },
    {
      id: "total_products",
      label: "Total Dresses",
      value: "0",
      trend: "Dress styles in catalog",
      trendUp: true,
      color: "blue"
    },
    {
      id: "today_sales",
      label: "Today's Sales",
      value: "—",
      trend: "Boutique billing & orders today",
      trendUp: true,
      color: "emerald"
    },
    {
      id: "dress_stock_value",
      label: "Dress Stock Value",
      value: "—",
      trend: "Live inventory valuation",
      trendUp: true,
      color: "amber"
    },
    {
      id: "active_orders",
      label: "Active Orders",
      value: "0",
      trend: "Pending & in-progress orders",
      trendUp: true,
      color: "amber"
    },
    {
      id: "total_categories",
      label: "Dress Categories",
      value: "0",
      trend: "Active studio collections",
      trendUp: true,
      color: "purple"
    },
    {
      id: "completed_orders",
      label: "Completed Orders",
      value: "0",
      trend: "Delivered dress orders",
      trendUp: true,
      color: "teal"
    },
    {
      id: "low_stock_products",
      label: "Low Stock Dresses",
      value: "0",
      trend: "At or below 10 units",
      trendUp: false,
      color: "rose"
    }
  ],
  totalOrdersCount: 0,
  orderStatusCounts: {
    Pending: 0,
    Processing: 0,
    Shipped: 0,
    Delivered: 0,
    Cancelled: 0
  },
  recentOrders: [],
  revenueTrends: [],
  topProducts: []
};

const CARD_ROUTES = {
  total_customers: "/admin/users/management",
  total_products: "/admin/products/all",
  today_sales: "/admin/billings",
  dress_stock_value: "/admin/products/stock",
  active_orders: "/admin/tackAllOrders",
  total_categories: "/admin/products/category",
  completed_orders: "/admin/tackAllOrders",
  low_stock_products: "/admin/products/stock"
};

const QUICK_ACTIONS = [
  { label: "Add Dress", icon: <Shirt size={18} />, color: "from-[var(--brand-primary-dark)] to-[var(--brand-primary)]", path: "/admin/products/add" },
  { label: "All Dresses", icon: <FiBox size={18} />, color: "from-[var(--brand-info)] to-[var(--brand-primary-light)]", path: "/admin/products/all" },
  { label: "Take Order", icon: <ClipboardList size={18} />, color: "from-[var(--brand-primary)] to-[var(--brand-primary-light)]", path: "/admin/tack-orders" },
  { label: "All Orders", icon: <ShoppingBag size={18} />, color: "from-[var(--brand-primary)] to-[var(--brand-primary-light)]", path: "/admin/tackAllOrders" },
  { label: "New Bill", icon: <FiFileText size={18} />, color: "from-[var(--brand-primary-dark)] to-[var(--brand-primary)]", path: "/admin/billings?new=1" },
  { label: "Dress Stock", icon: <FiLayers size={18} />, color: "from-[var(--brand-gold-dark)] to-[var(--brand-gold)]", path: "/admin/products/stock" },
  { label: "Categories", icon: <Tag size={18} />, color: "from-[var(--brand-accent)] to-[var(--brand-info)]", path: "/admin/products/category" },
  { label: "Customers", icon: <FiUsers size={18} />, color: "from-[var(--brand-gold)] to-[var(--brand-gold-light)]", path: "/admin/users/management" }
];

const Dashboard = () => {
  const navigate = useNavigate();
  const { dashboardData, setDashboardCached } = useAdmin();
  const [dateRange, setDateRange] = useState({ preset: "all", startDate: "", endDate: "" });
  const [metricsError, setMetricsError] = useState(false);
  const [manualRefreshing, setManualRefreshing] = useState(false);
  const metricsLoading = !dashboardData?.stats && !metricsError;
  const [dashboardDateLabel] = useState(() => new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric"
  }).format(new Date()));

  const fetchDashboardData = useCallback(async () => {
    try {
      const response = await api.get("/dashboard", {
        params: {
          datePreset: dateRange.preset,
          startDate: dateRange.startDate,
          endDate: dateRange.endDate
        }
      });
      if (!response.data?.stats) throw new Error("Dashboard API returned no metrics");
      setDashboardCached(response.data);
      setMetricsError(false);
    } catch (error) {
      setMetricsError(true);
      console.error("Failed to refresh dashboard metrics:", error);
    }
  }, [dateRange, setDashboardCached]);

  const refreshDashboardNow = async () => {
    setManualRefreshing(true);
    try {
      await fetchDashboardData();
    } finally {
      setManualRefreshing(false);
    }
  };

  useEffect(() => {
    const initialRefresh = window.setTimeout(() => fetchDashboardData(), 0);
    const refreshInterval = window.setInterval(() => {
      if (document.visibilityState === "visible") fetchDashboardData();
    }, 30000);
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") fetchDashboardData();
    };
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.clearTimeout(initialRefresh);
      window.clearInterval(refreshInterval);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [fetchDashboardData]);

  const data = dashboardData || DEFAULT_DASHBOARD_DATA;
  const stats = dashboardData?.stats || [];
  const recentOrders = Array.isArray(data.recentOrders) ? data.recentOrders : [];
  const topProducts = Array.isArray(data.topProducts) ? data.topProducts : [];
  const orderStatusCounts = data.orderStatusCounts || DEFAULT_DASHBOARD_DATA.orderStatusCounts;
  const revenueTrends = Array.isArray(dashboardData?.revenueTrends) ? dashboardData.revenueTrends : [];
  const totalOrdersCount = data.totalOrdersCount ?? 0;

  const summaryCards = [
    {
      id: "total_customers",
      icon: <FiUsers />,
      glowColor: "var(--brand-primary-light)",
      gradient: "linear-gradient(135deg, var(--brand-primary) 0%, var(--brand-primary) 48%, var(--brand-primary-dark) 100%)"
    },
    {
      id: "total_products",
      icon: <Shirt className="h-5 w-5" />,
      glowColor: "var(--brand-primary-light)",
      gradient: "linear-gradient(135deg, var(--brand-primary) 0%, var(--brand-info) 52%, var(--brand-info) 100%)"
    },
    {
      id: "today_sales",
      icon: <FaRupeeSign />,
      glowColor: "var(--brand-info)",
      gradient: "linear-gradient(135deg, var(--brand-info) 0%, var(--brand-info) 52%, var(--brand-info) 100%)"
    },
    {
      id: "dress_stock_value",
      icon: <ShoppingBag className="h-5 w-5" />,
      glowColor: "var(--brand-gold-light)",
      gradient: "linear-gradient(135deg, var(--brand-muted) 0%, var(--brand-danger) 52%, var(--brand-danger) 100%)"
    },
    {
      id: "active_orders",
      icon: <ClipboardList className="h-5 w-5" />,
      glowColor: "var(--brand-gold-light)",
      gradient: "linear-gradient(135deg, var(--brand-gold) 0%, var(--brand-gold-dark) 52%, var(--brand-gold-dark) 100%)"
    },
    {
      id: "total_categories",
      icon: <FiLayers />,
      glowColor: "var(--brand-info)",
      gradient: "linear-gradient(135deg, var(--brand-accent) 0%, var(--brand-accent) 52%, var(--brand-primary-dark) 100%)"
    },
    {
      id: "completed_orders",
      icon: <CheckCircle2 className="h-5 w-5" />,
      glowColor: "var(--brand-primary-light)",
      gradient: "linear-gradient(135deg, var(--brand-primary) 0%, var(--brand-primary) 52%, var(--brand-primary-dark) 100%)"
    },
    {
      id: "low_stock_products",
      icon: <FiAlertTriangle />,
      glowColor: "var(--brand-danger)",
      gradient: "linear-gradient(135deg, var(--brand-danger) 0%, var(--brand-danger) 52%, var(--brand-danger) 100%)"
    }
  ].map((card) => {
    const defaultStat = DEFAULT_DASHBOARD_DATA.stats.find((stat) => stat.id === card.id);
    const liveStat = stats.find((stat) => stat.id === card.id);
    return {
      ...defaultStat,
      ...liveStat,
      ...card,
      value: liveStat?.value ?? (metricsLoading ? "Loading…" : metricsError ? "Unavailable" : "—")
    };
  });

  const getStatusBadge = (status) => {
    switch (status) {
      case "Delivered":
      case "Completed":
      case "Active":
        return "bg-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold";
      case "Shipped":
        return "bg-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold";
      case "Processing":
        return "bg-[var(--brand-gold)] text-[var(--brand-gold)] font-semibold";
      case "Pending":
        return "bg-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold";
      case "Cancelled":
        return "bg-[var(--brand-danger)] text-[var(--brand-danger)] font-semibold";
      default:
        return "bg-[var(--brand-surface)] text-[var(--brand-text)] font-semibold";
    }
  };

  const barLabels = revenueTrends.map((t) => t.label || t.month || "");
  const barValues = revenueTrends.map((t) => Number(t.revenue) || 0);

  const barChartData = {
    labels: barLabels,
    datasets: [
      {
        label: "Dress Sales",
        data: barValues,
        backgroundColor: "var(--brand-primary-light)",
        hoverBackgroundColor: "var(--brand-primary)",
        borderRadius: 6,
        borderSkipped: false,
        categoryPercentage: 0.65,
        barPercentage: 0.75
      }
    ]
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "var(--brand-info)",
        titleColor: "var(--brand-surface)",
        bodyColor: "var(--brand-primary-light)",
        padding: { top: 8, bottom: 8, left: 12, right: 12 },
        cornerRadius: 8,
        displayColors: false,
        callbacks: {
          title: (items) => {
            const idx = items[0]?.dataIndex;
            return revenueTrends[idx]?.date || items[0]?.label || "";
          },
          label: (context) => `● ${formatCurrency(context.parsed.y)}`
        }
      }
    },
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: (value) => {
            if (value === 0) return "0";
            return `${(value / 1000).toFixed(0)}K`;
          },
          color: "var(--brand-info)",
          font: { size: 11, weight: "500" }
        },
        grid: { color: "var(--brand-surface)", drawBorder: false },
        border: { dash: [4, 4], display: false }
      },
      x: {
        ticks: { color: "var(--brand-info)", font: { size: 11, weight: "500" } },
        grid: { display: false, drawBorder: false }
      }
    }
  };

  const orderStatusLabels = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
  const orderStatusColors = ["var(--brand-info)", "var(--brand-gold)", "var(--brand-primary)", "var(--brand-primary-light)", "var(--brand-danger)"];
  const orderStatusValues = [
    orderStatusCounts.Pending ?? 0,
    orderStatusCounts.Processing ?? 0,
    orderStatusCounts.Shipped ?? 0,
    orderStatusCounts.Delivered ?? 0,
    orderStatusCounts.Cancelled ?? 0
  ];
  const totalOrderStatusSum = orderStatusValues.reduce((a, b) => a + b, 0) || 1;

  const doughnutData = {
    labels: orderStatusLabels,
    datasets: [
      {
        data: orderStatusValues,
        backgroundColor: orderStatusColors,
        borderWidth: 0,
        cutout: "72%",
        hoverOffset: 4
      }
    ]
  };

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "var(--brand-info)",
        titleColor: "var(--brand-surface)",
        bodyColor: "var(--brand-surface)",
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.raw} (${((ctx.raw / totalOrderStatusSum) * 100).toFixed(0)}%)`
        }
      }
    }
  };

  const orderStatusLegend = orderStatusLabels.map((label, idx) => ({
    label,
    count: orderStatusValues[idx],
    pct: `${Math.round((orderStatusValues[idx] / totalOrderStatusSum) * 100)}%`,
    color: orderStatusColors[idx]
  }));

  return (
    <div className="min-h-screen space-y-6 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/40 pb-12">
      <Toaster position="top-right" />

      <section aria-label="Dashboard overview" className="flex flex-col gap-3 rounded-2xl border border-[var(--brand-border)]/70 bg-[var(--brand-surface)]/85 p-3.5 shadow-sm backdrop-blur-sm sm:flex-row sm:items-center sm:justify-between sm:px-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-surface)] shadow-md shadow-emerald-900/15">
            <FiActivity size={18} />
          </span>
          <div className="min-w-0">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Studio pulse</p>
            <p className="truncate text-xs font-medium text-[var(--brand-muted)]">Live snapshot of your dress boutique inventory, orders &amp; sales</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:justify-end">
          <span
            role="status"
            aria-live="polite"
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-2 text-[10px] font-bold ${metricsError ? "border-[var(--brand-danger)] bg-[var(--brand-danger)] text-[var(--brand-danger)]" : "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]"}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${metricsError ? "bg-[var(--brand-danger)]" : "animate-pulse bg-[var(--brand-primary)]"}`} />
            {metricsError ? "Connection issue" : "Auto-refresh · 30s"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-surface)] bg-[var(--brand-surface)] px-3 py-2 text-[10px] font-semibold text-[var(--brand-text)]">
            <FiCalendar className="text-[var(--brand-muted)]" />
            {dashboardDateLabel}
          </span>
          <button
            type="button"
            onClick={refreshDashboardNow}
            disabled={manualRefreshing}
            aria-label="Refresh dashboard data"
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary-dark)] px-3.5 py-2 text-[10px] font-extrabold text-[var(--brand-surface)] shadow-sm transition hover:bg-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 disabled:cursor-wait disabled:opacity-70"
          >
            <FiRefreshCw className={manualRefreshing ? "animate-spin" : ""} />
            {manualRefreshing ? "Refreshing" : "Refresh"}
          </button>
        </div>
      </section>

      <section className="group relative flex min-h-[178px] items-center overflow-hidden rounded-2xl border border-[var(--brand-gold)]/70 bg-[var(--brand-primary-dark)] shadow-lg shadow-emerald-950/10 sm:min-h-[196px]">
        <img
          src="/Images/logo1.png"
          alt=""
          className="pointer-events-none absolute right-6 top-1/2 hidden h-44 w-44 -translate-y-1/2 rounded-3xl object-contain opacity-15 transition-transform duration-700 group-hover:scale-105 sm:block"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--brand-primary-dark)]/95 via-[var(--brand-primary-dark)]/90 to-[var(--brand-primary-dark)]/80" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--brand-primary-dark)]/40 via-transparent to-[var(--brand-surface)]/[0.04]" />
        <div className="relative z-10 flex h-full w-full items-center px-5 py-6 sm:px-9">
          <div className="max-w-[68%] sm:max-w-[58%]">
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-gold)]/30 bg-[var(--brand-text)]/20 px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold)] backdrop-blur-sm sm:text-[9px]">
              <Shirt size={11} className="text-[var(--brand-gold-light)]" />
              Dress studio admin
            </span>
            <p className="text-xs font-semibold tracking-wide text-[var(--brand-gold-light)] sm:text-base">Welcome to</p>
            <h1 className="mt-0.5 font-serif text-3xl font-bold leading-none text-[var(--brand-gold-light)] sm:text-5xl">
              Fashion Hub
            </h1>
            <p className="mt-2 max-w-md text-[11px] leading-relaxed text-[var(--brand-surface)]/90 sm:text-sm">
              Your complete dress boutique catalog, custom orders &amp; billing studio
            </p>
            <div className="mt-3 hidden items-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--brand-gold-light)] sm:flex">
              <span>Style</span><span className="text-[var(--brand-surface)]/50">|</span>
              <span>Craft</span><span className="text-[var(--brand-surface)]/50">|</span>
              <span>Elegance</span>
            </div>
          </div>
          <div className="ml-auto hidden max-w-[200px] space-y-3 pr-3 text-[var(--brand-gold-light)] lg:block">
            <div className="flex items-center gap-2.5">
              <Shirt className="h-4 w-4 shrink-0" />
              <span className="text-[9px] font-bold uppercase leading-tight tracking-wide">Curated Collections</span>
            </div>
            <div className="flex items-center gap-2.5">
              <Scissors className="h-4 w-4 shrink-0" />
              <span className="text-[9px] font-bold uppercase leading-tight tracking-wide">Tailored Dress Orders</span>
            </div>
            <div className="flex items-center gap-2.5">
              <FiUsers className="h-4 w-4 shrink-0" />
              <span className="text-[9px] font-bold uppercase leading-tight tracking-wide">Customer Satisfaction</span>
            </div>
          </div>
        </div>
      </section>

      <section aria-label="Business overview" className="relative isolate space-y-4 overflow-hidden rounded-[28px] border border-[var(--brand-gold)]/60 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/60 p-4 shadow-[0_16px_40px_rgba(var(--brand-text-rgb), 0.06)] sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 h-64 w-64 rounded-full bg-[var(--brand-gold)]/30 blur-3xl" />
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand-primary)] bg-[var(--brand-surface)] text-[var(--brand-primary)] shadow-sm">
              <FiActivity size={19} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--brand-primary)]">Live boutique overview</p>
              <h2 className="mt-0.5 text-base font-extrabold text-[var(--brand-text)]">Dress studio at a glance</h2>
            </div>
          </div>
          <span className="inline-flex items-center gap-2 rounded-2xl border border-[var(--brand-gold)]/70 bg-[var(--brand-surface)]/85 px-3 py-2 shadow-sm">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-gold)] text-[11px] font-black text-[var(--brand-gold)]">08</span>
            <span className="text-[10px] font-bold text-[var(--brand-text)]">Key metrics</span>
          </span>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => (
            <article
              key={card.id}
              style={{ background: card.gradient, borderColor: "rgba(var(--brand-surface-rgb), 0.2)" }}
              className="group relative flex min-h-[198px] min-w-0 flex-col overflow-hidden rounded-[24px] border p-4 text-[var(--brand-surface)] shadow-[0_12px_28px_rgba(var(--brand-text-rgb), 0.14)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb), 0.22)] sm:p-5"
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-5 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-surface)]/70 to-transparent" />
              <div
                aria-hidden="true"
                style={{ background: `radial-gradient(circle, ${card.glowColor} 0%, transparent 72%)` }}
                className="pointer-events-none absolute -right-8 -top-10 h-36 w-36 opacity-40 blur-xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-60"
              />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[var(--brand-surface)]/[0.14] via-transparent to-[var(--brand-text)]/[0.18]" />
              <div aria-hidden="true" className="pointer-events-none absolute -bottom-12 right-12 h-28 w-28 rounded-full border border-[var(--brand-surface)]/[0.08] transition-transform duration-500 group-hover:scale-110" />
              <div className="relative z-10 flex min-w-0 items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/[0.16] text-lg text-[var(--brand-surface)] shadow-inner shadow-white/10 backdrop-blur-sm transition-transform duration-300 group-hover:scale-105">
                    {card.icon}
                  </span>
                  <p className="truncate text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--brand-surface)]/85">{card.label}</p>
                </div>
                <button
                  type="button"
                  aria-label={`View ${card.label}`}
                  onClick={() => navigate(CARD_ROUTES[card.id] || "/admin/products/all")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--brand-surface)]/25 bg-[var(--brand-surface)]/[0.14] text-[var(--brand-surface)] shadow-sm backdrop-blur-sm transition hover:scale-105 hover:bg-[var(--brand-surface)]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-surface)]"
                >
                  <FiChevronRight />
                </button>
              </div>
              <div className="relative z-10 mt-4 min-w-0 rounded-2xl border border-[var(--brand-surface)]/[0.12] bg-[var(--brand-text)]/[0.11] px-4 py-3 shadow-inner shadow-white/[0.04] backdrop-blur-sm">
                <p className="truncate text-[32px] font-black leading-none tracking-tight text-[var(--brand-surface)] tabular-nums drop-shadow-sm">{card.value}</p>
                <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/[0.13] px-2.5 py-1 text-[10px] font-bold text-[var(--brand-surface)] shadow-sm backdrop-blur-sm">
                  <span
                    style={{ backgroundColor: card.id === "today_sales" ? "var(--brand-gold-light)" : metricsError ? "var(--brand-danger)" : "var(--brand-primary-light)" }}
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${!metricsError && card.id !== "today_sales" ? "animate-pulse" : ""}`}
                  />
                  <span className="truncate">{card.trend}</span>
                </div>
              </div>
              <p className="relative z-10 mt-auto flex items-center gap-1.5 pt-3 text-[10px] font-medium text-[var(--brand-surface)]/75">
                <FiRefreshCw size={10} className={metricsLoading ? "animate-spin" : ""} />
                {metricsError && dashboardData?.stats
                  ? "Refresh failed · showing last data"
                  : metricsLoading
                    ? "Loading live API data…"
                    : "Updates every 30 seconds"}
              </p>
            </article>
          ))}
        </div>
      </section>

      <div className="rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/40 p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
              <FiArrowRight size={15} />
            </span>
            <div>
              <h3 className="text-xs font-black uppercase tracking-[0.14em] text-[var(--brand-text)]">
                Quick Actions &amp; Shortcuts
              </h3>
              <p className="mt-0.5 text-[10px] text-[var(--brand-muted)]">Jump straight into daily dress studio tasks</p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--brand-surface)] bg-[var(--brand-surface)] px-2.5 py-1 text-[10px] font-semibold text-[var(--brand-muted)] shadow-sm">One-click management</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
          {QUICK_ACTIONS.map((action) => (
            <button
              key={action.label}
              type="button"
              onClick={() => navigate(action.path)}
              className="group flex min-h-[104px] flex-col items-center justify-center gap-2.5 rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3.5 shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-[var(--brand-primary)] hover:bg-[var(--brand-surface)] hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
            >
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${action.color} text-[var(--brand-surface)] shadow-md ring-1 ring-[var(--brand-surface)]/70 transition-transform duration-200 group-hover:scale-110`}>
                {action.icon}
              </span>
              <span className="text-center text-[11px] font-extrabold leading-tight text-[var(--brand-text)] transition-colors group-hover:text-[var(--brand-primary)]">{action.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── Middle Section: Charts (Sales Overview & Order Status) ── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-surface)]/80 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                <FiFileText size={17} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[var(--brand-text)] sm:text-lg">Dress Sales Overview</h3>
                <p className="mt-0.5 text-[10px] font-medium text-[var(--brand-muted)]">Live order &amp; billing revenue · refreshes every 30 seconds</p>
              </div>
            </div>
            <DateRangeFilter onApply={setDateRange} className="max-w-full sm:max-w-[360px]" />
          </div>
          <div className="relative h-[260px] w-full rounded-xl border border-[var(--brand-surface)]/80 bg-gradient-to-b from-[var(--brand-surface)]/70 to-[var(--brand-surface)] p-2 pt-4 sm:h-[280px]">
            {metricsLoading
              ? <div className="flex h-full items-center justify-center text-sm font-medium text-[var(--brand-muted)]">Loading sales data…</div>
              : metricsError && !dashboardData
                ? <div className="flex h-full items-center justify-center text-sm font-medium text-[var(--brand-danger)]">Sales data is unavailable.</div>
                : revenueTrends.length > 0
                  ? <Bar data={barChartData} options={barChartOptions} />
                  : <div className="flex h-full items-center justify-center text-sm font-medium text-[var(--brand-muted)]">No dress sales recorded for this period.</div>}
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/40 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 lg:col-span-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand-gold)] bg-[var(--brand-gold)] text-[var(--brand-gold)]">
                <ShoppingBag size={17} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[var(--brand-text)] sm:text-lg">Order Status</h3>
                <p className="text-[10px] font-medium text-[var(--brand-muted)]">Dress fulfillment breakdown</p>
              </div>
            </div>
          </div>
          <div className="my-auto flex min-w-0 flex-col items-center justify-between gap-4 py-2 2xl:flex-row">
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <Doughnut data={doughnutData} options={doughnutOptions} />
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-2xl font-black leading-none text-[var(--brand-text)]">
                  {totalOrdersCount}
                </span>
                <span className="mt-1 text-[11px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">
                  Orders
                </span>
              </div>
            </div>

            <div className="w-full min-w-0 flex-1 space-y-1.5">
              {orderStatusLegend.map((item) => (
                <div key={item.label} className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-[var(--brand-surface)]/80 bg-[var(--brand-surface)]/80 px-2.5 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2 font-medium text-[var(--brand-text)]">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="min-w-0 truncate">{item.label}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 tabular-nums">
                    <span className="font-bold text-[var(--brand-text)]">{item.count}</span>
                    <span className="w-8 shrink-0 text-right font-semibold text-[var(--brand-muted)]">{item.pct}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Bottom Section: Recent Orders & Latest Dresses ───────── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="flex flex-col rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-surface)]/80 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                <ClipboardList size={17} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[var(--brand-text)] sm:text-lg">Recent Dress Orders</h3>
                <p className="text-[10px] font-medium text-[var(--brand-muted)]">Latest customer orders &amp; boutique billing</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/tackAllOrders")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-surface)] px-3 py-2 text-[11px] font-extrabold text-[var(--brand-primary)] shadow-sm transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
            >
              View All <FiArrowRight className="text-xs" />
            </button>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[var(--brand-surface)] shadow-sm">
            <table className="w-full min-w-[760px] border-separate border-spacing-0 text-left text-xs">
              <thead>
                <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--brand-surface)]">
                  <th className="rounded-tl-xl px-4 py-3.5">S No</th>
                  <th className="px-4 py-3.5">Order ID</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Dress / Items</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="rounded-tr-xl px-4 py-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-surface)]">
                {recentOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center">
                      <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                        <ShoppingBag size={17} />
                      </span>
                      <span className="block text-xs font-bold text-[var(--brand-text)]">No recent orders yet</span>
                      <span className="mt-1 block text-[10px] text-[var(--brand-muted)]">New dress orders and boutique bills will appear here.</span>
                    </td>
                  </tr>
                ) : recentOrders.map((order, idx) => (
                  <tr key={order.id || idx} className="group bg-[var(--brand-surface)] text-[var(--brand-text)] transition-colors odd:bg-[var(--brand-surface)] even:bg-[var(--brand-surface)]/45 hover:bg-[var(--brand-primary)]/55">
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[var(--brand-muted)]">{idx + 1}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2 py-1 font-mono text-[10px] font-bold text-[var(--brand-text)]">{order.id}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-extrabold text-[var(--brand-text)]">{order.customer}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <img
                          src={getDashboardImageUrl(order.img)}
                          alt={order.dress || "Dress Order"}
                          className="h-9 w-9 shrink-0 rounded-xl border border-[var(--brand-gold)] bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-surface)] p-1 object-contain shadow-sm"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = FALLBACK_DRESS_IMAGE;
                          }}
                        />
                        <span className="max-w-[140px] truncate font-semibold text-[var(--brand-text)] sm:max-w-none">
                          {order.dress || "Dress Order"}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-extrabold text-[var(--brand-text)]">{formatCurrency(order.amount)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full border border-current/10 px-2.5 py-1 text-[10px] ${getStatusBadge(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-[var(--brand-muted)]">{order.date}</td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        type="button"
                        onClick={() => navigate("/admin/tackAllOrders")}
                        aria-label={`View order ${order.id}`}
                        className="mx-auto inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-muted)] shadow-sm transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-primary)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)]"
                        title="View details"
                      >
                        <FiMoreHorizontal size={16} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-gold)]/40 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[var(--brand-text)] sm:text-lg">Latest Dresses</h3>
              <p className="text-[10px] font-medium text-[var(--brand-muted)]">Recently added to your dress studio</p>
            </div>
            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-gold)] bg-[var(--brand-surface)] px-3 py-2 text-[11px] font-extrabold text-[var(--brand-gold)] shadow-sm transition hover:border-[var(--brand-gold)] hover:bg-[var(--brand-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold)]"
            >
              View All <FiArrowRight className="text-xs" />
            </button>
          </div>

          <div className="my-auto space-y-2.5">
            {topProducts.length === 0 ? (
              <div className="py-8 text-center">
                <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-gold)]">
                  <Shirt size={17} />
                </span>
                <span className="block text-xs font-bold text-[var(--brand-text)]">No dresses yet</span>
                <span className="mt-1 block text-[10px] text-[var(--brand-muted)]">Your newest dress styles will appear here.</span>
              </div>
            ) : topProducts.map((prod) => (
              <button
                key={prod.id}
                type="button"
                onClick={() => navigate(`/admin/products/${prod.id}`)}
                className="group flex w-full items-center justify-between gap-3 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-2.5 text-left transition hover:border-[var(--brand-gold)] hover:bg-[var(--brand-surface)] hover:shadow-sm"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <img
                    src={getDashboardImageUrl(prod.img)}
                    alt={prod.name}
                    className="h-11 w-11 shrink-0 rounded-xl border border-[var(--brand-gold)] bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-surface)] p-1 object-cover shadow-sm"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = FALLBACK_DRESS_IMAGE;
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold leading-tight text-[var(--brand-text)] transition-colors group-hover:text-[var(--brand-primary)]">
                      {prod.name}
                    </p>
                    <p className="mt-1 truncate text-[10px] font-medium text-[var(--brand-muted)]">
                      {prod.cat}{typeof prod.stock === "number" ? ` · ${prod.stock} left` : ""}
                    </p>
                  </div>
                </div>
                <div className="shrink-0 text-right">
                  <span className="text-xs font-extrabold text-[var(--brand-text)] sm:text-sm">
                    {formatCurrency(prod.price)}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
