import { Layers, Users, CheckCircle, XCircle, ArrowUpRight, TrendingUp } from "lucide-react";
import { formatCompactCurrency, formatCurrency } from "../../utils/currency";

export default function SubscriptionRevenueSection({
  subscriptionData = {},
  loading = false
}) {
  const items = subscriptionData.items || [];
  const totalAllRevenue = subscriptionData.totalAllRevenue || 0;

  if (loading) {
    return (
      <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-6 shadow-sm">
        <div className="h-6 w-48 bg-[var(--brand-border)] rounded animate-pulse mb-6" />
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-[var(--brand-surface)] animate-pulse" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="subscription-revenue-container">
      {/* Plan Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {items.map((plan) => (
          <div
            key={plan.planId}
            className="group relative isolate overflow-hidden rounded-2xl border border-[var(--brand-primary)] border-t-4 border-t-emerald-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)] p-5 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:shadow-lg"
          >
            <span aria-hidden="true" className="absolute -right-8 -top-10 h-28 w-28 rounded-full bg-[var(--brand-primary)]/25 blur-2xl transition duration-300 group-hover:scale-125" />
            {/* Top Row: Plan Name & Badge */}
            <div className="relative flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sm shadow-emerald-900/15">
                  <Layers className="h-4 w-4" />
                </span>
                <h4 className="text-sm font-extrabold text-[var(--brand-text)]">{plan.planName}</h4>
              </div>
              <span className="rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)]/80 px-2 py-1 text-[9px] font-extrabold uppercase text-[var(--brand-text)]">
                {formatCurrency(plan.monthlyPrice)} / mo
              </span>
            </div>

            {/* Total Revenue Big Metric */}
            <div className="relative mt-4">
              <span className="text-[11px] font-semibold text-[var(--brand-muted)] uppercase tracking-wider">
                Total Revenue Collected
              </span>
              <p className="mt-1 font-sans text-2xl font-black tracking-tight text-[var(--brand-text)]" title={formatCurrency(plan.totalRevenue)}>
                {formatCompactCurrency(plan.totalRevenue)}
              </p>
            </div>

            {/* Progress Bar of Revenue Share */}
            <div className="relative mt-4">
              <div className="flex justify-between text-[11px] font-semibold text-[var(--brand-muted)] mb-1">
                <span>Revenue Share</span>
                <span className="text-[var(--brand-primary-dark)] font-bold">{plan.percentageShare}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--brand-surface)]">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-primary)] transition-all duration-500"
                  style={{ width: `${Math.min(100, Math.max(2, plan.percentageShare))}%` }}
                />
              </div>
            </div>

            {/* Subscriber Breakdown */}
            <div className="relative mt-4 grid grid-cols-3 gap-2 border-t border-[var(--brand-primary)] pt-3 text-center text-xs">
              <div>
                <span className="text-[10px] text-[var(--brand-muted)] font-medium">Subscribers</span>
                <p className="font-bold text-[var(--brand-text)]">{plan.subscribersCount}</p>
              </div>
              <div>
                <span className="text-[10px] text-[var(--brand-primary)] font-medium">Active</span>
                <p className="font-bold text-[var(--brand-primary)]">{plan.activeSubscriptions}</p>
              </div>
              <div>
                <span className="text-[10px] text-[var(--brand-muted)] font-medium">Expired</span>
                <p className="font-bold text-[var(--brand-text)]">{plan.expiredSubscriptions}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Subscription Plans Revenue Table */}
      <div className="overflow-hidden rounded-3xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-lg shadow-slate-900/[0.04]">
        <div className="flex flex-col gap-3 border-b border-[var(--brand-surface)] bg-[var(--brand-surface)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h3 className="flex items-center gap-3 text-base font-black tracking-tight text-[var(--brand-text)]">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                <Layers className="h-5 w-5" />
              </span>
              Subscription Plan Income Performance
            </h3>
            <p className="mt-1 text-xs text-[var(--brand-muted)]">
              Comprehensive revenue and retention metrics aggregated by subscription plan tier
            </p>
          </div>
          <div className="rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)]/70 px-4 py-2 text-left sm:text-right">
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[var(--brand-primary)]">Total Subscription Income</span>
            <p className="font-sans text-lg font-black text-[var(--brand-primary)]" title={formatCurrency(totalAllRevenue)}>
              {formatCompactCurrency(totalAllRevenue)}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto bg-[var(--brand-surface)]/50 px-3 pb-2 sm:px-4">
          <table className="w-full border-separate border-spacing-0 text-left text-xs">
            <thead>
              <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[10px] font-extrabold uppercase tracking-[0.08em] text-[var(--brand-surface)]">
                <th className="rounded-tl-xl py-3 px-4">Plan Name</th>
                <th className="py-3 px-4 text-right">Subscription Amount</th>
                <th className="py-3 px-4 text-center">Number of Subscribers</th>
                <th className="py-3 px-4 text-center">Active Subscriptions</th>
                <th className="py-3 px-4 text-center">Expired Subscriptions</th>
                <th className="py-3 px-4 text-right">Total Revenue</th>
                <th className="rounded-tr-xl py-3 px-4 text-right">Revenue Share</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-surface)]">
              {items.map((plan) => (
                <tr key={plan.planId} className="transition-colors hover:bg-[var(--brand-primary)]/45">
                  <td className="py-3.5 px-4">
                    <div className="text-sm font-extrabold text-[var(--brand-text)]">{plan.planName}</div>
                    <span className="rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-2 py-1 text-[9px] font-extrabold uppercase text-[var(--brand-primary)]">
                      Tier {plan.planId}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right font-bold text-[var(--brand-text)] font-sans">
                    {formatCurrency(plan.monthlyPrice)}
                    <span className="text-[10px] text-[var(--brand-muted)] font-normal"> /mo</span>
                  </td>
                  <td className="py-4 px-4 text-center font-bold text-[var(--brand-text)]">
                    {plan.subscribersCount}
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-primary)] px-2 py-0.5 text-xs font-bold text-[var(--brand-primary)] border border-[var(--brand-primary)]">
                      <CheckCircle className="h-3 w-3" /> {plan.activeSubscriptions}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-center">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--brand-text)]">
                      {plan.expiredSubscriptions}
                    </span>
                  </td>
                  <td className="py-4 px-4 text-right font-black text-[var(--brand-text)] font-sans text-sm">
                    {formatCurrency(plan.totalRevenue)}
                  </td>
                  <td className="py-4 px-4 text-right">
                    <span className="font-bold text-[var(--brand-primary-dark)] bg-[var(--brand-primary)] px-2 py-1 rounded-md border border-[var(--brand-primary)]">
                      {plan.percentageShare}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
