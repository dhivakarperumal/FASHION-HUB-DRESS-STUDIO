import { BarChart3, TrendingUp, ShieldCheck, Sparkles, ArrowRight, DollarSign, PieChart, FileText } from "lucide-react";

export default function RevenueComingSoon({ onSwitchToLive }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center p-4">
      <div className="relative w-full max-w-3xl overflow-hidden rounded-3xl border border-[var(--brand-primary)]/10 bg-[var(--brand-surface)] p-8 sm:p-12 shadow-xl text-center">
        {/* Decorative Background Elements */}
        <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-[var(--brand-primary)]/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-[var(--brand-gold)]/40 blur-3xl" />

        {/* Badge */}
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)] px-4 py-1.5 text-xs font-bold tracking-wider uppercase text-[var(--brand-primary-dark)]">
          <Sparkles className="h-4 w-4 text-[var(--brand-primary-dark)]" />
          Super Admin Financial Intelligence
        </div>

        {/* Title */}
        <h1 className="mt-6 text-3xl sm:text-4xl font-extrabold tracking-tight text-[var(--brand-text)]">
          Revenue Reports – <span className="text-[var(--brand-primary-dark)]">Coming Soon</span>
        </h1>

        {/* Description */}
        <p className="mx-auto mt-4 max-w-xl text-base text-[var(--brand-text)] leading-relaxed">
          We are engineering a robust financial intelligence suite for the Gold Shop SaaS ecosystem.
          Track daily, monthly, and annual subscription revenue, analyze shop-wise performance, and export audit-ready financial statements in real time.
        </p>

        {/* Feature Highlights Grid */}
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-3 gap-4 text-left">
          <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/70 p-4 transition hover:bg-[var(--brand-surface)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary-dark)]/10 text-[var(--brand-primary-dark)]">
              <TrendingUp className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-[var(--brand-text)]">Real-Time Analytics</h3>
            <p className="mt-1 text-xs text-[var(--brand-muted)]">Interactive daily, weekly, monthly, and yearly revenue growth charts.</p>
          </div>

          <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/70 p-4 transition hover:bg-[var(--brand-surface)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-gold)]/10 text-[var(--brand-gold)]">
              <PieChart className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-[var(--brand-text)]">Plan & Shop Insights</h3>
            <p className="mt-1 text-xs text-[var(--brand-muted)]">Granular subscription plan breakdown, active counts, and shop-wise dues.</p>
          </div>

          <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/70 p-4 transition hover:bg-[var(--brand-surface)]">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <FileText className="h-5 w-5" />
            </div>
            <h3 className="mt-3 text-sm font-bold text-[var(--brand-text)]">Audit-Ready Exports</h3>
            <p className="mt-1 text-xs text-[var(--brand-muted)]">One-click export to Excel, CSV, PDF, and high-resolution print invoices.</p>
          </div>
        </div>

        {/* Action Button */}
        {onSwitchToLive && (
          <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              type="button"
              onClick={onSwitchToLive}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 py-3.5 text-sm font-bold text-[var(--brand-surface)] shadow-lg shadow-emerald-950/20 transition hover:from-[var(--brand-primary-dark)] hover:to-[var(--brand-primary-dark)] active:scale-[0.98]"
            >
              <span>Launch Live Revenue Reports Dashboard</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
