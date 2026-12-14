import { useState, useMemo } from "react";
import { Bar, Line, Doughnut } from "react-chartjs-2";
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
import { BarChart3, TrendingUp, PieChart, Calendar, RefreshCcw } from "lucide-react";
import { formatCompactCurrency, formatCurrency } from "../../utils/currency";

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

export default function RevenueCharts({
  analyticsData = {},
  subscriptionData = {},
  loading = false,
  onRefresh
}) {
  const [activeTab, setActiveTab] = useState("monthly"); // "daily" | "weekly" | "monthly" | "yearly" | "growth"

  // 1. Data calculation based on activeTab
  const currentChartData = useMemo(() => {
    const daily = analyticsData.daily || [];
    const weekly = analyticsData.weekly || [];
    const monthly = analyticsData.monthly || [];
    const yearly = analyticsData.yearly || [];
    const growth = analyticsData.growth || [];

    switch (activeTab) {
      case "daily":
        return {
          labels: daily.length > 0 ? daily.map((d) => d.label || d.date) : ["No Data"],
          datasets: [
            {
              label: "Daily Revenue",
              data: daily.length > 0 ? daily.map((d) => d.revenue) : [0],
              backgroundColor: "var(--brand-primary-dark)",
              hoverBackgroundColor: "var(--brand-primary)",
              borderRadius: 6,
              maxBarThickness: 32
            }
          ]
        };

      case "weekly":
        return {
          labels: weekly.length > 0 ? weekly.map((w) => w.label) : ["No Data"],
          datasets: [
            {
              label: "Weekly Revenue",
              data: weekly.length > 0 ? weekly.map((w) => w.revenue) : [0],
              backgroundColor: "var(--brand-primary)",
              hoverBackgroundColor: "var(--brand-primary-dark)",
              borderRadius: 8,
              maxBarThickness: 40
            }
          ]
        };

      case "yearly":
        return {
          labels: yearly.length > 0 ? yearly.map((y) => y.label) : ["No Data"],
          datasets: [
            {
              label: "Yearly Revenue",
              data: yearly.length > 0 ? yearly.map((y) => y.revenue) : [0],
              backgroundColor: "var(--brand-primary-dark)",
              hoverBackgroundColor: "var(--brand-primary)",
              borderRadius: 8,
              maxBarThickness: 48
            }
          ]
        };

      case "growth":
        return {
          labels: growth.length > 0 ? growth.map((g) => g.label) : ["No Data"],
          datasets: [
            {
              type: "line",
              label: "Growth Rate (%)",
              data: growth.length > 0 ? growth.map((g) => g.growthRate) : [0],
              borderColor: "var(--brand-primary-light)",
              backgroundColor: "rgba(var(--brand-primary-rgb), 0.12)",
              borderWidth: 2.5,
              fill: true,
              tension: 0.35,
              pointBackgroundColor: "var(--brand-primary-light)",
              pointBorderColor: "var(--brand-surface)",
              pointBorderWidth: 2,
              pointRadius: 4,
              pointHoverRadius: 6,
              yAxisID: "y1"
            },
            {
              type: "bar",
              label: "Revenue (₹)",
              data: growth.length > 0 ? growth.map((g) => g.revenue) : [0],
              backgroundColor: "rgba(var(--brand-primary-rgb), 0.8)",
              hoverBackgroundColor: "var(--brand-primary-dark)",
              borderRadius: 6,
              maxBarThickness: 28,
              yAxisID: "y"
            }
          ]
        };

      case "monthly":
      default:
        return {
          labels: monthly.length > 0 ? monthly.map((m) => m.label) : ["No Data"],
          datasets: [
            {
              label: "Monthly Revenue",
              data: monthly.length > 0 ? monthly.map((m) => m.revenue) : [0],
              backgroundColor: "var(--brand-primary-dark)",
              hoverBackgroundColor: "var(--brand-primary)",
              borderRadius: 8,
              maxBarThickness: 36
            }
          ]
        };
    }
  }, [activeTab, analyticsData]);

  // Options for main chart
  const barChartOptions = useMemo(() => {
    const isGrowth = activeTab === "growth";
    return {
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false
      },
      plugins: {
        legend: {
          display: isGrowth,
          position: "top",
          labels: {
            usePointStyle: true,
            boxWidth: 8,
            font: { size: 12, weight: 600 }
          }
        },
        tooltip: {
          backgroundColor: "var(--brand-info)",
          titleFont: { size: 13, weight: 700 },
          bodyFont: { size: 12 },
          padding: 12,
          cornerRadius: 10,
          callbacks: {
            label: function (context) {
              const label = context.dataset.label || "";
              const val = context.raw || 0;
              if (label.includes("(%)") || label.includes("Growth")) {
                return `${label}: ${val}%`;
              }
              return `${label}: ${formatCurrency(val)}`;
            }
          }
        }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            font: { size: 11, weight: 600 },
            color: "var(--brand-info)"
          }
        },
        y: {
          grid: { color: "var(--brand-surface)", strokeDashArray: [4, 4] },
          ticks: {
            font: { size: 11 },
            color: "var(--brand-info)",
            callback: (val) => (val >= 1000 ? `₹${(val / 1000).toFixed(0)}k` : formatCurrency(val))
          }
        },
        ...(isGrowth && {
          y1: {
            position: "right",
            grid: { display: false },
            ticks: {
              font: { size: 11 },
              color: "var(--brand-primary-light)",
              callback: (val) => `${val}%`
            }
          }
        })
      }
    };
  }, [activeTab]);

  // 2. Subscription Plan Distribution Doughnut Chart
  const doughnutData = useMemo(() => {
    const items = subscriptionData.items || [];
    const filtered = items.filter((item) => (item.totalRevenue || 0) > 0);
    const dataToUse = filtered.length > 0 ? filtered : items.slice(0, 5);

    const labels = dataToUse.map((p) => p.planName);
    const revenues = dataToUse.map((p) => p.totalRevenue || 0);
    const colors = [
      "var(--brand-primary-dark)",
      "var(--brand-primary)",
      "var(--brand-primary-light)",
      "var(--brand-gold)",
      "var(--brand-info)",
      "var(--brand-muted)",
      "var(--brand-info)"
    ];

    return {
      labels: labels.length > 0 ? labels : ["No Subscriptions"],
      datasets: [
        {
          data: revenues.length > 0 ? revenues : [1],
          backgroundColor: colors.slice(0, Math.max(1, labels.length)),
          borderWidth: 2,
          borderColor: "var(--brand-surface)",
          hoverOffset: 6
        }
      ]
    };
  }, [subscriptionData]);

  const doughnutOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: "bottom",
        labels: {
          usePointStyle: true,
          boxWidth: 8,
          font: { size: 11, weight: 600 },
          padding: 14
        }
      },
      tooltip: {
        backgroundColor: "var(--brand-info)",
        padding: 10,
        cornerRadius: 8,
        callbacks: {
          label: (context) => {
            const val = context.raw || 0;
            return ` ${formatCurrency(val)}`;
          }
        }
      }
    },
    cutout: "68%"
  };

  const tabs = [
    { id: "monthly", label: "Monthly Revenue" },
    { id: "daily", label: "Daily (Last 30D)" },
    { id: "weekly", label: "Weekly Trend" },
    { id: "yearly", label: "Yearly Comparison" },
    { id: "growth", label: "Growth Analytics" }
  ];

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Main Revenue Chart (8 cols on lg) */}
      <div className="flex flex-col justify-between rounded-3xl border border-[var(--brand-border)]/80 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/30 p-5 shadow-sm sm:p-6 lg:col-span-8">
        {/* Header & Tabs */}
        <div>
          <div className="flex flex-col justify-between gap-3 border-b border-[var(--brand-surface)] pb-4 sm:flex-row sm:items-center">
            <div>
              <h2 className="flex items-center gap-2 text-base font-black tracking-tight text-[var(--brand-text)] sm:text-lg">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                  <BarChart3 className="h-4 w-4" />
                </span>
                Revenue Analytics & Trends
              </h2>
              <p className="mt-1 text-xs text-[var(--brand-muted)]">
                Real-time subscription income performance aggregated from verified database transactions
              </p>
            </div>

            {onRefresh && (
              <button
                type="button"
                onClick={onRefresh}
                className="inline-flex items-center gap-1.5 self-start rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-xs font-bold text-[var(--brand-text)] shadow-sm transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-primary)] sm:self-auto"
                title="Refresh analytics data"
              >
                <RefreshCcw className="h-3.5 w-3.5" />
                Refresh
              </button>
            )}
          </div>

          {/* Interactive Navigation Pills */}
          <div className="mt-4 flex flex-wrap gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`rounded-xl border px-3 py-2 text-xs font-bold transition-all ${
                  activeTab === tab.id
                    ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sm"
                    : "border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {/* Chart Canvas */}
        <div className="mt-6 h-72 sm:h-80 w-full relative">
          {loading ? (
            <div className="flex h-full w-full items-center justify-center">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--brand-primary)] border-t-transparent" />
            </div>
          ) : activeTab === "growth" ? (
            <Line data={currentChartData} options={barChartOptions} />
          ) : (
            <Bar data={currentChartData} options={barChartOptions} />
          )}
        </div>
      </div>

      {/* Secondary Chart: Plan Revenue Distribution (4 cols on lg) */}
      <div className="flex flex-col justify-between rounded-3xl border border-[var(--brand-border)]/80 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/30 p-5 shadow-sm sm:p-6 lg:col-span-4">
        <div>
          <div className="flex items-center justify-between border-b border-[var(--brand-surface)] pb-4">
            <div>
            <h2 className="flex items-center gap-2 text-base font-black tracking-tight text-[var(--brand-text)] sm:text-lg">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                <PieChart className="h-4 w-4" />
              </span>
                Plan Distribution
              </h2>
            <p className="mt-1 text-xs text-[var(--brand-muted)]">Revenue share by subscription tier</p>
            </div>
          </div>

          <div className="mt-4 text-center">
            <span className="text-xs font-medium text-[var(--brand-muted)]">Total Subscription Income</span>
            <p className="text-xl font-black text-[var(--brand-text)]" title={formatCurrency(subscriptionData.totalAllRevenue || 0)}>
              {formatCompactCurrency(subscriptionData.totalAllRevenue || 0)}
            </p>
          </div>
        </div>

        {/* Donut Chart Canvas */}
        <div className="mt-2 h-64 sm:h-72 w-full relative flex items-center justify-center">
          {loading ? (
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--brand-primary)] border-t-transparent" />
          ) : (
            <Doughnut data={doughnutData} options={doughnutOptions} />
          )}
        </div>
      </div>
    </div>
  );
}
