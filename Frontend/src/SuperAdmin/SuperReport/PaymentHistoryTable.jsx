import CustomSelect from "../../Components/CustomSelect.jsx";
import { useState } from "react";
import {
  FileText,
  CheckCircle2,
  AlertCircle,
  XCircle,
  RotateCcw,
  Copy,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Eye,
  Check
} from "lucide-react";
import { toast } from "react-hot-toast";
import { formatCurrency } from "../../utils/currency";

export default function PaymentHistoryTable({
  payments = [],
  pagination = {},
  loading = false,
  status = "all",
  onStatusChange,
  method = "all",
  onMethodChange,
  page = 1,
  onPageChange,
  onSelectPayment
}) {
  const [copiedId, setCopiedId] = useState(null);

  const copyToClipboard = (text, id) => {
    if (!text || text === "PENDING") return;
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    toast.success("Transaction ID copied!");
    setTimeout(() => setCopiedId(null), 2000);
  };

  const getStatusBadge = (paymentStatus) => {
    switch (paymentStatus) {
      case "paid":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-primary)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-primary)] border border-[var(--brand-primary)]">
            <CheckCircle2 className="h-3 w-3" /> Paid
          </span>
        );
      case "pending":
      case "unpaid":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-gold)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-gold)] border border-[var(--brand-gold)]">
            <AlertCircle className="h-3 w-3" /> Pending
          </span>
        );
      case "failed":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-danger)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-danger)] border border-[var(--brand-danger)]">
            <XCircle className="h-3 w-3" /> Failed
          </span>
        );
      case "refunded":
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-accent)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-accent)] border border-[var(--brand-accent)]">
            <RotateCcw className="h-3 w-3" /> Refunded
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-surface)] px-2.5 py-0.5 text-xs font-semibold text-[var(--brand-text)]">
            {paymentStatus}
          </span>
        );
    }
  };

  const formatDate = (val) => {
    if (!val) return "—";
    return new Date(val).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-lg shadow-slate-900/[0.04]" id="payment-history-table-container">
      {/* Header with Search and Filters */}
      <div className="flex flex-col gap-4 border-b border-[var(--brand-surface)] bg-[var(--brand-surface)] p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
            <FileText className="h-5 w-5" />
          </span>
          <div>
            <h3 className="text-base font-black tracking-tight text-[var(--brand-text)]">Payment History & Transactions</h3>
            <p className="mt-0.5 text-xs text-[var(--brand-muted)]">
              Subscription activations, renewals, and invoice payments
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
          <span className="mr-1 text-[11px] font-bold text-[var(--brand-muted)]">{pagination.total || payments.length} transactions</span>
          {/* Status Filter */}
          <div className="flex flex-wrap items-center gap-2">
            <CustomSelect
              value={status}
              onChange={(e) => onStatusChange(e.target.value)}
              aria-label="Filter transactions by payment status"
              className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/70 px-3 py-2.5 text-xs font-semibold text-[var(--brand-text)] transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/10"
            >
              <option value="all">All Statuses</option>
              <option value="paid">Paid</option>
              <option value="pending">Pending</option>
              <option value="failed">Failed</option>
              <option value="refunded">Refunded</option>
            </CustomSelect>

            {/* Payment Method Filter */}
            <CustomSelect
              value={method}
              onChange={(e) => onMethodChange && onMethodChange(e.target.value)}
              aria-label="Filter transactions by payment method"
              className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/70 px-3 py-2.5 text-xs font-semibold text-[var(--brand-text)] transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/10"
            >
              <option value="all">All Methods</option>
              <option value="UPI">UPI</option>
              <option value="Net Banking">Net Banking</option>
              <option value="Card">Credit / Debit Card</option>
              <option value="Cash">Cash / Offline</option>
            </CustomSelect>
          </div>
        </div>
      </div>

      {/* Table Content */}
      <div className="overflow-x-auto bg-[var(--brand-surface)]/50 px-3 pb-2 sm:px-4">
        <table className="w-full border-separate border-spacing-0 text-left text-xs">
          <thead>
            <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[10px] font-extrabold uppercase tracking-[0.08em] text-[var(--brand-surface)]">
              <th className="rounded-tl-xl py-3 px-4">Transaction ID</th>
              <th className="py-3 px-4">Invoice Number</th>
              <th className="py-3 px-4">Shop Name</th>
              <th className="py-3 px-4">Plan Name</th>
              <th className="py-3 px-4">Payment Date</th>
              <th className="py-3 px-4 text-center">Payment Method</th>
              <th className="py-3 px-4 text-right">Amount</th>
              <th className="py-3 px-4 text-center">Payment Status</th>
              <th className="rounded-tr-xl py-3 px-4 text-center">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--brand-surface)]">
            {loading ? (
              [...Array(5)].map((_, i) => (
                <tr key={i} className="animate-pulse">
                  <td colSpan={9} className="py-4 px-4">
                    <div className="h-4 bg-[var(--brand-surface)] rounded w-full" />
                  </td>
                </tr>
              ))
            ) : payments.length === 0 ? (
              <tr>
                <td colSpan={9} className="py-12 text-center text-[var(--brand-muted)]">
                  <FileText className="h-10 w-10 mx-auto mb-2 text-[var(--brand-border)] stroke-[1.5]" />
                  <p className="text-sm font-semibold text-[var(--brand-text)]">No payment records found</p>
                  <p className="text-xs text-[var(--brand-muted)] mt-1">Try resetting the filters or search keywords</p>
                </td>
              </tr>
            ) : (
              payments.map((p) => (
                <tr key={p.id} className="transition-colors hover:bg-[var(--brand-primary)]/45">
                  {/* Transaction ID */}
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-lg border px-2 py-1 font-mono text-[10px] font-bold ${p.transactionId === "PENDING" ? "border-[var(--brand-gold)] bg-[var(--brand-gold)] text-[var(--brand-gold)]" : "border-[var(--brand-surface)] bg-[var(--brand-surface)] text-[var(--brand-text)]"}`}>
                        {p.transactionId}
                      </span>
                      {p.transactionId !== "PENDING" && (
                        <button
                          type="button"
                          onClick={() => copyToClipboard(p.transactionId, p.id)}
                          aria-label={`Copy transaction ID ${p.transactionId}`}
                          className="rounded-md p-1 text-[var(--brand-muted)] transition hover:bg-[var(--brand-surface)] hover:text-[var(--brand-primary)]"
                          title="Copy Transaction ID"
                        >
                          {copiedId === p.id ? (
                            <Check className="h-3 w-3 text-[var(--brand-primary)]" />
                          ) : (
                            <Copy className="h-3 w-3" />
                          )}
                        </button>
                      )}
                    </div>
                  </td>

                  {/* Invoice Number */}
                  <td className="py-4 px-4 font-mono text-[10px] font-extrabold text-[var(--brand-primary)]">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-2 py-1">
                      <FileText className="h-3 w-3 text-[var(--brand-primary)]" />
                      {p.invoiceNumber}
                    </span>
                  </td>

                  {/* Shop Name */}
                  <td className="py-4 px-4">
                    <div className="font-extrabold text-[var(--brand-text)]">{p.shopName}</div>
                    <div className="mt-0.5 text-[10px] font-mono font-medium text-[var(--brand-muted)]">{p.shopCode}</div>
                  </td>

                  {/* Plan Name */}
                  <td className="py-4 px-4 font-semibold text-[var(--brand-text)]">
                    {p.planName}
                  </td>

                  {/* Payment Date */}
                  <td className="py-4 px-4 text-[var(--brand-text)] font-medium">
                    {formatDate(p.paymentDate)}
                  </td>

                  {/* Payment Method */}
                  <td className="py-4 px-4 text-center">
                    <span className="inline-flex items-center gap-1 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-2 py-1 font-bold text-[var(--brand-text)] text-[10px]">
                      <CreditCard className="h-3 w-3 text-[var(--brand-muted)]" />
                      {p.paymentMethod || "N/A"}
                    </span>
                  </td>

                  {/* Amount */}
                  <td className="py-4 px-4 text-right font-black text-[var(--brand-text)] font-sans text-sm">
                    {formatCurrency(p.amount)}
                    {p.refundAmount > 0 && (
                      <div className="text-[10px] text-[var(--brand-accent)] font-semibold">
                        Refunded: {formatCurrency(p.refundAmount)}
                      </div>
                    )}
                  </td>

                  {/* Payment Status */}
                  <td className="py-4 px-4 text-center">
                    {getStatusBadge(p.paymentStatus)}
                  </td>

                  {/* Action */}
                  <td className="py-4 px-4 text-center">
                    <button
                      type="button"
                      onClick={() => onSelectPayment && onSelectPayment(p)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-surface)] px-2.5 py-1.5 text-xs font-bold text-[var(--brand-primary)] shadow-sm transition hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)] active:scale-95"
                      title="View Transaction Invoice"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      <span>Invoice</span>
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination Footer */}
      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col gap-3 border-t border-[var(--brand-surface)] bg-[var(--brand-surface)] p-4 text-xs text-[var(--brand-muted)] sm:flex-row sm:items-center sm:justify-between">
          <span className="font-medium">
            Showing page {pagination.page || 1} of {pagination.totalPages || 1} ({pagination.total || 0} transactions)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2 text-xs font-bold text-[var(--brand-text)] shadow-sm transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="h-3.5 w-3.5" /> Prev
            </button>
            <button
              type="button"
              disabled={page >= pagination.totalPages}
              onClick={() => onPageChange(page + 1)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2 text-xs font-bold text-[var(--brand-text)] shadow-sm transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
