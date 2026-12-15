import { useState } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  CircleCheck,
  CircleDollarSign,
  Clock3,
  Eye,
  FileText,
  Mail,
  Phone,
  ShoppingBag,
  UserRound
} from "lucide-react";
import { Link, useLocation } from "react-router-dom";
import { formatCurrency } from "../../utils/currency";

const TABS = [
  { key: "overview", label: "Overview", icon: UserRound },
  { key: "orders", label: "Take Order", icon: ShoppingBag, source: "Take Order Customers" },
  { key: "bills", label: "Billing", icon: FileText, source: "Billing Customers" }
];

const SOURCE_LABELS = {
  users: "Registered Users",
  orders: "Take Order Customers",
  bills: "Billing Customers"
};

export default function UserDetails() {
  const { state } = useLocation();
  const customer = state?.customer;
  const [activeTab, setActiveTab] = useState("overview");

  if (!customer) {
    return (
      <section className="mx-auto max-w-3xl space-y-4 p-2">
        <Link to="/admin/users/management" className="inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-primary)] hover:underline">
          <ArrowLeft size={17} aria-hidden="true" /> Back to Users Management
        </Link>
        <div role="alert" className="rounded-2xl border border-[var(--brand-gold)] bg-[var(--brand-gold)] p-5 text-sm text-[var(--brand-gold)]">
          Customer details are not available. Return to Users Management and select the customer again.
        </div>
      </section>
    );
  }

  const customerBills = (customer.sources?.bills?.bills || [])
    .filter((bill) => billBelongsToCustomer(bill, customer));
  const orderSummary = customer.sources?.orders;
  const billingSummary = customerBills.reduce((summary, bill) => {
    summary.totalAmount += Number(bill.totalAmount) || 0;
    summary.paidAmount += Number(bill.paidAmount) || 0;
    summary.balanceDue += Number(bill.balanceDue) || 0;
    if (Number(bill.balanceDue) <= 0) summary.paidCount += 1;
    return summary;
  }, { totalAmount: 0, paidAmount: 0, balanceDue: 0, paidCount: 0 });
  const summaryTitle = activeTab === "orders"
    ? "Take Order Summary"
    : activeTab === "bills"
      ? "Billing Summary"
      : "Customer Summary";
  const summaryCards = activeTab === "orders"
    ? [
      {
        label: "Total Order Amount",
        value: formatCurrency(orderSummary?.totalAmount || 0),
        detail: "Total value of take orders",
        icon: CircleDollarSign,
        color: "emerald"
      },
      {
        label: "Total Paid",
        value: formatCurrency(orderSummary?.paidAmount || 0),
        detail: "Paid toward take orders",
        icon: CircleCheck,
        color: "sky"
      },
      {
        label: "Balance Due",
        value: formatCurrency(orderSummary?.balanceDue || 0),
        detail: "Outstanding order balance",
        icon: Clock3,
        color: "amber"
      },
      {
        label: "Completed Orders",
        value: (orderSummary?.completedCount || 0).toLocaleString("en-IN"),
        detail: "Completed take orders",
        icon: CircleCheck,
        color: "rose"
      }
    ]
    : activeTab === "bills"
      ? [
        {
          label: "Total Billed",
          value: formatCurrency(billingSummary?.totalAmount || 0),
          detail: "Total linked invoice value",
          icon: CircleDollarSign,
          color: "emerald"
        },
        {
          label: "Total Paid",
          value: formatCurrency(billingSummary?.paidAmount || 0),
          detail: "Paid on linked invoices",
          icon: CircleCheck,
          color: "sky"
        },
        {
          label: "Balance Due",
          value: formatCurrency(billingSummary?.balanceDue || 0),
          detail: "Outstanding invoice balance",
          icon: Clock3,
          color: "amber"
        },
        {
          label: "Paid Bills",
          value: (billingSummary?.paidCount || 0).toLocaleString("en-IN"),
          detail: "Fully paid linked invoices",
          icon: CircleCheck,
          color: "rose"
        }
      ]
      : [
        {
          label: "Take Orders",
          value: (orderSummary?.count || 0).toLocaleString("en-IN"),
          detail: "Orders linked to this customer",
          icon: ShoppingBag,
          color: "sky"
        },
        {
          label: "Order Value",
          value: formatCurrency(orderSummary?.totalAmount || 0),
          detail: "Total value of take orders",
          icon: CircleDollarSign,
          color: "emerald"
        },
        {
          label: "Invoices",
          value: customerBills.length.toLocaleString("en-IN"),
          detail: "Bills linked to this customer",
          icon: FileText,
          color: "amber"
        },
        {
          label: "Billing Total",
          value: formatCurrency(billingSummary.totalAmount),
          detail: "Total linked invoice value",
          icon: CircleDollarSign,
          color: "rose"
        }
      ];

  return (
    <section className="mx-auto max-w-7xl space-y-5 p-2">
      <header className="flex flex-wrap items-center gap-4 rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-6 text-[var(--brand-surface)] shadow-lg sm:px-7">
        <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-surface)]/10 text-[var(--brand-primary)]">
          <UserRound size={28} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)]">Customer details</p>
          <h1 className="mt-1 truncate text-2xl font-black sm:text-3xl">{customer.name || "Customer"}</h1>
          <p className="mt-1 text-sm text-[var(--brand-surface)]/75">A combined view of this customer across the management system.</p>
        </div>
        <Link
          to="/admin/users/management"
          className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] transition hover:bg-[var(--brand-surface)]/20 sm:ml-auto"
        >
          <ArrowLeft size={17} aria-hidden="true" /> Back
        </Link>
      </header>

      <section aria-label={`${summaryTitle} for ${customer.name || "customer"}`}>
        <div className="mb-3">
          <h2 className="text-lg font-extrabold text-[var(--brand-text)]">{summaryTitle}</h2>
          <p className="text-xs text-[var(--brand-muted)]">Summary of orders and billing linked to this customer.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {summaryCards.map((card) => <SummaryCard key={card.label} {...card} />)}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-[240px_minmax(0,1fr)]">
        <nav
          aria-label="Customer details sections"
          role="tablist"
          aria-orientation="vertical"
          className="flex gap-2 overflow-x-auto rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-2 shadow-sm lg:flex-col lg:overflow-visible"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const selected = activeTab === tab.key;
            const count = !tab.source
              ? null
              : tab.key === "bills"
                ? customerBills.length
                : customer.sources?.[tab.key]?.count || 0;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                id={`customer-tab-${tab.key}`}
                aria-selected={selected}
                aria-controls="customer-details-panel"
                onClick={() => setActiveTab(tab.key)}
                className={`flex shrink-0 items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-semibold transition lg:w-full ${
                  selected
                    ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm"
                    : "text-[var(--brand-text)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]"
                }`}
              >
                <Icon size={18} className="shrink-0" aria-hidden="true" />
                <span className="flex-1">{tab.label}</span>
                {count !== null && (
                  <span className={`rounded-full px-2 py-0.5 text-xs ${selected ? "bg-[var(--brand-surface)]/15 text-[var(--brand-surface)]" : "bg-[var(--brand-surface)] text-[var(--brand-muted)]"}`}>
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <section
          id="customer-details-panel"
          role="tabpanel"
          aria-labelledby={`customer-tab-${activeTab}`}
          className="min-w-0 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-6"
        >
          {activeTab === "overview" ? (
            <Overview customer={customer} />
          ) : activeTab === "orders" ? (
            <CustomerTakeOrderHistory orders={customer.sources?.orders?.orders || []} />
          ) : activeTab === "bills" ? (
            <CustomerBillingHistory bills={customerBills} />
          ) : (
            <SourceDetails source={activeTab} details={customer.sources?.[activeTab]} />
          )}
        </section>
      </div>
    </section>
  );
}

