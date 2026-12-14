import CustomSelect from "../../Components/CustomSelect.jsx";
import { useEffect, useState } from "react";
import {
  ArrowLeft,
  Building2,
  Clock3,
  CreditCard,
  Download,
  FileText,
  History,
  LoaderCircle,
  MapPin,
  ShieldCheck,
  Store,
  Wallet,
  X
} from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";

const TABS = [
  { id: "overview", label: "Shop overview", icon: Store },
  { id: "subscription", label: "Subscriptions", icon: CreditCard },
  { id: "payments", label: "Payments", icon: Wallet },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "activity", label: "Activity history", icon: History }
];

const STATUS_STYLES = {
  active: "bg-[var(--brand-primary)] text-[var(--brand-primary)] ring-[var(--brand-primary)]",
  approved: "bg-[var(--brand-primary)] text-[var(--brand-primary)] ring-[var(--brand-primary)]",
  paid: "bg-[var(--brand-primary)] text-[var(--brand-primary)] ring-[var(--brand-primary)]",
  pending: "bg-[var(--brand-gold)] text-[var(--brand-gold)] ring-[var(--brand-gold)]",
  inactive: "bg-[var(--brand-surface)] text-[var(--brand-text)] ring-[var(--brand-border)]",
  unpaid: "bg-[var(--brand-danger)] text-[var(--brand-danger)] ring-[var(--brand-danger)]",
  rejected: "bg-[var(--brand-danger)] text-[var(--brand-danger)] ring-[var(--brand-danger)]",
  suspended: "bg-[var(--brand-danger)] text-[var(--brand-danger)] ring-[var(--brand-danger)]",
  expired: "bg-[var(--brand-gold)] text-[var(--brand-gold)] ring-[var(--brand-gold)]"
};

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(
    typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value
  );
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

const formatAmount = formatCurrency;

