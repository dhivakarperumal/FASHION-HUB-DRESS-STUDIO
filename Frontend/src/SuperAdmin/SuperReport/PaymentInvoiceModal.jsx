import { useEffect, useState } from "react";
import {
  X,
  FileText,
  Printer,
  CheckCircle2,
  Clock,
  RotateCcw,
  Store,
  CreditCard,
  ShieldCheck
} from "lucide-react";
import api from "../../api";
import { toast } from "react-hot-toast";
import { formatCurrency } from "../../utils/currency";
import { printElement } from "./exportUtils";

export default function PaymentInvoiceModal({ paymentId, onClose }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!paymentId) return;
    let isMounted = true;
    setLoading(true);

    api
      .get(`/super-admin/revenue-reports/payments/${paymentId}/details`)
      .then((res) => {
        if (isMounted) setData(res.data.data);
      })
      .catch((err) => {
        toast.error(err.response?.data?.message || "Failed to load payment invoice");
        onClose();
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [paymentId, onClose]);

  if (!paymentId) return null;

  const formatDate = (val) => {
    if (!val) return "—";
    return new Date(val).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  const p = data || {};
  const shop = p.shop || {};
  const sub = p.subscription || {};

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--brand-text)]/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-3xl bg-[var(--brand-surface)] shadow-2xl border border-[var(--brand-surface)] flex flex-col">
        {/* Modal Controls */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[var(--brand-surface)] bg-[var(--brand-surface)]/95 backdrop-blur px-6 py-4">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs font-bold text-[var(--brand-primary)] bg-[var(--brand-primary)] px-2 py-0.5 rounded border border-[var(--brand-primary)]">
              {p.invoiceNumber || "INVOICE"}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => printElement("printable-invoice-card", `Invoice - ${p.invoiceNumber}`)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--brand-border)] px-3 py-1.5 text-xs font-semibold text-[var(--brand-text)] hover:bg-[var(--brand-surface)] transition"
            >
              <Printer className="h-4 w-4" />
              <span>Print Invoice</span>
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

        {/* Printable Invoice Document */}
        <div className="p-8 space-y-6 flex-1" id="printable-invoice-card">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-[var(--brand-primary-dark)] border-t-transparent" />
              <p className="text-sm font-semibold text-[var(--brand-muted)]">Loading invoice details...</p>
            </div>
          ) : (
            <div className="space-y-6">
              {/* Invoice Header */}
              <div className="flex justify-between items-start border-b border-[var(--brand-border)] pb-6">
                <div>
                  <h1 className="text-2xl font-black text-[var(--brand-primary-dark)] tracking-tight">
                    TAX INVOICE / RECEIPT
                  </h1>
                  <p className="text-xs text-[var(--brand-muted)] mt-1">Fashion Hub SaaS Platform Subscription</p>
                  <p className="text-xs text-[var(--brand-muted)] font-mono mt-0.5">
                    GSTIN: 33AAECQ1234F1Z5 • Support: admin@fashionhub.com
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-mono font-bold text-[var(--brand-text)] text-sm">
                    {p.invoiceNumber}
                  </div>
                  <div className="text-xs text-[var(--brand-muted)] mt-1">
                    Date: <strong className="text-[var(--brand-text)]">{formatDate(p.paymentDate)}</strong>
                  </div>
                  <div className="mt-2">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-bold uppercase ${
                        p.paymentStatus === "paid"
                          ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]"
                          : p.paymentStatus === "pending"
                          ? "bg-[var(--brand-gold)] text-[var(--brand-gold)]"
                          : "bg-[var(--brand-danger)] text-[var(--brand-danger)]"
                      }`}
                    >
                      {p.paymentStatus}
                    </span>
                  </div>
                </div>
              </div>

              {/* Billed To Details */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/70 p-4">
                  <span className="text-[10px] font-bold uppercase text-[var(--brand-muted)] tracking-wider">
                    Billed To (Customer)
                  </span>
                  <p className="font-bold text-[var(--brand-text)] text-sm mt-1">{shop.name}</p>
                  <p className="text-[var(--brand-text)] mt-0.5 font-mono">ID: {shop.code}</p>
                  <p className="text-[var(--brand-text)] mt-0.5">Contact: {shop.owner} ({shop.mobile})</p>
                  <p className="text-[var(--brand-text)] mt-0.5">Email: {shop.email || "N/A"}</p>
                  {shop.gst && <p className="text-[var(--brand-text)] mt-0.5 font-mono">GST: {shop.gst}</p>}
                  {shop.address && <p className="text-[var(--brand-text)] mt-0.5">{shop.address}, {shop.city}</p>}
                </div>

                <div className="rounded-2xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/70 p-4">
                  <span className="text-[10px] font-bold uppercase text-[var(--brand-muted)] tracking-wider">
                    Transaction & Payment Details
                  </span>
                  <p className="text-[var(--brand-text)] mt-1">
                    Transaction ID: <strong className="font-mono text-[var(--brand-text)]">{p.transactionId}</strong>
                  </p>
                  <p className="text-[var(--brand-text)] mt-1">
                    Payment Method: <strong className="text-[var(--brand-text)]">{p.paymentMethod}</strong>
                  </p>
                  <p className="text-[var(--brand-text)] mt-1">
                    Plan: <strong className="text-[var(--brand-text)]">{sub.planName}</strong> ({sub.duration})
                  </p>
                  <p className="text-[var(--brand-text)] mt-1">
                    Validity: {formatDate(sub.startDate)} to {formatDate(sub.endDate)}
                  </p>
                </div>
              </div>

              {/* Line Items Table */}
              <div className="border border-[var(--brand-border)] rounded-xl overflow-hidden text-xs">
                <table className="w-full text-left border-collapse">
                  <thead className="bg-[var(--brand-surface)] text-[var(--brand-text)] font-bold border-b border-[var(--brand-border)] uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Description</th>
                      <th className="py-2.5 px-3">Billing Cycle</th>
                      <th className="py-2.5 px-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--brand-surface)]">
                    <tr>
                      <td className="py-3 px-3">
                        <div className="font-bold text-[var(--brand-text)]">{sub.planName} Subscription</div>
                        <div className="text-[11px] text-[var(--brand-muted)]">
                          Gold Shop SaaS management access ({formatDate(sub.startDate)} - {formatDate(sub.endDate)})
                        </div>
                      </td>
                      <td className="py-3 px-3 capitalize text-[var(--brand-text)] font-medium">
                        {sub.duration}
                      </td>
                      <td className="py-3 px-3 text-right font-bold text-[var(--brand-text)] font-sans">
                        {formatCurrency(p.amount)}
                      </td>
                    </tr>
                  </tbody>
                  <tfoot className="border-t border-[var(--brand-border)] bg-[var(--brand-surface)]/50">
                    <tr>
                      <td colSpan={2} className="py-2.5 px-3 text-right font-semibold text-[var(--brand-text)]">
                        Subtotal:
                      </td>
                      <td className="py-2.5 px-3 text-right font-bold text-[var(--brand-text)] font-sans">
                        {formatCurrency(p.amount)}
                      </td>
                    </tr>
                    {p.refundAmount > 0 && (
                      <tr>
                        <td colSpan={2} className="py-2 px-3 text-right font-semibold text-[var(--brand-accent)]">
                          Refund Processed:
                        </td>
                        <td className="py-2 px-3 text-right font-bold text-[var(--brand-accent)] font-sans">
                          - {formatCurrency(p.refundAmount)}
                        </td>
                      </tr>
                    )}
                    <tr className="border-t border-[var(--brand-border)]">
                      <td colSpan={2} className="py-3 px-3 text-right font-black text-[var(--brand-text)] text-sm">
                        Net Paid Amount:
                      </td>
                      <td className="py-3 px-3 text-right font-black text-[var(--brand-primary)] text-sm font-sans">
                        {formatCurrency(p.netAmount ?? p.amount)}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>

              {/* Footer Note */}
              <div className="text-center text-[11px] text-[var(--brand-muted)] border-t border-[var(--brand-surface)] pt-4">
                This is a computer-generated invoice from Fashion Hub Super Admin platform. No physical signature required.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
