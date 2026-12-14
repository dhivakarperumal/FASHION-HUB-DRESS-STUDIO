import { TrendingUp, TrendingDown, DollarSign, Calendar, Clock, AlertCircle, CreditCard } from "lucide-react";
import { formatCompactCurrency, formatCurrency } from "../../utils/currency";

const metricTones = {
  forest: {
    card: "border-[var(--brand-primary)] border-t-4 border-t-emerald-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]",
    icon: "bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-emerald-900/15",
    detail: "text-[var(--brand-primary)]",
    dot: "bg-[var(--brand-primary)]",
    glow: "bg-[var(--brand-primary)]/35"
  },
  gold: {
    card: "border-[var(--brand-gold)] border-t-4 border-t-amber-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-gold)]",
    icon: "bg-[var(--brand-gold)] text-[var(--brand-surface)] shadow-amber-900/15",
    detail: "text-[var(--brand-gold)]",
    dot: "bg-[var(--brand-gold)]",
    glow: "bg-[var(--brand-gold)]/35"
  },
  blue: {
    card: "border-[var(--brand-primary)] border-t-4 border-t-sky-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]",
    icon: "bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sky-900/15",
    detail: "text-[var(--brand-primary)]",
    dot: "bg-[var(--brand-primary)]",
    glow: "bg-[var(--brand-primary)]/35"
  },
  indigo: {
    card: "border-[var(--brand-accent)] border-t-4 border-t-violet-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-accent)]",
    icon: "bg-[var(--brand-accent)] text-[var(--brand-surface)] shadow-violet-900/15",
    detail: "text-[var(--brand-accent)]",
    dot: "bg-[var(--brand-accent)]",
    glow: "bg-[var(--brand-accent)]/35"
  },
  teal: {
    card: "border-[var(--brand-primary)] border-t-4 border-t-teal-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]",
    icon: "bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-teal-900/15",
    detail: "text-[var(--brand-primary)]",
    dot: "bg-[var(--brand-primary)]",
    glow: "bg-[var(--brand-primary)]/35"
  },
  rust: {
    card: "border-[var(--brand-danger)] border-t-4 border-t-rose-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-danger)]",
    icon: "bg-[var(--brand-danger)] text-[var(--brand-surface)] shadow-rose-900/15",
    detail: "text-[var(--brand-danger)]",
    dot: "bg-[var(--brand-danger)]",
    glow: "bg-[var(--brand-danger)]/35"
  }
};

export default function RevenueSummaryCards({ data = {}, loading = false }) {
  const cards = [
    {
      id: "total_revenue",
      title: "Total Revenue",
      amount: data.totalRevenue ?? 0,
      subtext: `${data.paidTransactions || 0} Successful Transactions`,
      badge: "All Time",
      badgeType: "emerald",
      icon: DollarSign,
      tone: "forest"
    },
    {
      id: "today_revenue",
      title: "Today's Revenue",
      amount: data.todayRevenue ?? 0,
      subtext: data.todayGrowth !== 0 ? `${data.todayGrowth > 0 ? "+" : ""}${data.todayGrowth}% vs yesterday` : "Same as yesterday",
      growth: data.todayGrowth,
      icon: Clock,
      tone: "gold"
    },
    {
      id: "month_revenue",
      title: "This Month's Revenue",
      amount: data.thisMonthRevenue ?? 0,
      subtext: data.monthGrowth !== 0 ? `${data.monthGrowth > 0 ? "+" : ""}${data.monthGrowth}% vs last month` : "Calculated MTD",
      growth: data.monthGrowth,
      icon: Calendar,
      tone: "blue"
    },
    {
      id: "year_revenue",
      title: "This Year's Revenue",
      amount: data.thisYearRevenue ?? 0,
      subtext: data.yearGrowth !== 0 ? `${data.yearGrowth > 0 ? "+" : ""}${data.yearGrowth}% vs last year` : "Calculated YTD",
      growth: data.yearGrowth,
      icon: TrendingUp,
      tone: "indigo"
    },
    {
      id: "subscription_revenue",
      title: "Subscription Revenue",
      amount: data.totalSubscriptionRevenue ?? 0,
      subtext: `${data.activeSubscribers || 0} Active Gold Shops`,
      icon: CreditCard,
      tone: "teal"
    },
    {
      id: "pending_payments",
      title: "Pending Payments",
      amount: data.pendingPaymentsAmount ?? 0,
      subtext: `${data.pendingPaymentsCount || 0} Invoices Pending`,
      badge: data.pendingPaymentsCount > 0 ? `${data.pendingPaymentsCount} Unpaid` : "Clear",
      badgeType: data.pendingPaymentsCount > 0 ? "amber" : "emerald",
      icon: AlertCircle,
      tone: "rust"
    }
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {cards.map((card) => {
        const Icon = card.icon;
        const colors = metricTones[card.tone] || metricTones.forest;
        const hasGrowth = card.growth !== undefined;
        const isPositive = (card.growth || 0) >= 0;

        return (
          <div
            key={card.id}
            className={`group relative isolate flex min-h-36 min-w-0 items-center justify-between gap-3 overflow-hidden rounded-2xl border p-4 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl sm:p-5 ${colors.card}`}
          >
            <span aria-hidden="true" className={`absolute -right-8 -top-10 h-28 w-28 rounded-full blur-2xl transition duration-300 group-hover:scale-125 ${colors.glow}`} />
            <div className="relative min-w-0 flex-1">
              <p className="truncate text-[10px] font-extrabold uppercase tracking-[0.12em] text-[var(--brand-muted)] sm:text-[11px]">{card.title}</p>
              {loading
                ? <div className="mt-2 h-8 w-32 animate-pulse rounded-lg bg-[var(--brand-border)]/80" />
                : <p title={formatCurrency(card.amount)} className="mt-2 truncate text-2xl font-black leading-none tracking-tight text-[var(--brand-text)] sm:text-3xl">{formatCompactCurrency(card.amount)}</p>}
              <div className={`mt-3 flex min-h-5 min-w-0 items-center gap-1.5 text-[10px] leading-4 sm:text-[11px] ${colors.detail}`}>
                {loading
                  ? <div className="h-3 w-28 animate-pulse rounded bg-[var(--brand-border)]/80" />
                  : (
                    <>
                      {hasGrowth
                        ? (
                          <span className={`shrink-0 ${isPositive ? "text-[var(--brand-primary)]" : "text-[var(--brand-danger)]"}`}>
                            {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                          </span>
                        )
                        : <span className={`h-2 w-2 shrink-0 rounded-full ${colors.dot}`} />}
                      <span className="min-w-0 flex-1 font-bold leading-4">{card.subtext}</span>
                    </>
                  )}
                {card.badge && !loading && (
                  <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[9px] font-extrabold uppercase tracking-wide ${card.badgeType === "amber" ? "border-[var(--brand-gold)] bg-[var(--brand-gold)] text-[var(--brand-gold)]" : "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]"}`}>
                    {card.badge}
                  </span>
                )}
              </div>
            </div>
            <span className={`relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl shadow-lg sm:h-12 sm:w-12 ${colors.icon}`}>
              <Icon size={22} strokeWidth={2} />
            </span>
          </div>
        );
      })}
    </div>
  );
}