function StatusBadge({ value }) {
  const status = String(value || "pending").toLowerCase();
  return (
    <span className={`inline-flex rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ring-1 ring-inset ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
      {status}
    </span>
  );
}

function InfoCard({ label, value, wide = false }) {
  return (
    <div className={`group rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 transition hover:border-[var(--brand-gold)] hover:shadow-sm ${wide ? "sm:col-span-2" : ""}`}>
      <dt className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--brand-muted)]">{label}</dt>
      <dd className="mt-2 break-words whitespace-pre-wrap text-sm font-semibold leading-6 text-[var(--brand-text)]">{value || "—"}</dd>
    </div>
  );
}

function SectionHeading({ icon: Icon, title, description }) {
  return (
    <div className="flex items-start gap-3 border-b border-[var(--brand-surface)] pb-5">
      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-gold)] text-[var(--brand-gold)] ring-1 ring-[var(--brand-gold)]">
        <Icon size={20} />
      </span>
      <div>
        <h2 className="text-lg font-bold tracking-tight text-[var(--brand-text)] sm:text-xl">{title}</h2>
        <p className="mt-1 text-sm leading-6 text-[var(--brand-muted)]">{description}</p>
      </div>
    </div>
  );
}

function EmptyState({ children }) {
  return (
    <div className="flex min-h-40 flex-col items-center justify-center rounded-2xl border border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)]/70 px-5 py-8 text-center">
      <span className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--brand-surface)] text-[var(--brand-muted)] shadow-sm"><FileText size={18} /></span>
      <p className="max-w-sm text-sm leading-6 text-[var(--brand-muted)]">{children}</p>
    </div>
  );
}

export default function GoldShopDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [details, setDetails] = useState({ shopId: null, shop: null, loading: true, error: "" });
  const [activeTab, setActiveTab] = useState("overview");
  const [retryCount, setRetryCount] = useState(0);
  const [paymentToConfirm, setPaymentToConfirm] = useState(null);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ transactionId: "", paymentMethod: "upi" });

  useEffect(() => {
    const controller = new AbortController();
    api.get(`/super-admin/gold-shops/${id}`, { signal: controller.signal })
      .then(({ data }) => {
        if (!data?.shop) throw new TypeError("Gold shop details response is invalid");
        setDetails({ shopId: id, shop: data.shop, loading: false, error: "" });
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        console.error("Failed to load gold shop details:", error);
        setDetails({
          shopId: id,
          shop: null,
          loading: false,
          error: error.response?.data?.message || "Could not load this gold shop."
        });
      });
    return () => controller.abort();
  }, [id, retryCount]);

  const loading = details.shopId !== id || details.loading;
  const loadError = details.shopId === id ? details.error : "";
  const shop = details.shopId === id ? details.shop : null;

  const downloadDocument = async (document) => {
    try {
      const { data } = await api.get(
        `/super-admin/gold-shops/${id}/documents/${document.id}`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(data);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = document.original_name;
      link.click();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not download this document.");
    }
  };

  const openPaymentConfirmation = (payment) => {
    setPaymentForm({ transactionId: "", paymentMethod: "upi" });
    setPaymentToConfirm(payment);
  };

  const confirmPayment = async (event) => {
    event.preventDefault();
    if (!paymentToConfirm || paymentSubmitting) return;
    setPaymentSubmitting(true);
    try {
      const { data } = await api.post(
        `/super-admin/gold-shops/${id}/payments/${paymentToConfirm.id}/confirm`,
        paymentForm
      );
      if (!data?.shop) throw new TypeError("Payment confirmation response is invalid");
      setDetails((current) => ({ ...current, shop: data.shop }));
      setPaymentToConfirm(null);
      toast.success(data.message || "Subscription payment confirmed.");
    } catch (error) {
      console.error("Failed to confirm subscription payment:", error);
      toast.error(error.response?.data?.message || "Could not confirm this subscription payment.");
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const approvalStatus = shop?.approval_status || (shop?.approved_at ? "approved" : "pending");
  const currentPayment = shop?.payments?.find(
    (payment) => Number(payment.subscription_id) === Number(shop.current_subscription_id)
  );

  return (
    <main className="mx-auto w-full max-w-[1480px] space-y-5 pb-8">
      {loading ? (
        <div role="status" className="flex min-h-80 items-center justify-center rounded-3xl border border-[var(--brand-border)] bg-[var(--brand-surface)] text-sm font-medium text-[var(--brand-muted)] shadow-sm">
          <LoaderCircle className="mr-2 h-5 w-5 animate-spin text-[var(--brand-gold)]" /> Loading shop details…
        </div>
      ) : loadError ? (
        <div role="alert" className="rounded-3xl border border-[var(--brand-danger)] bg-[var(--brand-danger)] p-8 text-center shadow-sm">
          <p className="font-semibold text-[var(--brand-danger)]">{loadError}</p>
          <button
            type="button"
            onClick={() => {
              setDetails({ shopId: null, shop: null, loading: true, error: "" });
              setRetryCount((count) => count + 1);
            }}
            className="mt-3 rounded-lg bg-[var(--brand-danger)] px-4 py-2 text-sm font-bold text-[var(--brand-surface)]"
          >
            Retry
          </button>
        </div>
      ) : shop ? (
        <>
          <header className="relative isolate overflow-hidden rounded-[28px] bg-[var(--brand-primary-dark)] px-5 py-6 text-[var(--brand-surface)] shadow-[0_18px_50px_-28px_rgba(var(--brand-primary-rgb), 0.75)] sm:px-8 sm:py-8">
            <div aria-hidden="true" className="absolute -right-16 -top-32 -z-10 h-80 w-80 rounded-full border-[34px] border-[var(--brand-surface)]/[0.035]" />
            <div aria-hidden="true" className="absolute -bottom-28 right-40 -z-10 h-56 w-56 rounded-full bg-[var(--brand-gold)]/[0.08] blur-3xl" />
            <div className="relative flex flex-col justify-between gap-7 lg:flex-row lg:items-start">
              <div className="flex min-w-0 items-start gap-4">
                <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-gold)] text-[var(--brand-primary-dark)] shadow-lg shadow-black/15">
                  <Building2 size={25} />
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.2em] text-[var(--brand-gold)]">{shop.shop_code || "GOLD SHOP"}</p>
                    <span className="rounded-full border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/[0.07] px-2.5 py-1 text-[10px] font-semibold text-[var(--brand-surface)]/70">SHOP PROFILE</span>
                  </div>
                  <h1 className="mt-2 break-words text-2xl font-extrabold tracking-tight sm:text-3xl">{shop.shop_name}</h1>
                  <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-[var(--brand-surface)]/70">
                    <span className="inline-flex items-center gap-1.5"><Store size={14} className="text-[var(--brand-gold)]" />{shop.owner_name || "Owner not provided"}</span>
                    {(shop.city || shop.district || shop.state) && <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-[var(--brand-gold)]" />{[shop.city, shop.district, shop.state].filter(Boolean).join(", ")}</span>}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 lg:justify-end">
                <div className="min-w-36 rounded-2xl border border-[var(--brand-surface)]/10 bg-[var(--brand-surface)]/[0.07] px-4 py-3 backdrop-blur-sm">
                  <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--brand-surface)]/50"><ShieldCheck size={13} /> Approval</p>
                  <div className="mt-2"><StatusBadge value={approvalStatus} /></div>
                </div>
                <div className="min-w-36 rounded-2xl border border-[var(--brand-surface)]/10 bg-[var(--brand-surface)]/[0.07] px-4 py-3 backdrop-blur-sm">
                  <p className="text-[10px] font-bold uppercase tracking-[0.13em] text-[var(--brand-surface)]/50">Operational status</p>
                  <div className="mt-2"><StatusBadge value={shop.status} /></div>
                </div>
                <button
                  type="button"
                  onClick={() => navigate("/superadmin/goldshop")}
                  className="group inline-flex items-center gap-2 self-start rounded-xl border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/[0.07] px-4 py-3 text-sm font-bold text-[var(--brand-surface)]/90 transition hover:bg-[var(--brand-surface)]/[0.12]"
                >
                  <ArrowLeft size={16} className="transition group-hover:-translate-x-0.5" /> Back to shops
                </button>
              </div>
            </div>
          </header>

          <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
            <nav aria-label="Gold shop details" className="rounded-3xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-3 shadow-[0_12px_35px_-28px_rgba(var(--brand-text-rgb), 0.4)] lg:sticky lg:top-4">
              <div className="px-3 pb-3 pt-2">
                <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold)]">Management</p>
                <p className="mt-1 text-sm font-bold text-[var(--brand-text)]">Shop information</p>
              </div>
              <div role="tablist" aria-label="Gold shop detail sections" className="flex gap-1.5 overflow-x-auto border-t border-[var(--brand-surface)] pt-2 lg:flex-col">
                {TABS.map(({ id: tabId, label, icon: Icon }) => (
                  <button
                    key={tabId}
                    type="button"
                    role="tab"
                    id={`gold-shop-detail-tab-${tabId}`}
                    aria-selected={activeTab === tabId}
                    aria-controls={`gold-shop-detail-panel-${tabId}`}
                    onClick={() => setActiveTab(tabId)}
                    className={`group inline-flex min-w-max items-center gap-3 rounded-2xl px-3 py-3 text-left text-sm font-semibold transition lg:w-full ${activeTab === tabId ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-md shadow-emerald-950/10" : "text-[var(--brand-text)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)]"}`}
                  >
                    <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ${activeTab === tabId ? "bg-[var(--brand-surface)]/10 text-[var(--brand-gold)]" : "bg-[var(--brand-surface)] text-[var(--brand-muted)] transition group-hover:bg-[var(--brand-gold)] group-hover:text-[var(--brand-gold)]"}`}><Icon size={16} /></span>
                    <span>{label}</span>
                    {activeTab === tabId && <span className="ml-auto hidden h-1.5 w-1.5 rounded-full bg-[var(--brand-gold)] lg:block" />}
                  </button>
                ))}
              </div>
            </nav>

            <section
              role="tabpanel"
              id={`gold-shop-detail-panel-${activeTab}`}
              aria-labelledby={`gold-shop-detail-tab-${activeTab}`}
              className="min-w-0 rounded-3xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-5 shadow-[0_12px_35px_-28px_rgba(var(--brand-text-rgb), 0.4)] sm:p-7"
            >
              {activeTab === "overview" && (
                <div className="space-y-6">
                  <SectionHeading icon={Store} title="Shop overview" description="Owner, contact, location, and audit information." />
                  <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                    <InfoCard label="Shop code" value={shop.shop_code} />
                    <InfoCard label="Shop UUID" value={shop.shop_uuid} />
                    <InfoCard label="Owner name" value={shop.owner_name} />
                    <InfoCard label="Mobile" value={shop.mobile} />
                    <InfoCard label="Email" value={shop.email} />
                    <InfoCard label="Owner login username" value={shop.owner_username} />
                    <InfoCard label="GST number" value={shop.gst_number} />
                    <InfoCard label="City / District / State" value={[shop.city, shop.district, shop.state].filter(Boolean).join(", ")} />
                    <InfoCard label="Pincode" value={shop.pincode} />
                    <InfoCard label="Address" value={shop.address} wide />
                    <InfoCard label="Maximum branches" value={shop.max_branches} />
                    <InfoCard label="Maximum staff" value={shop.max_staff} />
                    <InfoCard label="Approval status" value={<StatusBadge value={approvalStatus} />} />
                    <InfoCard label="Operational status" value={<StatusBadge value={shop.status} />} />
                    <InfoCard label="Created by" value={shop.created_by_name} />
                    <InfoCard label="Updated by" value={shop.updated_by_name} />
                    <InfoCard label="Created at" value={formatDate(shop.created_at)} />
                    <InfoCard label="Updated at" value={formatDate(shop.updated_at)} />
                    <InfoCard label="Admin notes" value={shop.notes} wide />
                  </dl>
                </div>
              )}

              {activeTab === "subscription" && (
                <div className="space-y-6">
                  <SectionHeading icon={CreditCard} title="Subscription history" description="Current plan details and previous renewals." />
                  {shop.subscriptions?.length ? (
                    <div className="overflow-x-auto rounded-2xl border border-[var(--brand-border)]">
                      <table className="w-full min-w-[700px] text-left text-sm">
                        <thead className="bg-[var(--brand-surface)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--brand-muted)]">
                          <tr><th className="p-3">Plan</th><th className="p-3">Duration</th><th className="p-3">Amount</th><th className="p-3">Period</th><th className="p-3">Payment</th><th className="p-3">Status</th></tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--brand-surface)] bg-[var(--brand-surface)]">
                          {shop.subscriptions.map((item) => (
                            <tr key={item.id} className="transition hover:bg-[var(--brand-gold)]/30">
                              <td className="p-4 font-bold text-[var(--brand-text)]">{item.plan_name}</td>
                              <td className="p-4 capitalize text-[var(--brand-text)]">{item.duration === "days" ? `${item.duration_days || "Custom"} days` : item.duration?.replaceAll("_", " ") || "—"}</td>
                              <td className="p-4 font-semibold text-[var(--brand-text)]">{formatAmount(item.amount)}</td>
                              <td className="p-4 text-[var(--brand-text)]">{formatDate(item.start_date)} – {Number(item.is_lifetime) === 1 || item.duration === "lifetime" ? "Lifetime / No Expiry" : formatDate(item.end_date)}</td>
                              <td className="p-4"><StatusBadge value={item.payment_status} /></td>
                              <td className="p-4"><StatusBadge value={item.subscription_status} /></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <EmptyState>No subscription history is recorded for this shop.</EmptyState>}
                </div>
              )}

              {activeTab === "payments" && (
                <div className="space-y-6">
                  <SectionHeading icon={Wallet} title="Payment history" description="Confirm a payment only after verifying that it was received." />
                  {shop.payments?.length ? (
                    <div className="overflow-x-auto rounded-2xl border border-[var(--brand-border)]">
                      <table className="w-full min-w-[720px] text-left text-sm">
                        <thead className="bg-[var(--brand-surface)] text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--brand-muted)]">
                          <tr><th className="p-3">Transaction</th><th className="p-3">Amount</th><th className="p-3">Method</th><th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3">Action</th></tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--brand-surface)] bg-[var(--brand-surface)]">
                          {shop.payments.map((payment) => (
                            <tr key={payment.id} className="transition hover:bg-[var(--brand-gold)]/30">
                              <td className="p-4 font-medium text-[var(--brand-text)]">{payment.transaction_id || "Awaiting confirmation"}</td>
                              <td className="p-4 font-bold text-[var(--brand-text)]">{formatAmount(payment.amount)}</td>
                              <td className="p-4 capitalize text-[var(--brand-text)]">{payment.payment_method?.replaceAll("_", " ") || "—"}</td>
                              <td className="p-4"><StatusBadge value={payment.payment_status} /></td>
                              <td className="p-4 text-[var(--brand-text)]">{formatDate(payment.payment_date || payment.created_at)}</td>
                              <td className="p-3">
                                {Number(payment.subscription_id) === Number(shop.current_subscription_id) && payment.payment_status !== "paid"
                                  ? <button type="button" onClick={() => openPaymentConfirmation(payment)} className="whitespace-nowrap rounded-xl bg-[var(--brand-primary-dark)] px-3.5 py-2 text-xs font-bold text-[var(--brand-surface)] shadow-sm transition hover:bg-[var(--brand-primary-dark)]">Confirm received</button>
                                  : "—"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : <EmptyState>No payments are recorded for this shop.</EmptyState>}
                  {currentPayment && (
                    <p className="text-xs text-[var(--brand-muted)]">Current subscription payment: {formatAmount(currentPayment.amount)} · <StatusBadge value={currentPayment.payment_status} /></p>
                  )}
                </div>
              )}

              {activeTab === "documents" && (
                <div className="space-y-6">
                  <SectionHeading icon={FileText} title="Shop documents" description="Private files uploaded for this shop." />
                  {shop.documents?.length ? (
                    <ul className="space-y-3">
                      {shop.documents.map((document) => (
                        <li key={document.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 transition hover:border-[var(--brand-gold)] hover:shadow-sm sm:p-5">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-gold)]"><FileText size={19} /></span>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[var(--brand-text)]">{document.original_name}</p>
                              <p className="mt-1 text-xs capitalize text-[var(--brand-muted)]">{document.document_type?.replaceAll("_", " ")} · {formatDate(document.created_at)}</p>
                            </div>
                          </div>
                          <button type="button" onClick={() => downloadDocument(document)} className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] px-4 py-2.5 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-gold)] hover:bg-[var(--brand-gold)]">
                            <Download size={14} /> Download
                          </button>
                        </li>
                      ))}
                    </ul>
                  ) : <EmptyState>No documents have been uploaded for this shop.</EmptyState>}
                </div>
              )}

              {activeTab === "activity" && (
                <div className="space-y-6">
                  <SectionHeading icon={History} title="Activity history" description="Recent changes and actions for this shop." />
                  {shop.activity?.length ? (
                    <ol className="relative space-y-3 before:absolute before:bottom-5 before:left-[19px] before:top-5 before:w-px before:bg-[var(--brand-border)]">
                      {shop.activity.map((event) => (
                        <li key={event.id} className="relative flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 pl-14 transition hover:border-[var(--brand-gold)] hover:shadow-sm">
                          <span className="absolute left-2.5 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full border-4 border-[var(--brand-surface)] bg-[var(--brand-gold)] text-[var(--brand-gold)]"><Clock3 size={15} /></span>
                          <div>
                            <span className="font-semibold capitalize text-[var(--brand-text)]">{event.action.replaceAll(".", " ")}</span>
                            <p className="mt-1 text-xs text-[var(--brand-muted)]">{event.actor_name || "System"}</p>
                          </div>
                          <time className="text-xs font-medium text-[var(--brand-muted)]">{formatDate(event.created_at)}</time>
                        </li>
                      ))}
                    </ol>
                  ) : <EmptyState>No activity has been recorded for this shop.</EmptyState>}
                </div>
              )}
            </section>
          </div>
        </>
      ) : null}

      {paymentToConfirm && shop && (
        <div className="fixed inset-0 z-[130] flex h-screen items-center justify-center overflow-hidden bg-[var(--brand-text)]/60 backdrop-blur-sm [height:100dvh]">
          <section role="dialog" aria-modal="true" aria-labelledby="confirm-shop-payment-title" className="flex h-[90vh] min-h-0 w-full max-w-xl flex-col overflow-hidden rounded-none bg-[var(--brand-surface)] shadow-2xl sm:rounded-3xl [height:90dvh]">
            <header className="flex shrink-0 items-center justify-between gap-4 bg-[var(--brand-primary-dark)] px-5 py-4 text-[var(--brand-surface)]">
              <h2 id="confirm-shop-payment-title" className="text-lg font-bold">Confirm subscription payment</h2>
              <button type="button" disabled={paymentSubmitting} onClick={() => setPaymentToConfirm(null)} aria-label="Close dialog" className="rounded-full p-2 text-[var(--brand-surface)]/70 hover:bg-[var(--brand-surface)]/10 disabled:opacity-50">
                <X size={19} />
              </button>
            </header>
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center overflow-y-auto overscroll-contain p-5">
            <form id="confirm-shop-payment-form" onSubmit={confirmPayment} className="my-auto w-full space-y-4">
              <p className="text-sm text-[var(--brand-text)]">Confirm only after verifying the payment was received.</p>
              <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3">
                <p className="text-xs font-semibold text-[var(--brand-muted)]">Amount received</p>
                <p className="mt-1 font-bold text-[var(--brand-text)]">{formatAmount(paymentToConfirm.amount)}</p>
              </div>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">
                Transaction / reference ID
                <input
                  autoFocus
                  required
                  maxLength={120}
                  value={paymentForm.transactionId}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, transactionId: event.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case"
                  placeholder="Bank, UPI, or receipt reference"
                />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">
                Payment method
                <CustomSelect
                  value={paymentForm.paymentMethod}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, paymentMethod: event.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case"
                >
                  <option value="upi">UPI</option>
                  <option value="bank_transfer">Bank transfer</option>
                  <option value="cash">Cash</option>
                  <option value="card">Card</option>
                  <option value="other">Other</option>
                </CustomSelect>
              </label>
            </form>
            </div>
            <footer className="flex shrink-0 justify-end gap-2 border-t border-[var(--brand-border)] bg-[var(--brand-surface)] px-5 py-4">
              <button type="button" disabled={paymentSubmitting} onClick={() => setPaymentToConfirm(null)} className="rounded-xl border border-[var(--brand-border)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] disabled:opacity-50">Cancel</button>
              <button type="submit" form="confirm-shop-payment-form" disabled={paymentSubmitting} className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] disabled:cursor-wait disabled:opacity-60">
                {paymentSubmitting && <LoaderCircle size={16} className="animate-spin" />}
                {paymentSubmitting ? "Confirming…" : "Confirm payment received"}
              </button>
            </footer>
          </section>
        </div>
      )}
    </main>
  );
}