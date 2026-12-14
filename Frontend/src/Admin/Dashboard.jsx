import React, { useEffect, useState, useCallback } from "react";
import { useAdmin } from "../PrivateRouter/AdminContext";
import api from "../api";
import DateRangeFilter from "./Components/DateRangeFilter";
import { formatCurrency } from "../utils/currency";
import { toast, Toaster } from "react-hot-toast";
import { useNavigate } from "react-router-dom";
import {
  FiUsers,
  FiBox,
  FiArrowRight,
  FiPlus,
  FiMoreHorizontal,
  FiChevronRight,
  FiLayers,
  FiAlertTriangle,
  FiFileText,
  FiActivity,
  FiCalendar,
  FiRefreshCw
} from "react-icons/fi";
import { FaRupeeSign, FaCoins, FaGem, FaHandHoldingUsd, FaShieldAlt } from "react-icons/fa";
import { Bar, Doughnut } from 'react-chartjs-2';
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
} from 'chart.js';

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

const getDashboardImageUrl = (image) => {
  if (!image) return "/images/categories/necklacecat.png";
  if (/^(https?:|data:|blob:|\/images\/)/i.test(image)) return image;
  return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const formatAccountDate = (value) => {
  if (!value) return "—";
  const date = new Date(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};

const DEFAULT_DASHBOARD_DATA = {
  stats: [
    {
      id: "total_customers",
      label: "Total Customers",
      value: "—",
      trend: "Users table count",
      trendUp: true,
      icon: "users",
      color: "emerald"
    },
    {
      id: "active_gold_loans",
      label: "Active Gold Loans",
      value: "—",
      trend: "Live API count",
      trendUp: true,
      icon: "loan",
      color: "amber"
    },
    {
      id: "today_collection",
      label: "Today's Collection",
      value: "—",
      trend: "Loan payments received today",
      trendUp: true,
      icon: "rupee",
      color: "emerald"
    },
    {
      id: "gold_stock_value",
      label: "Gold Stock Value",
      value: "—",
      trend: "Live API estimate",
      trendUp: true,
      icon: "gold",
      color: "amber"
    },
    {
      id: "total_products",
      label: "Total Products",
      value: "0",
      trend: "Inventory",
      trendUp: true,
      icon: "products",
      color: "blue"
    },
    {
      id: "total_categories",
      label: "Total Categories",
      value: "0",
      trend: "Categories",
      trendUp: true,
      icon: "categories",
      color: "purple"
    },
    {
      id: "completed_loans",
      label: "Completed Loans",
      value: "0",
      trend: "Closed loans",
      trendUp: true,
      icon: "completed",
      color: "teal"
    },
    {
      id: "low_stock_products",
      label: "Low Stock Products",
      value: "0",
      trend: "Below 10 units",
      trendUp: false,
      icon: "low-stock",
      color: "rose"
    }
  ],
  totalLoansCount: 0,
  loanStatusCounts: {
    Active: 0,
    Processing: 0,
    Pending: 0,
    Overdue: 0,
    Completed: 0,
  },
  revenueTrends: [],
  topProducts: []
};

const Dashboard = () => {
  const navigate = useNavigate();
  const { dashboardData, setDashboardCached } = useAdmin();
  const [dateRange, setDateRange] = useState({ preset: "all", startDate: "", endDate: "" });
  const [metricsError, setMetricsError] = useState(false);
  const [assistanceSubmitting, setAssistanceSubmitting] = useState(false);
  const [assistanceRequested, setAssistanceRequested] = useState(false);
  const [superAdminContact, setSuperAdminContact] = useState(null);
  const [superAdminContactOpen, setSuperAdminContactOpen] = useState(false);
  const [cancelingRenewal, setCancelingRenewal] = useState(false);
  const [dismissedTrialEndDate, setDismissedTrialEndDate] = useState("");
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
      const response = await api.get('/dashboard', {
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

  // Safe resolved data (merged with defaults so it ALWAYS renders properly)
  const data = dashboardData || DEFAULT_DASHBOARD_DATA;
  const stats = dashboardData?.stats || [];
  const recentLoans = Array.isArray(data.recentLoans) ? data.recentLoans : [];
  const topProducts = Array.isArray(data.topProducts) ? data.topProducts : [];
  const loanStatusCounts = data.loanStatusCounts || DEFAULT_DASHBOARD_DATA.loanStatusCounts;
  const revenueTrends = Array.isArray(dashboardData?.revenueTrends) ? dashboardData.revenueTrends : [];
  const totalLoansCount = data.totalLoansCount ?? 0;
  const accountPlan = data.accountPlan;
  const recurringStatus = String(accountPlan?.recurring_subscription_status || "").toLowerCase();
  const recurringSetupExists = ["created", "authenticated", "active", "cancel_pending"].includes(recurringStatus);
  const renewalCancellationScheduled = recurringStatus === "cancel_pending"
    || Number(accountPlan?.recurring_cancel_at_cycle_end) === 1;
  const showTrialWarning = Boolean(accountPlan?.trial_active)
    && String(accountPlan.payment_status || "").toLowerCase() !== "paid"
    && Number(accountPlan.trial_days_remaining) < 3
    && dismissedTrialEndDate !== accountPlan.trial_end_date;

  const askSuperAdminForSubscription = async () => {
    if (assistanceSubmitting) return;
    if (assistanceRequested) {
      setSuperAdminContactOpen(true);
      return;
    }
    setAssistanceSubmitting(true);
    try {
      const { data: response } = await api.post("/subscriptions/requests", {});
      setAssistanceRequested(true);
      setSuperAdminContact(response.superAdminContact || null);
      setSuperAdminContactOpen(true);
      toast.success(response.message || "Your request was sent to the Super Admin.");
    } catch (error) {
      console.error("Could not request subscription assistance:", error);
      toast.error(error.response?.data?.message || "Could not send your request.");
    } finally {
      setAssistanceSubmitting(false);
    }
  };
  const cancelAutomaticRenewal = async () => {
    if (cancelingRenewal || !window.confirm("Cancel automatic renewal? Your current paid access will continue until the end of this billing period.")) return;
    setCancelingRenewal(true);
    try {
      const { data: response } = await api.post("/subscriptions/cancel-renewal", {});
      toast.success(response.message || "Automatic renewal will stop at the end of this billing period.");
      await fetchDashboardData();
    } catch (error) {
      console.error("Could not cancel automatic subscription renewal:", error);
      toast.error(error.response?.data?.message || "Could not cancel automatic renewal.");
    } finally {
      setCancelingRenewal(false);
    }
  };
  const summaryCards = [
    {
      id: "total_customers",
      icon: <FiUsers />,
      accentColor: "var(--brand-primary)",
      glowColor: "var(--brand-primary-light)",
      gradient: "linear-gradient(135deg, var(--brand-primary) 0%, var(--brand-primary) 48%, var(--brand-primary-dark) 100%)",
      trendUp: true
    },
    {
      id: "active_gold_loans",
      icon: <FaCoins />,
      accentColor: "var(--brand-gold-dark)",
      glowColor: "var(--brand-gold-light)",
      gradient: "linear-gradient(135deg, var(--brand-gold) 0%, var(--brand-gold-dark) 52%, var(--brand-gold-dark) 100%)"
    },
    {
      id: "today_collection",
      icon: <FaRupeeSign />,
      accentColor: "var(--brand-info)",
      glowColor: "var(--brand-info)",
      gradient: "linear-gradient(135deg, var(--brand-info) 0%, var(--brand-info) 52%, var(--brand-info) 100%)"
    },
    {
      id: "gold_stock_value",
      icon: <FaGem />,
      accentColor: "var(--brand-gold-dark)",
      glowColor: "var(--brand-gold-light)",
      gradient: "linear-gradient(135deg, var(--brand-muted) 0%, var(--brand-danger) 52%, var(--brand-danger) 100%)"
    },
    {
      id: "total_products",
      icon: <FiBox />,
      accentColor: "var(--brand-info)",
      glowColor: "var(--brand-primary-light)",
      gradient: "linear-gradient(135deg, var(--brand-primary) 0%, var(--brand-info) 52%, var(--brand-info) 100%)"
    },
    {
      id: "total_categories",
      icon: <FiLayers />,
      accentColor: "var(--brand-accent)",
      glowColor: "var(--brand-info)",
      gradient: "linear-gradient(135deg, var(--brand-accent) 0%, var(--brand-accent) 52%, var(--brand-primary-dark) 100%)"
    },
    {
      id: "completed_loans",
      icon: <FaCoins />,
      accentColor: "var(--brand-primary)",
      glowColor: "var(--brand-primary-light)",
      gradient: "linear-gradient(135deg, var(--brand-primary) 0%, var(--brand-primary) 52%, var(--brand-primary-dark) 100%)"
    },
    {
      id: "low_stock_products",
      icon: <FiAlertTriangle />,
      accentColor: "var(--brand-danger)",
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
      value: liveStat?.value ?? (metricsLoading ? "Loading…" : metricsError ? "Unavailable" : "—"),
    };
  });

  // Status styling
  const getStatusBadge = (status) => {
    switch (status) {
      case "Active":
      case "Delivered":
        return "bg-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold";
      case "Completed":
        return "bg-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold";
      case "Processing":
        return "bg-[var(--brand-gold)] text-[var(--brand-gold)] font-semibold";
      case "Pending":
        return "bg-[var(--brand-primary)] text-[var(--brand-primary)] font-semibold";
      case "Overdue":
      case "Cancelled":
        return "bg-[var(--brand-danger)] text-[var(--brand-danger)] font-semibold";
      default:
        return "bg-[var(--brand-surface)] text-[var(--brand-text)] font-semibold";
    }
  };

  // ── Bar Chart Data & Options ──────────────────────────────────────
  const barLabels = revenueTrends.map(t => t.label || t.month || "");
  const barValues = revenueTrends.map(t => Number(t.revenue) || 0);

  const barChartData = {
    labels: barLabels,
    datasets: [
      {
        label: 'Sales',
        data: barValues,
        backgroundColor: 'var(--brand-primary-light)', // soft emerald / teal like the screenshot
        hoverBackgroundColor: 'var(--brand-primary)',
        borderRadius: 6,
        borderSkipped: false,
        categoryPercentage: 0.65,
        barPercentage: 0.75,
      }
    ]
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: 'var(--brand-info)',
        titleColor: 'var(--brand-surface)',
        bodyColor: 'var(--brand-primary-light)',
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
            if (value === 0) return '0';
            if (value >= 100000) return `${(value / 1000).toFixed(0)}K`;
            return `${(value / 1000).toFixed(0)}K`;
          },
          color: 'var(--brand-info)',
          font: { size: 11, weight: '500' }
        },
        grid: { color: 'var(--brand-surface)', drawBorder: false },
        border: { dash: [4, 4], display: false }
      },
      x: {
        ticks: { color: 'var(--brand-info)', font: { size: 11, weight: '500' } },
        grid: { display: false, drawBorder: false }
      }
    }
  };

  // ── Doughnut Chart: Loan Status ──────────────────────────────────
  const loanStatusLabels = ['Active', 'Processing', 'Pending', 'Overdue', 'Completed'];
  const loanStatusColors = ['var(--brand-primary-light)', 'var(--brand-gold)', 'var(--brand-info)', 'var(--brand-danger)', 'var(--brand-primary)'];
  const loanStatusValues = [
    loanStatusCounts.Active ?? 0,
    loanStatusCounts.Processing ?? 0,
    loanStatusCounts.Pending ?? 0,
    loanStatusCounts.Overdue ?? 0,
    loanStatusCounts.Completed ?? 0,
  ];
  const totalLoanStatusSum = loanStatusValues.reduce((a, b) => a + b, 0) || 1;

  const doughnutData = {
    labels: loanStatusLabels,
    datasets: [
      {
        data: loanStatusValues,
        backgroundColor: loanStatusColors,
        borderWidth: 0,
        cutout: '72%',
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
        backgroundColor: 'var(--brand-info)',
        titleColor: 'var(--brand-surface)',
        bodyColor: 'var(--brand-surface)',
        cornerRadius: 8,
        callbacks: {
          label: (ctx) => ` ${ctx.label}: ${ctx.raw} (${((ctx.raw / totalLoanStatusSum) * 100).toFixed(0)}%)`
        }
      }
    }
  };

  const loanStatusLegend = loanStatusLabels.map((label, idx) => ({
    label,
    count: loanStatusValues[idx],
    pct: `${Math.round((loanStatusValues[idx] / totalLoanStatusSum) * 100)}%`,
    color: loanStatusColors[idx]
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
            <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Store pulse</p>
            <p className="truncate text-xs font-medium text-[var(--brand-muted)]">A live snapshot of your business at a glance</p>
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
          src="/images/Hero/hero4.png"
          alt=""
          className="absolute inset-0 h-full w-full object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[var(--brand-primary-dark)]/95 via-[var(--brand-primary-dark)]/80 to-[var(--brand-primary-dark)]/15" />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--brand-primary-dark)]/35 via-transparent to-[var(--brand-surface)]/[0.04]" />
        <div className="relative z-10 flex h-full w-full items-center px-5 sm:px-9">
          <div className="max-w-[58%] sm:max-w-[52%]">
            <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-gold)]/30 bg-[var(--brand-text)]/20 px-2.5 py-1 text-[8px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold)] backdrop-blur-sm sm:text-[9px]">
              <FaGem className="text-[var(--brand-gold-light)]" />
              Admin dashboard
            </span>
            <p className="text-xs font-semibold tracking-wide text-[var(--brand-gold-light)] sm:text-base" style={{ color: "var(--brand-gold-light)", textShadow: "0 1px 4px rgba(var(--brand-text-rgb), 0.8)" }}>Welcome to</p>
            <h1
              className="mt-0.5 font-serif text-3xl font-bold leading-none sm:text-5xl"
              style={{ color: "var(--brand-gold-light)", textShadow: "0 2px 8px rgba(var(--brand-text-rgb), 0.9)" }}
            >
              Fashion Hub
            </h1>
            <p className="mt-2 max-w-md text-[10px] leading-relaxed text-[var(--brand-surface)]/90 sm:text-sm" style={{ color: "var(--brand-surface)", textShadow: "0 1px 4px rgba(var(--brand-text-rgb), 0.85)" }}>
              Your trusted jewellery &amp; gold loan management partner
            </p>
            <div className="mt-3 hidden items-center gap-2 text-[9px] font-bold uppercase tracking-[0.2em] text-[var(--brand-gold-light)] sm:flex" style={{ color: "var(--brand-gold-light)", textShadow: "0 1px 4px rgba(var(--brand-text-rgb), 0.85)" }}>
              <span>Purity</span><span className="text-[var(--brand-surface)]/50">|</span>
              <span>Trust</span><span className="text-[var(--brand-surface)]/50">|</span>
              <span>Prosperity</span>
            </div>
          </div>
          <div className="ml-auto hidden max-w-[180px] space-y-3 pr-3 text-[var(--brand-gold-light)] lg:block" style={{ color: "var(--brand-gold-light)", textShadow: "0 1px 4px rgba(var(--brand-text-rgb), 0.85)" }}>
            <div className="flex items-center gap-2">
              <FaGem className="shrink-0 text-lg" />
              <span className="text-[9px] font-bold uppercase leading-tight tracking-wide">Traditional Values</span>
            </div>
            <div className="flex items-center gap-2">
              <FaShieldAlt className="shrink-0 text-lg" />
              <span className="text-[9px] font-bold uppercase leading-tight tracking-wide">Modern Management</span>
            </div>
            <div className="flex items-center gap-2">
              <FiUsers className="shrink-0 text-lg" />
              <span className="text-[9px] font-bold uppercase leading-tight tracking-wide">Customer Satisfaction</span>
            </div>
          </div>
        </div>
      </section>

      {accountPlan && (
        <section aria-label="Account plan" className="relative overflow-hidden rounded-2xl border border-[var(--brand-gold)]/80 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-gold)]/70 p-4 shadow-sm shadow-amber-900/[0.04] sm:p-5">
          <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-14 h-40 w-40 rounded-full bg-[var(--brand-gold)]/30 blur-3xl" />
          <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand-gold)]/70 bg-[var(--brand-surface)] text-[var(--brand-gold)] shadow-sm">
                <FaShieldAlt />
              </span>
              <div className="min-w-0">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-muted)]">Account plan</p>
                <h2 className="mt-1 truncate text-lg font-black text-[var(--brand-text)]">
                  <span className="capitalize">{accountPlan.account_plan_type || "—"}</span>
                  {accountPlan.plan_name ? ` · ${accountPlan.plan_name}` : ""}
                </h2>
                {(accountPlan.is_lifetime || accountPlan.duration === "lifetime") && (
                  <span className="mt-1 inline-flex rounded-full bg-[var(--brand-accent)] px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-[var(--brand-accent)]">
                    Lifetime · One-time payment
                  </span>
                )}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3">
              {(accountPlan.is_lifetime || accountPlan.duration === "lifetime") && (
                <span className="text-xs font-semibold text-[var(--brand-accent)]">Auto-renewal disabled</span>
              )}
              {!(accountPlan.is_lifetime || accountPlan.duration === "lifetime")
                && (recurringSetupExists || ["cancelled", "completed"].includes(recurringStatus)) && (
                <div className="flex flex-col items-start gap-1">
                  <span className="text-xs font-semibold text-[var(--brand-primary)]">
                    {renewalCancellationScheduled
                      ? "Auto-renewal cancellation scheduled"
                      : ["cancelled", "completed"].includes(recurringStatus)
                        ? "Auto-renewal cancelled"
                        : recurringStatus === "created"
                          ? "Billing setup pending"
                          : "Auto-renewal enabled"}
                  </span>
                  {["authenticated", "active"].includes(recurringStatus) && !renewalCancellationScheduled && (
                    <button
                      type="button"
                      disabled={cancelingRenewal}
                      onClick={cancelAutomaticRenewal}
                      className="text-xs font-bold text-[var(--brand-danger)] underline decoration-rose-300 underline-offset-2 hover:text-[var(--brand-danger)] disabled:opacity-50"
                    >
                      {cancelingRenewal ? "Cancelling…" : "Cancel auto-renew"}
                    </button>
                  )}
                </div>
              )}
              <dl className="grid gap-2 text-sm sm:grid-cols-2 sm:gap-3">
                <div className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/85 px-3.5 py-2.5 shadow-sm">
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--brand-muted)]">Starts</dt>
                  <dd className="mt-1 font-bold text-[var(--brand-text)]">{formatAccountDate(accountPlan.account_start_date)}</dd>
                </div>
                <div className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/85 px-3.5 py-2.5 shadow-sm">
                  <dt className="text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--brand-muted)]">Ends</dt>
                  <dd className="mt-1 font-bold text-[var(--brand-text)]">
                    {accountPlan.is_lifetime || accountPlan.duration === "lifetime"
                      ? "Lifetime / No Expiry"
                      : formatAccountDate(accountPlan.account_end_date)}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </section>
      )}

      {showTrialWarning && (
        <div className="fixed inset-0 z-[145] flex h-screen w-screen items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-sm [height:100dvh]">
          <section role="alertdialog" aria-modal="true" aria-labelledby="trial-expiry-title" className="w-full max-w-md rounded-2xl bg-[var(--brand-surface)] p-6 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-gold)] text-[var(--brand-gold)]"><FiAlertTriangle /></span>
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-gold)]">Trial ending soon</p>
                <h2 id="trial-expiry-title" className="mt-1 text-xl font-black text-[var(--brand-text)]">
                  {accountPlan.trial_days_remaining} {Number(accountPlan.trial_days_remaining) === 1 ? "day" : "days"} remaining
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--brand-text)]">
                  Your {accountPlan.plan_name} trial ends {formatAccountDate(accountPlan.trial_end_date)}. Contact the Super Admin before then to keep using your shop account.
                </p>
              </div>
            </div>
            <div className="mt-5">
              <button type="button" disabled={assistanceSubmitting} onClick={askSuperAdminForSubscription} className="rounded-xl border border-[var(--brand-border)] px-4 py-3 text-sm font-bold text-[var(--brand-text)] disabled:opacity-50">
                {assistanceSubmitting ? "Sending…" : assistanceRequested ? "View Super Admin contact" : "Ask Super Admin"}
              </button>
            </div>
            <button type="button" onClick={() => setDismissedTrialEndDate(accountPlan.trial_end_date)} className="mt-3 w-full rounded-xl px-4 py-2 text-xs font-semibold text-[var(--brand-muted)] hover:bg-[var(--brand-surface)]">
              Remind me later
            </button>
          </section>
        </div>
      )}

      {superAdminContactOpen && (
        <div className="fixed inset-0 z-[160] flex items-center justify-center bg-[var(--brand-text)]/60 p-4 backdrop-blur-sm">
          <section role="dialog" aria-modal="true" aria-labelledby="super-admin-contact-title" className="w-full max-w-md rounded-2xl bg-[var(--brand-surface)] p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Subscription assistance</p>
                <h2 id="super-admin-contact-title" className="mt-1 text-xl font-black text-[var(--brand-text)]">Contact Super Admin</h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--brand-text)]">
                  {assistanceRequested
                    ? "Your request was sent. You can also contact the Super Admin directly."
                    : "Super Admin contact details"}
                </p>
              </div>
              <button type="button" onClick={() => setSuperAdminContactOpen(false)} aria-label="Close contact details" className="rounded-lg px-2 py-1 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)]">✕</button>
            </div>
            <dl className="mt-5 space-y-3">
              <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4">
                <dt className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Super Admin email</dt>
                <dd className="mt-1 break-all text-sm font-semibold text-[var(--brand-text)]">
                  {superAdminContact?.email
                    ? <a className="text-[var(--brand-primary)] underline" href={`mailto:${superAdminContact.email}`}>{superAdminContact.email}</a>
                    : "Not provided"}
                </dd>
              </div>
              <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4">
                <dt className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Mobile number</dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--brand-text)]">
                  {superAdminContact?.phone
                    ? <a className="text-[var(--brand-primary)] underline" href={`tel:${superAdminContact.phone}`}>{superAdminContact.phone}</a>
                    : "Not provided"}
                </dd>
              </div>
            </dl>
            {!superAdminContact?.email && !superAdminContact?.phone && (
              <p role="status" className="mt-3 text-xs text-[var(--brand-gold)]">Contact details are not configured. Your request was still sent to the Super Admin.</p>
            )}
            <button type="button" onClick={() => setSuperAdminContactOpen(false)} className="mt-5 w-full rounded-xl bg-[var(--brand-primary)] px-4 py-3 text-sm font-bold text-[var(--brand-surface)] hover:bg-[var(--brand-primary-dark)]">Close</button>
          </section>
        </div>
      )}

      <section aria-label="Business overview" className="relative isolate space-y-4 overflow-hidden rounded-[28px] border border-[var(--brand-gold)]/60 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/60 p-4 shadow-[0_16px_40px_rgba(var(--brand-text-rgb), 0.06)] sm:p-6">
        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-24 -z-10 h-64 w-64 rounded-full bg-[var(--brand-gold)]/30 blur-3xl" />
        <div className="flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand-primary)] bg-[var(--brand-surface)] text-[var(--brand-primary)] shadow-sm">
              <FiActivity size={19} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--brand-primary)]">Live store overview</p>
              <h2 className="mt-0.5 text-base font-extrabold text-[var(--brand-text)]">Business at a glance</h2>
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
                  <span
                    className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/[0.16] text-lg text-[var(--brand-surface)] shadow-inner shadow-white/10 backdrop-blur-sm transition-transform duration-300 group-hover:scale-105"
                  >
                    {card.icon}
                  </span>
                  <p className="truncate text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--brand-surface)]/85">{card.label}</p>
                </div>
                <button
                  type="button"
                  aria-label={`View ${card.label}`}
                  onClick={() => navigate({
                    total_customers: "/admin/loans/customermanagement",
                    gold_stock_value: "/admin/products/stock",
                    total_products: "/admin/products/all",
                    total_categories: "/admin/products/category",
                    completed_loans: "/admin/loans/allloans",
                    low_stock_products: "/admin/products/stock"
                  }[card.id] || "/admin/loans/allloans")}
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--brand-surface)]/25 bg-[var(--brand-surface)]/[0.14] text-[var(--brand-surface)] shadow-sm backdrop-blur-sm transition hover:scale-105 hover:bg-[var(--brand-surface)]/25 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-surface)]"
                >
                  <FiChevronRight />
                </button>
              </div>
              <div className="relative z-10 mt-4 min-w-0 rounded-2xl border border-[var(--brand-surface)]/[0.12] bg-[var(--brand-text)]/[0.11] px-4 py-3 shadow-inner shadow-white/[0.04] backdrop-blur-sm">
                <p className="truncate text-[32px] font-black leading-none tracking-tight text-[var(--brand-surface)] tabular-nums drop-shadow-sm">{card.value}</p>
                <div
                  className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/[0.13] px-2.5 py-1 text-[10px] font-bold text-[var(--brand-surface)] shadow-sm backdrop-blur-sm"
                >
                  <span
                    style={{ backgroundColor: card.id === "today_collection" ? "var(--brand-gold-light)" : metricsError ? "var(--brand-danger)" : "var(--brand-primary-light)" }}
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${!metricsError && card.id !== "today_collection" ? "animate-pulse" : ""}`}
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
                Quick Actions & Shortcuts
              </h3>
              <p className="mt-0.5 text-[10px] text-[var(--brand-muted)]">Jump straight into common tasks</p>
            </div>
          </div>
          <span className="rounded-full border border-[var(--brand-surface)] bg-[var(--brand-surface)] px-2.5 py-1 text-[10px] font-semibold text-[var(--brand-muted)] shadow-sm">One-click management</span>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
          {[
            { label: "Add Product", icon: <FiBox size={18} />, color: "from-[var(--brand-primary-dark)] to-[var(--brand-primary)]", path: "/admin/products/add" },
            { label: "New Bill", icon: <FiFileText size={18} />, color: "from-[var(--brand-primary-dark)] to-[var(--brand-primary)]", path: "/admin/billings?new=1" },
            { label: "New Loan", icon: <FaHandHoldingUsd size={18} />, color: "from-[var(--brand-primary)] to-[var(--brand-primary-light)]", path: "/admin/loans/createloan" },
            { label: "All Loans", icon: <FaCoins size={18} />, color: "from-[var(--brand-primary)] to-[var(--brand-primary-light)]", path: "/admin/loans/allloans" },
            { label: "Customers", icon: <FiUsers size={18} />, color: "from-[var(--brand-gold)] to-[var(--brand-gold-light)]", path: "/admin/loans/customermanagement" },
            { label: "Stock Details", icon: <FiBox size={18} />, color: "from-[var(--brand-gold-dark)] to-[var(--brand-gold)]", path: "/admin/products/stock" },
            { label: "Add Fund", icon: <FiPlus size={18} />, color: "from-[var(--brand-primary)] to-[var(--brand-primary-light)]", path: "/admin/funds" },
            { label: "Daily Gold Rate", icon: <FaGem size={18} />, color: "from-[var(--brand-primary-dark)] to-[var(--brand-primary)]", path: "/admin/settings/daily-gold-rate" }
          ].map((action) => (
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

      {/* ── Middle Section: Charts (Sales Overview & Loan Status) ──── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Sales Overview (65% width) */}
        <div className="flex flex-col rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-surface)]/80 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                <FiFileText size={17} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[var(--brand-text)] sm:text-lg">Sales Overview</h3>
                <p className="mt-0.5 text-[10px] font-medium text-[var(--brand-muted)]">Live billing data · refreshes every 30 seconds</p>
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
                  : <div className="flex h-full items-center justify-center text-sm font-medium text-[var(--brand-muted)]">No sales recorded for this period.</div>}
          </div>
        </div>

        {/* Right: Loan Status Donut Chart (35% width, Replacing Order Status) */}
        <div className="flex min-w-0 flex-col justify-between rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/40 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 lg:col-span-4">
          <div className="mb-2 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand-gold)] bg-[var(--brand-gold)] text-[var(--brand-gold)]">
                <FaCoins size={17} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[var(--brand-text)] sm:text-lg">Loan Status</h3>
                <p className="text-[10px] font-medium text-[var(--brand-muted)]">Portfolio breakdown</p>
              </div>
            </div>
          </div>
          <div className="my-auto flex min-w-0 flex-col items-center justify-between gap-4 py-2 2xl:flex-row">
            {/* Donut with center text */}
            <div className="relative flex h-40 w-40 shrink-0 items-center justify-center">
              <Doughnut data={doughnutData} options={doughnutOptions} />
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-2xl font-black text-[var(--brand-text)] leading-none">
                  {totalLoansCount}
                </span>
                <span className="text-[11px] font-bold text-[var(--brand-muted)] mt-1 uppercase tracking-wider">
                  Loans
                </span>
              </div>
            </div>

            {/* Legend breakdown list matching the screenshot */}
            <div className="w-full min-w-0 flex-1 space-y-1.5">
              {loanStatusLegend.map((item) => (
                <div key={item.label} className="flex min-w-0 items-center justify-between gap-2 rounded-lg border border-[var(--brand-surface)]/80 bg-[var(--brand-surface)]/80 px-2.5 py-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2 text-[var(--brand-text)] font-medium">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0"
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

      {/* ── Bottom Section: Recent Loans & Top Selling Products ───── */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Left: Recent Loans (65% width, replacing Recent Orders properly) */}
        <div className="flex flex-col rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-surface)]/80 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 lg:col-span-8">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                <FaHandHoldingUsd size={17} />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-[var(--brand-text)] sm:text-lg">Recent Loans</h3>
                <p className="text-[10px] font-medium text-[var(--brand-muted)]">Latest customer loan activity</p>
              </div>
            </div>
            <button
              onClick={() => navigate('/admin/loans/allloans')}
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
                  <th className="px-4 py-3.5">Loan ID</th>
                  <th className="px-4 py-3.5">Customer</th>
                  <th className="px-4 py-3.5">Products</th>
                  <th className="px-4 py-3.5">Amount</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Date</th>
                  <th className="rounded-tr-xl px-4 py-3.5 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-surface)]">
                {recentLoans.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-4 py-10 text-center">
                      <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                        <FaHandHoldingUsd size={17} />
                      </span>
                      <span className="block text-xs font-bold text-[var(--brand-text)]">No recent loans yet</span>
                      <span className="mt-1 block text-[10px] text-[var(--brand-muted)]">New loan activity will appear here.</span>
                    </td>
                  </tr>
                ) : recentLoans.map((loan, idx) => (
                  <tr key={idx} className="group bg-[var(--brand-surface)] text-[var(--brand-text)] transition-colors odd:bg-[var(--brand-surface)] even:bg-[var(--brand-surface)]/45 hover:bg-[var(--brand-primary)]/55">
                    <td className="whitespace-nowrap px-4 py-3.5 font-bold text-[var(--brand-muted)]">{idx + 1}</td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2 py-1 font-mono text-[10px] font-bold text-[var(--brand-text)]">{loan.id}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-extrabold text-[var(--brand-text)]">{loan.customer}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <img
                          src={getDashboardImageUrl(loan.img)}
                          alt={loan.jewellery}
                          className="h-9 w-9 shrink-0 rounded-xl border border-[var(--brand-gold)] bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-surface)] p-1 object-contain shadow-sm"
                          onError={(e) => {
                            e.currentTarget.onerror = null;
                            e.currentTarget.src = "/images/categories/necklacecat.png";
                          }}
                        />
                        <span className="max-w-[120px] truncate font-semibold text-[var(--brand-text)] sm:max-w-none">
                          {loan.jewellery}
                        </span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-extrabold text-[var(--brand-text)]">{formatCurrency(loan.amount)}</td>
                    <td className="px-4 py-3.5">
                      <span className={`inline-flex rounded-full border border-current/10 px-2.5 py-1 text-[10px] ${getStatusBadge(loan.status)}`}>
                        {loan.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 font-medium text-[var(--brand-muted)]">{loan.date}</td>
                    <td className="px-4 py-3.5 text-center">
                      <button
                        onClick={() => navigate(loan.rawId ? `/admin/loans/details/${loan.rawId}` : '/admin/loans/allloans')}
                        aria-label={`View loan ${loan.id}`}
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

        {/* Right: Top Selling Products (35% width, Matching Screenshot) */}
        <div className="flex flex-col justify-between rounded-2xl border border-[var(--brand-border)]/70 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-gold)]/40 p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <h3 className="text-base font-extrabold text-[var(--brand-text)] sm:text-lg">Latest Products</h3>
              <p className="text-[10px] font-medium text-[var(--brand-muted)]">Recently added to your catalog</p>
            </div>
            <button
              onClick={() => navigate('/admin/products/all')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-gold)] bg-[var(--brand-surface)] px-3 py-2 text-[11px] font-extrabold text-[var(--brand-gold)] shadow-sm transition hover:border-[var(--brand-gold)] hover:bg-[var(--brand-gold)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold)]"
            >
              View All <FiArrowRight className="text-xs" />
            </button>
          </div>

          <div className="my-auto space-y-2.5">
            {topProducts.length === 0 ? (
              <div className="py-8 text-center">
                <span className="mx-auto mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-gold)]">
                  <FiBox size={17} />
                </span>
                <span className="block text-xs font-bold text-[var(--brand-text)]">No products yet</span>
                <span className="mt-1 block text-[10px] text-[var(--brand-muted)]">Your newest catalog items will appear here.</span>
              </div>
            ) : topProducts.map((prod) => (
              <div key={prod.id} className="group flex items-center justify-between gap-3 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-2.5 transition hover:border-[var(--brand-gold)] hover:bg-[var(--brand-surface)] hover:shadow-sm">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={getDashboardImageUrl(prod.img)}
                    alt={prod.name}
                    className="h-11 w-11 shrink-0 rounded-xl border border-[var(--brand-gold)] bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-surface)] p-1 object-contain shadow-sm"
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = "/images/categories/necklacecat.png";
                    }}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-extrabold leading-tight text-[var(--brand-text)] transition-colors group-hover:text-[var(--brand-primary)]">
                      {prod.name}
                    </p>
                    <p className="mt-1 text-[10px] font-medium text-[var(--brand-muted)]">
                      {prod.cat}
                    </p>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <span className="text-xs sm:text-sm font-extrabold text-[var(--brand-text)]">
                    {formatCurrency(prod.price)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

    </div>
  );
};

export default Dashboard;