function SummaryCard({ label, value, detail, icon: Icon, color }) {
  const colorStyles = {
    emerald: {
      gradient: "linear-gradient(135deg, #047857 0%, #065F46 55%, #023B2B 100%)",
      glowColor: "#34D399",
      accentColor: "#6EE7B7",
      borderColor: "rgba(110, 231, 183, 0.28)"
    },
    amber: {
      gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
      glowColor: "#FBBF24",
      accentColor: "#FDE68A",
      borderColor: "rgba(253, 230, 138, 0.30)"
    },
    rose: {
      gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
      glowColor: "#F472B6",
      accentColor: "#F9A8D4",
      borderColor: "rgba(249, 168, 212, 0.28)"
    },
    sky: {
      gradient: "linear-gradient(135deg, #0369A1 0%, #075985 55%, #082F49 100%)",
      glowColor: "#38BDF8",
      accentColor: "#7DD3FC",
      borderColor: "rgba(125, 211, 252, 0.28)"
    }
  };
  const theme = colorStyles[color] || colorStyles.emerald;
  return (
    <article
      style={{ background: theme.gradient, borderColor: theme.borderColor }}
      className="group relative flex min-h-[188px] min-w-0 flex-col justify-between overflow-hidden rounded-[22px] border p-4 text-white shadow-[0_14px_30px_rgba(var(--brand-text-rgb),0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb),0.26)] sm:p-5"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent" />
      <span
        aria-hidden="true"
        style={{ background: `radial-gradient(circle, ${theme.glowColor} 0%, transparent 70%)` }}
        className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 opacity-35 blur-2xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-3 -right-2 text-[74px] leading-none text-white/[0.08] transition-transform duration-500 group-hover:scale-110"
      >
        <Icon size={74} aria-hidden="true" />
      </div>

      <div className="relative z-10 flex min-w-0 w-full items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/[0.15] text-white shadow-inner shadow-white/15 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
            <Icon size={21} aria-hidden="true" />
          </span>
          <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.13em] text-white/90">{label}</p>
        </div>
        <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.12] text-white/90 backdrop-blur-sm">
          <ArrowUpRight size={16} />
        </span>
      </div>

      <div className="relative z-10 mt-5 min-w-0 w-full">
        <p className="truncate text-[32px] font-black leading-none tracking-tight text-white tabular-nums drop-shadow-sm" title={value}>{value}</p>
        <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
          <span style={{ backgroundColor: theme.accentColor }} className="h-1.5 w-1.5 shrink-0 rounded-full" />
          <span className="truncate text-white">{detail}</span>
        </div>
      </div>

      <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
        <span>Customer summary</span>
        <span style={{ color: theme.accentColor }} className="font-bold">Details</span>
      </div>
    </article>
  );
}

