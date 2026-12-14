import { useEffect, useState } from "react";
import {
  X,
  Store,
  CreditCard,
  Calendar,
  CheckCircle2,
  AlertCircle,
  FileText,
  Printer,
  ShieldCheck,
  Mail,
  Phone,
  MapPin
} from "lucide-react";
import api from "../../api";
import { toast } from "react-hot-toast";
import { formatCurrency } from "../../utils/currency";
import { printElement } from "./exportUtils";

export default function ShopRevenueModal({ shopId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!shopId) return;
    let isMounted = true;
    setLoading(true);

    api
      .get(`/super-admin/revenue-reports/shops/${shopId}/details`)
      .then((res) => {
        if (isMounted) setData(res.data.data);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to load shop details");
        onClose();
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [shopId, onClose]);

  if (!shopId) return null;

  const formatDate = (val) => {
    if (!val) return "—";
    return new Date(val).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const shop = data?.shop || {};
  const subs = data?.subscriptions || [];
  const payments = data?.payments || [];
  const fin = data?.financialSummary || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--brand-text)]/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--brand-surface)] shadow-2xl border border-[var(--brand-surface)] flex flex-col">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--brand-surface)] bg-[var(--brand-surface)]/95 backdrop-blur px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--brand-primary)] text-[var(--brand-primary-dark)]">
              <Store className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-[var(--brand-text)]">
                {shop.shop_name || "Gold Shop Revenue Details"}
              </h2>
              <p className="text-xs text-[var(--brand-muted)] font-mono">
                {shop.shop_code} • {shop.city || "Tamil Nadu"}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printElement("printable-shop-report", `${shop.shop_name} - Revenue Statement`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--brand-border)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-text)] hover:bg-[var(--brand-surface)] transition"
            >
              <Printer className="h-4 w-4" />
              <span>Print Statement</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-2 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)] transition"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-6 flex-1" id="printable-shop-report">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-[var(--brand-primary-dark)] border-t-transparent" />
              <p className="text-sm font-semibold text-[var(--brand-muted)]">Loading shop financials...</p>
            </div>
          ) : (
            <>
              {/* Financial Balance Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/70 p-4">
                  <span className="text-[11px] font-semibold text-[var(--brand-muted)] uppercase">Total Invoiced</span>
                  <p className="mt-1 text-lg font-black text-[var(--brand-text)] font-sans">
                    {formatCurrency(fin.totalInvoiced)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--brand-primary)] bg-[var(--brand-primary)]/60 p-4">
                  <span className="text-[11px] font-semibold text-[var(--brand-primary)] uppercase">Total Paid</span>
                  <p className="mt-1 text-lg font-black text-[var(--brand-primary)] font-sans">
                    {formatCurrency(fin.totalPaid)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--brand-gold)] bg-[var(--brand-gold)]/60 p-4">
                  <span className="text-[11px] font-semibold text-[var(--brand-gold)] uppercase">Pending Balance</span>
                  <p className="mt-1 text-lg font-black text-[var(--brand-gold)] font-sans">
                    {formatCurrency(fin.pendingBalance)}
                  </p>
                </div>
                <div className="rounded-2xl border border-[var(--brand-accent)] bg-[var(--brand-accent)]/60 p-4">
                  <span className="text-[11px] font-semibold text-[var(--brand-accent)] uppercase">Refunds</span>
                  <p className="mt-1 text-lg font-black text-[var(--brand-accent)] font-sans">
                    {formatCurrency(fin.totalRefunded)}
                  </p>
                </div>
              </div>

              {/* Shop & Owner Information */}
              <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-5">
                <h3 className="text-xs font-bold text-[var(--brand-muted)] uppercase tracking-wider mb-3">
                  Shop Information
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-[var(--brand-muted)]">Owner Name</span>
                    <p className="font-bold text-[var(--brand-text)] mt-0.5">{shop.owner_name || "—"}</p>
                  </div>
                  <div>
                    <span className="text-[var(--brand-muted)]">Contact Number</span>
                    <p className="font-bold text-[var(--brand-text)] mt-0.5 flex items-center gap-1">
                      <Phone className="h-3 w-3 text-[var(--brand-muted)]" />
                      {shop.mobile || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--brand-muted)]">Email Address</span>
                    <p className="font-bold text-[var(--brand-text)] mt-0.5 flex items-center gap-1 truncate">
                      <Mail className="h-3 w-3 text-[var(--brand-muted)]" />
                      {shop.email || "—"}
                    </p>
                  </div>
                  <div>
                    <span className="text-[var(--brand-muted)]">GST Registration</span>
                    <p className="font-mono font-bold text-[var(--brand-text)] mt-0.5">
                      {shop.gst_number || "Not Registered"}
                    </p>
                  </div>
                  <div className="sm:col-span-2">
                    <span className="text-[var(--brand-muted)]">Address</span>
                    <p className="font-medium text-[var(--brand-text)] mt-0.5 flex items-center gap-1">
                      <MapPin className="h-3 w-3 text-[var(--brand-muted)]" />
                      {shop.address ? `${shop.address}, ${shop.city || ""}, ${shop.state || ""}` : "—"}
                    </p>
                  </div>
                </div>
              </div>

              {/* Subscriptions History */}
              <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-5">
                <h3 className="text-xs font-bold text-[var(--brand-muted)] uppercase tracking-wider mb-3">
                  Subscription Plans ({subs.length})
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-[var(--brand-surface)] text-[var(--brand-text)] font-semibold border-b border-[var(--brand-surface)]">
                        <th className="py-2.5 px-3">Plan Name</th>
                        <th className="py-2.5 px-3">Duration</th>
                        <th className="py-2.5 px-3 text-right">Amount</th>
                        <th className="py-2.5 px-3">Start Date</th>
                        <th className="py-2.5 px-3">End Date</th>
                        <th className="py-2.5 px-3 text-center">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--brand-surface)]">
                      {subs.map((s) => (
                        <tr key={s.id}>
                          <td className="py-2.5 px-3 font-bold text-[var(--brand-text)]">{s.plan_name}</td>
                          <td className="py-2.5 px-3 capitalize text-[var(--brand-text)]">{s.duration}</td>
                          <td className="py-2.5 px-3 text-right font-bold text-[var(--brand-text)] font-sans">
                            {formatCurrency(s.amount)}
                          </td>
                          <td className="py-2.5 px-3 text-[var(--brand-text)]">{formatDate(s.start_date)}</td>
                          <td className="py-2.5 px-3 text-[var(--brand-text)]">{formatDate(s.end_date)}</td>
                          <td className="py-2.5 px-3 text-center">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                s.subscription_status === "active"
                                  ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]"
                                  : s.subscription_status === "pending"
                                  ? "bg-[var(--brand-gold)] text-[var(--brand-gold)]"
                                  : "bg-[var(--brand-surface)] text-[var(--brand-text)]"
                              }`}
                            >
                              {s.subscription_status}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Payment Transactions Ledger */}
              <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-5">
                <h3 className="text-xs font-bold text-[var(--brand-muted)] uppercase tracking-wider mb-3">
                  Payment Transactions Ledger ({payments.length})
                </h3>
                {payments.length === 0 ? (
                  <p className="text-xs text-[var(--brand-muted)] py-4 text-center">No payment transactions recorded.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-[var(--brand-surface)] text-[var(--brand-text)] font-semibold border-b border-[var(--brand-surface)]">
                          <th className="py-2.5 px-3">Transaction ID</th>
                          <th className="py-2.5 px-3">Invoice No</th>
                          <th className="py-2.5 px-3">Method</th>
                          <th className="py-2.5 px-3 text-right">Amount</th>
                          <th className="py-2.5 px-3">Payment Date</th>
                          <th className="py-2.5 px-3 text-center">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--brand-surface)]">
                        {payments.map((p) => (
                          <tr key={p.id}>
                            <td className="py-2.5 px-3 font-mono text-[11px] text-[var(--brand-text)]">
                              {p.transaction_id || "PENDING"}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-[11px] font-semibold text-[var(--brand-primary)]">
                              {p.invoice_number || `INV-${p.id}`}
                            </td>
                            <td className="py-2.5 px-3 text-[var(--brand-text)]">{p.payment_method || "N/A"}</td>
                            <td className="py-2.5 px-3 text-right font-bold text-[var(--brand-text)] font-sans">
                              {formatCurrency(p.amount)}
                            </td>
                            <td className="py-2.5 px-3 text-[var(--brand-text)]">
                              {formatDate(p.payment_date || p.created_at)}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                                  p.payment_status === "paid"
                                    ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]"
                                    : p.payment_status === "pending"
                                    ? "bg-[var(--brand-gold)] text-[var(--brand-gold)]"
                                    : "bg-[var(--brand-danger)] text-[var(--brand-danger)]"
                                }`}
                              >
                                {p.payment_status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