function CustomerTakeOrderHistory({ orders }) {
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Take order history</p>
          <h2 className="mt-1 text-xl font-black text-[var(--brand-text)]">Customer Take Orders</h2>
        </div>
        <p className="text-sm font-semibold text-[var(--brand-muted)]">
          {orders.length} order{orders.length === 1 ? "" : "s"}
        </p>
      </header>

      {orders.length === 0 ? (
        <p className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 text-center text-sm text-[var(--brand-muted)]">
          No take orders found for this customer.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--brand-border)]">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)] text-xs font-bold uppercase tracking-wide text-[var(--brand-surface)]">
              <tr>
                <th className="px-4 py-3">Order</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance Due</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-surface)]">
              {orders.map((order, index) => (
                <tr key={order.id ?? `${order.record}-${index}`} className="hover:bg-[var(--brand-primary)]/30">
                  <td className="px-4 py-3 font-bold text-[var(--brand-text)]">{order.record || `Order #${order.id ?? "—"}`}</td>
                  <td className="px-4 py-3 text-[var(--brand-text)]">{formatDate(order.date)}</td>
                  <td className="px-4 py-3 text-right font-medium text-[var(--brand-text)]">{formatCurrency(order.totalAmount || 0)}</td>
                  <td className="px-4 py-3 text-right font-medium text-[var(--brand-primary)]">{formatCurrency(order.paidAmount || 0)}</td>
                  <td className="px-4 py-3 text-right font-medium text-[var(--brand-danger)]">{formatCurrency(order.balanceDue || 0)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-[var(--brand-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-text)]">
                      {order.status || "Order Placed"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={order.to || "/admin/tackAllOrders"}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold text-[var(--brand-primary)] transition-colors hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]"
                    >
                      <Eye size={15} aria-hidden="true" /> View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function CustomerBillingHistory({ bills }) {
  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Billing history</p>
          <h2 className="mt-1 text-xl font-black text-[var(--brand-text)]">Customer Bills</h2>
        </div>
        <p className="text-sm font-semibold text-[var(--brand-muted)]">
          {bills.length} invoice{bills.length === 1 ? "" : "s"}
        </p>
      </header>

      {bills.length === 0 ? (
        <p className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 text-center text-sm text-[var(--brand-muted)]">
          No bills found for this customer.
        </p>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[var(--brand-border)]">
          <table className="w-full min-w-[900px] text-left text-sm">
            <thead className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)] text-xs font-bold uppercase tracking-wide text-[var(--brand-surface)]">
              <tr>
                <th className="px-4 py-3">Invoice</th>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Payment Type</th>
                <th className="px-4 py-3 text-right">Total</th>
                <th className="px-4 py-3 text-right">Paid</th>
                <th className="px-4 py-3 text-right">Balance Due</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--brand-surface)]">
              {bills.map((bill, index) => (
                <tr key={bill.id ?? `${bill.record}-${index}`} className="hover:bg-[var(--brand-primary)]/30">
                  <td className="px-4 py-3 font-bold text-[var(--brand-text)]">{bill.record || `Bill #${bill.id ?? "—"}`}</td>
                  <td className="px-4 py-3 text-[var(--brand-text)]">{formatDate(bill.date)}</td>
                  <td className="px-4 py-3 text-[var(--brand-text)]">{bill.paymentType || "Full Payment"}</td>
                  <td className="px-4 py-3 text-right font-medium text-[var(--brand-text)]">{formatCurrency(bill.totalAmount || 0)}</td>
                  <td className="px-4 py-3 text-right font-medium text-[var(--brand-primary)]">{formatCurrency(bill.paidAmount || 0)}</td>
                  <td className="px-4 py-3 text-right font-medium text-[var(--brand-danger)]">{formatCurrency(bill.balanceDue || 0)}</td>
                  <td className="px-4 py-3">
                    <span className="inline-flex rounded-full bg-[var(--brand-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-text)]">
                      {bill.status || "Payment status unavailable"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={bill.to || "/admin/billings"}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-bold text-[var(--brand-primary)] transition-colors hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]"
                    >
                      <Eye size={15} aria-hidden="true" /> View
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function Overview({ customer }) {
  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Customer overview</p>
        <h2 className="mt-1 text-xl font-black text-[var(--brand-text)]">Contact information</h2>
        <p className="mt-1 text-sm text-[var(--brand-muted)]">Latest activity: {formatDate(customer.date)}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <article className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Phone</p>
          <p className="mt-2 flex items-center gap-2 break-all text-sm font-semibold text-[var(--brand-text)]">
            <Phone size={16} className="shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
            {customer.phone || "Phone number not available"}
          </p>
        </article>
        <article className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4">
          <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Email</p>
          <p className="mt-2 flex items-center gap-2 break-all text-sm font-semibold text-[var(--brand-text)]">
            <Mail size={16} className="shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
            {customer.email || "Email not available"}
          </p>
        </article>
      </div>

      {customer.sources?.users?.userAudit?.length > 0 && (
        <div>
          <h3 className="font-bold text-[var(--brand-text)]">Account audit</h3>
          <div className="mt-3 space-y-3">
            {customer.sources.users.userAudit.map((account) => (
              <article key={account.record} className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4">
                <p className="text-sm font-semibold text-[var(--brand-text)]">{account.record}</p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Created by user ID</p>
                    <p className="mt-1 break-all text-sm text-[var(--brand-text)]">{account.createdBy || "—"}</p>
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Updated by user ID</p>
                    <p className="mt-1 break-all text-sm text-[var(--brand-text)]">{account.updatedBy || "—"}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      <div>
        <h3 className="font-bold text-[var(--brand-text)]">Connected records</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {Object.entries(customer.sources || {}).map(([source, details]) => (
            <span key={source} className="rounded-full bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-bold text-[var(--brand-primary)]">
              {SOURCE_LABELS[source] || source} · {details.count}
            </span>
          ))}
          {Object.keys(customer.sources || {}).length === 0 && (
            <p className="text-sm text-[var(--brand-muted)]">No linked records are available.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function SourceDetails({ source, details }) {
  const sourceLabel = SOURCE_LABELS[source] || source;
  if (!details) {
    return (
      <div className="py-4">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">{sourceLabel}</p>
        <h2 className="mt-1 text-xl font-black text-[var(--brand-text)]">No linked records</h2>
        <p className="mt-2 text-sm text-[var(--brand-muted)]">This customer has no records in this section.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[var(--brand-primary)]">{sourceLabel}</p>
          <h2 className="mt-1 text-xl font-black text-[var(--brand-text)]">
            {details.count} record{details.count === 1 ? "" : "s"}
          </h2>
        </div>
        <Link
          to={details.to}
          className="inline-flex items-center gap-1 rounded-lg px-3 py-2 text-xs font-bold text-[var(--brand-primary)] transition-colors hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]"
        >
          Open records <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
      {details.status?.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Status</h3>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {details.status.map((status) => (
              <span key={status} className="rounded-full bg-[var(--brand-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-text)]">
                {status}
              </span>
            ))}
          </div>
        </div>
      )}
      {details.records?.length > 0 && (
        <div>
          <h3 className="text-xs font-bold uppercase tracking-wide text-[var(--brand-muted)]">Record references</h3>
          <ul className="mt-2 divide-y divide-[var(--brand-surface)] rounded-xl border border-[var(--brand-border)]">
            {details.records.map((record, index) => (
              <li key={`${record}-${index}`} className="px-4 py-3 text-sm font-medium text-[var(--brand-text)]">{record}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN");
}

function billBelongsToCustomer(bill, customer) {
  const customerPhone = normalizePhone(customer.phone);
  const billPhone = normalizePhone(bill.customerPhone);
  const customerEmail = String(customer.email || "").trim().toLowerCase();
  const billEmail = String(bill.customerEmail || "").trim().toLowerCase();

  return Boolean(
    (customerPhone && billPhone && customerPhone === billPhone)
    || (customerEmail && billEmail && customerEmail === billEmail)
  );
}

function normalizePhone(value) {
  const digits = String(value || "").replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) return digits.slice(1);
  return digits;
}
