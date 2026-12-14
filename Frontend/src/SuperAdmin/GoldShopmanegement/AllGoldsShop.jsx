import CustomSelect from "../../Components/CustomSelect.jsx";
import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock3,
  CreditCard,
  Eye,
  LoaderCircle,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Store,
  Trash2,
  X
} from "lucide-react";
import { toast } from "react-hot-toast";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../../api";
import AddGoldShop from "./AddGoldShop";
import { formatCurrency } from "../../utils/currency";

const PAGE_SIZE = 10;

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const STATUS_STYLES = {
  approved: "bg-[var(--brand-primary)] text-[var(--brand-primary)] ring-[var(--brand-primary)]",
  active: "bg-[var(--brand-primary)] text-[var(--brand-primary)] ring-[var(--brand-primary)]",
  inactive: "bg-[var(--brand-surface)] text-[var(--brand-text)] ring-[var(--brand-border)]",
  pending: "bg-[var(--brand-gold)] text-[var(--brand-gold)] ring-[var(--brand-gold)]",
  rejected: "bg-[var(--brand-danger)] text-[var(--brand-danger)] ring-[var(--brand-danger)]",
  suspended: "bg-[var(--brand-danger)] text-[var(--brand-danger)] ring-[var(--brand-danger)]",
  expired: "bg-[var(--brand-gold)] text-[var(--brand-gold)] ring-[var(--brand-gold)]",
  paid: "bg-[var(--brand-primary)] text-[var(--brand-primary)] ring-[var(--brand-primary)]",
  unpaid: "bg-[var(--brand-danger)] text-[var(--brand-danger)] ring-[var(--brand-danger)]",
  failed: "bg-[var(--brand-danger)] text-[var(--brand-danger)] ring-[var(--brand-danger)]"
};

const formatDate = (value) => {
  if (!value) return "—";
  const date = new Date(typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
};
const isLifetimeSubscription = (subscription) => Number(subscription?.is_lifetime) === 1
  || String(subscription?.duration || "").toLowerCase() === "lifetime";
const subscriptionExpiryLabel = (subscription) => isLifetimeSubscription(subscription)
  ? "Lifetime / No Expiry"
  : formatDate(subscription?.account_end_date ?? subscription?.end_date);

const calculateTrialEndDate = (startDate, trialDays) => {
  if (!startDate || !Number.isSafeInteger(trialDays) || trialDays < 1) return "";
  const date = new Date(`${startDate}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "";
  date.setUTCDate(date.getUTCDate() + trialDays - 1);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString().slice(0, 10);
};

const getInitials = (value) =>
  String(value || "Shop")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

const hasCurrentSubscription = (shop) => shop.subscription_is_current === true
  || Number(shop.subscription_is_current) === 1;
const approvalStatus = (shop) => shop.approval_status || (shop.approved_at ? "approved" : "pending");
const accountPlanTypeLabel = (shop) => isLifetimeSubscription(shop)
  ? shop.account_plan_type === "live" ? "Lifetime" : shop.account_plan_type || "Lifetime"
  : shop.account_plan_type === "expired" ? "Trial expired" : shop.account_plan_type || "—";

const formatAmount = formatCurrency;

const paymentMethodValue = (value) => {
  const method = String(value || "").trim().toLowerCase();
  return ["cash", "upi"].includes(method) ? method : "";
};

const isVerifiablePayment = (shop, payment) => Boolean(payment)
  && ["pending", "unpaid"].includes(String(payment.payment_status || "").toLowerCase())
  && ["pending", "unpaid"].includes(String(shop.payment_status || "").toLowerCase())
  && Number(payment.subscription_id) === Number(shop.current_subscription_id);

function StatusBadge({ value }) {
  const status = String(value || "pending").toLowerCase();
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold capitalize ring-1 ring-inset ${STATUS_STYLES[status] || STATUS_STYLES.pending}`}>
      <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current opacity-70" />
      {status}
    </span>
  );
}

function StatCard({ label, value, note, icon: Icon, theme }) {
  const themes = {
    emerald: {
      card: "border-[var(--brand-primary)] border-t-4 border-t-emerald-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]",
      icon: "bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-emerald-900/15",
      note: "text-[var(--brand-primary)]",
      dot: "bg-[var(--brand-primary)]",
      glow: "bg-[var(--brand-primary)]/35"
    },
    amber: {
      card: "border-[var(--brand-gold)] border-t-4 border-t-amber-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-gold)]",
      icon: "bg-[var(--brand-gold)] text-[var(--brand-surface)] shadow-amber-900/15",
      note: "text-[var(--brand-gold)]",
      dot: "bg-[var(--brand-gold)]",
      glow: "bg-[var(--brand-gold)]/35"
    },
    sky: {
      card: "border-[var(--brand-primary)] border-t-4 border-t-sky-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]",
      icon: "bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sky-900/15",
      note: "text-[var(--brand-primary)]",
      dot: "bg-[var(--brand-primary)]",
      glow: "bg-[var(--brand-primary)]/35"
    },
    rose: {
      card: "border-[var(--brand-danger)] border-t-4 border-t-rose-500 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-danger)]",
      icon: "bg-[var(--brand-danger)] text-[var(--brand-surface)] shadow-rose-900/15",
      note: "text-[var(--brand-danger)]",
      dot: "bg-[var(--brand-danger)]",
      glow: "bg-[var(--brand-danger)]/35"
    }
  };
  const colors = themes[theme];

  return (
    <article className={`group relative isolate flex min-h-36 items-center justify-between gap-4 overflow-hidden rounded-2xl border p-5 shadow-sm transition duration-200 hover:-translate-y-1 hover:shadow-xl ${colors.card}`}>
      <span aria-hidden="true" className={`absolute -right-8 -top-10 h-28 w-28 rounded-full blur-2xl transition duration-300 group-hover:scale-125 ${colors.glow}`} />
      <div className="relative min-w-0">
        <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--brand-muted)]">{label}</p>
        <p className="mt-2 text-3xl font-black leading-none tracking-tight text-[var(--brand-text)]">{Number(value || 0).toLocaleString("en-IN")}</p>
        <p className={`mt-3 flex items-center gap-1.5 truncate text-[11px] font-bold ${colors.note}`}>
          <span className={`h-2 w-2 shrink-0 rounded-full ${colors.dot}`} />
          {note}
        </p>
      </div>
      <span className={`relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl shadow-lg ${colors.icon}`}>
        <Icon size={22} strokeWidth={2} />
      </span>
    </article>
  );
}

function Modal({ title, onClose, children, footer, wide = false }) {
  return (
    <div className="fixed inset-0 z-[115] flex h-screen items-center justify-center overflow-hidden bg-[var(--brand-text)]/60 backdrop-blur-sm [height:100dvh]">
      <section role="dialog" aria-modal="true" aria-label={title} className={`flex h-[90vh] min-h-0 w-full ${wide ? "max-w-5xl" : "max-w-2xl"} flex-col overflow-hidden rounded-none bg-[var(--brand-surface)] shadow-2xl sm:rounded-3xl [height:90dvh]`}>
        <header className="flex shrink-0 items-center justify-between gap-4 border-b border-[var(--brand-gold)] bg-[var(--brand-primary-dark)] px-5 py-4 text-[var(--brand-surface)]">
          <h2 className="text-lg font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Close dialog" className="rounded-full p-2 text-[var(--brand-surface)]/70 hover:bg-[var(--brand-surface)]/10 hover:text-[var(--brand-surface)]">
            <X size={19} />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6">
          <div className="w-full">{children}</div>
        </div>
        {footer && (
          <footer className="flex shrink-0 justify-end gap-2 border-t border-[var(--brand-surface)] bg-[var(--brand-surface)] px-4 py-4 sm:px-5">
            {footer}
          </footer>
        )}
      </section>
    </div>
  );
}

const shopInformationFields = (shop) => [
  ["Shop code", shop.shop_code],
  ["Owner", shop.owner_name],
  ["Mobile", shop.mobile],
  ["Email", shop.email],
  ["GST number", shop.gst_number],
  ["Address", shop.address],
  ["City / District / State", [shop.city, shop.district, shop.state].filter(Boolean).join(", ")],
  ["Pincode", shop.pincode],
  ["Maximum branches", shop.max_branches],
  ["Maximum staff", shop.max_staff],
  ["Created by", shop.created_by_name],
  ["Updated by", shop.updated_by_name],
  ["Created at", formatDate(shop.created_at)],
  ["Updated at", formatDate(shop.updated_at)]
];

function ShopDetails({ shop, loading, onConfirmPayment }) {
  if (loading) {
    return <div className="flex min-h-48 items-center justify-center text-[var(--brand-muted)]"><LoaderCircle className="mr-2 h-5 w-5 animate-spin" />Loading shop details…</div>;
  }
  if (!shop) return <p className="p-6 text-sm text-[var(--brand-text)]">Shop details could not be loaded.</p>;

  const detailFields = shopInformationFields(shop);

  return (
    <div className="w-full space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--brand-gold)] bg-[var(--brand-gold)] p-4">
        <div>
          <h3 className="text-lg font-bold text-[var(--brand-text)]">{shop.shop_name}</h3>
          <p className="mt-1 text-xs text-[var(--brand-text)]">Shop UUID: {shop.shop_uuid}</p>
        </div>
        <StatusBadge value={approvalStatus(shop)} />
      </div>

      <section>
        <h3 className="mb-3 font-bold text-[var(--brand-text)]">Shop information</h3>
        <dl className="grid gap-3 sm:grid-cols-2">
          {detailFields.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3">
              <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--brand-muted)]">{label}</dt>
              <dd className="mt-1 break-words text-sm font-medium text-[var(--brand-text)]">{value || "—"}</dd>
            </div>
          ))}
          <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 sm:col-span-2">
            <dt className="text-[11px] font-semibold uppercase tracking-wide text-[var(--brand-muted)]">Admin notes</dt>
            <dd className="mt-1 whitespace-pre-wrap text-sm text-[var(--brand-text)]">{shop.notes || "—"}</dd>
          </div>
        </dl>
      </section>

      <section>
        <h3 className="mb-3 font-bold text-[var(--brand-text)]">Current subscription</h3>
        {shop.current_subscription_id ? (
          <div className="grid gap-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 sm:grid-cols-3">
            <div><p className="text-xs text-[var(--brand-muted)]">Plan</p><p className="mt-1 font-semibold">{shop.plan_name}</p></div>
            <div><p className="text-xs text-[var(--brand-muted)]">Account type</p><p className="mt-1 font-semibold capitalize">{accountPlanTypeLabel(shop)}</p></div>
            <div><p className="text-xs text-[var(--brand-muted)]">Duration / amount</p><p className="mt-1 font-semibold capitalize">{shop.duration === "days" ? `${shop.duration_days || "Custom"} days` : shop.duration} · {formatAmount(shop.subscription_amount)}</p></div>
            <div><p className="text-xs text-[var(--brand-muted)]">Period</p><p className="mt-1 font-semibold">{formatDate(shop.account_start_date)} – {subscriptionExpiryLabel(shop)}</p></div>
            <div><p className="text-xs text-[var(--brand-muted)]">Subscription status</p><div className="mt-1"><StatusBadge value={shop.subscription_status} /></div></div>
            <div><p className="text-xs text-[var(--brand-muted)]">Payment status</p><div className="mt-1"><StatusBadge value={shop.payment_status} /></div></div>
          </div>
        ) : <p className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 text-sm text-[var(--brand-muted)]">No subscription history.</p>}
      </section>

      <section>
        <h3 className="mb-3 font-bold text-[var(--brand-text)]">Subscription renewal history</h3>
        <div className="overflow-x-auto rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]">
          <table className="w-full min-w-[650px] text-left text-sm">
            <thead className="bg-[var(--brand-surface)] text-xs uppercase text-[var(--brand-muted)]"><tr><th className="p-3">Plan</th><th className="p-3">Duration</th><th className="p-3">Amount</th><th className="p-3">Period</th><th className="p-3">Payment</th><th className="p-3">Status</th></tr></thead>
            <tbody className="divide-y divide-[var(--brand-surface)]">
              {(shop.subscriptions || []).map((item) => (
                <tr key={item.id}>
                  <td className="p-3 font-semibold">{item.plan_name}</td>
                  <td className="p-3 capitalize">{item.duration === "days" ? `${item.duration_days || "Custom"} days` : item.duration}</td>
                  <td className="p-3">{formatAmount(item.amount)}</td>
                  <td className="p-3">{formatDate(item.start_date)} – {subscriptionExpiryLabel(item)}</td>
                  <td className="p-3"><StatusBadge value={item.payment_status} /></td>
                  <td className="p-3"><StatusBadge value={item.subscription_status} /></td>
                </tr>
              ))}
              {!shop.subscriptions?.length && <tr><td className="p-4 text-[var(--brand-muted)]" colSpan="6">No renewals recorded.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-3 font-bold text-[var(--brand-text)]">Payment history</h3>
        <div className="overflow-x-auto rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]">
          <table className="w-full min-w-[620px] text-left text-sm">
            <thead className="bg-[var(--brand-surface)] text-xs uppercase text-[var(--brand-muted)]"><tr><th className="p-3">Transaction</th><th className="p-3">Amount</th><th className="p-3">Method</th><th className="p-3">Status</th><th className="p-3">Date</th><th className="p-3">Action</th></tr></thead>
            <tbody className="divide-y divide-[var(--brand-surface)]">
              {(shop.payments || []).map((payment) => (
                <tr key={payment.id}>
                  <td className="p-3">{payment.transaction_id || "Awaiting confirmation"}</td>
                  <td className="p-3">{formatAmount(payment.amount)}</td>
                  <td className="p-3">{payment.payment_method || "—"}</td>
                  <td className="p-3"><StatusBadge value={payment.payment_status} /></td>
                  <td className="p-3">{formatDate(payment.payment_date || payment.created_at)}</td>
                  <td className="p-3">
                    {Number(payment.subscription_id) === Number(shop.current_subscription_id) && payment.payment_status !== "paid"
                      ? <button type="button" onClick={() => onConfirmPayment(payment)} className="whitespace-nowrap rounded-lg bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)]">Confirm received</button>
                      : "—"}
                  </td>
                </tr>
              ))}
              {!shop.payments?.length && <tr><td className="p-4 text-[var(--brand-muted)]" colSpan="6">No payments recorded.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section>
        <h3 className="mb-3 font-bold text-[var(--brand-text)]">Activity history</h3>
        <ol className="space-y-2">
          {(shop.activity || []).map((event) => (
            <li key={event.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-sm">
              <span className="font-medium text-[var(--brand-text)]">{event.action.replaceAll(".", " ")}</span>
              <span className="text-xs text-[var(--brand-muted)]">{event.actor_name || "System"} · {formatDate(event.created_at)}</span>
            </li>
          ))}
          {!shop.activity?.length && <li className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-sm text-[var(--brand-muted)]">No activity yet.</li>}
        </ol>
      </section>
    </div>
  );
}

export default function AllGoldsShop() {
  const navigate = useNavigate();
  const location = useLocation();
  const [shops, setShops] = useState([]);
  const [plans, setPlans] = useState([]);
  const [summary, setSummary] = useState({});
  const [pagination, setPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [planFilter, setPlanFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [modal, setModal] = useState(() => location.state?.openAddShop ? "create" : null);
  const [selectedShop, setSelectedShop] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formKey, setFormKey] = useState(0);
  const [viewMode, setViewMode] = useState("table");
  const [pendingApproval, setPendingApproval] = useState(null);
  const [approvalDetailLoadingShopId, setApprovalDetailLoadingShopId] = useState(null);
  const [approvalSubmitting, setApprovalSubmitting] = useState(false);
  const [rejectingShopId, setRejectingShopId] = useState(null);
  const [approvalCredentials, setApprovalCredentials] = useState(null);
  const [paymentVerification, setPaymentVerification] = useState(null);
  const [paymentDetailsLoadingShopId, setPaymentDetailsLoadingShopId] = useState(null);
  const [paymentSubmitting, setPaymentSubmitting] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ transactionId: "", paymentMethod: "", verificationRemarks: "" });
  const [subscriptionForm, setSubscriptionForm] = useState(() => ({ planId: "", duration: "monthly", startDate: today() }));
  const [subscriptionIntent, setSubscriptionIntent] = useState("change");
  const [buyPlanSearch, setBuyPlanSearch] = useState("");
  const [buyPlanPage, setBuyPlanPage] = useState(1);
  const [buyPlanShops, setBuyPlanShops] = useState([]);
  const [buyPlanPagination, setBuyPlanPagination] = useState({ page: 1, total: 0, totalPages: 0 });
  const [buyPlanLoading, setBuyPlanLoading] = useState(false);
  const [buyPlanError, setBuyPlanError] = useState("");
  const [buyPlanRetry, setBuyPlanRetry] = useState(0);

  useEffect(() => {
    if (!location.state?.openAddShop) return;
    navigate(location.pathname, { replace: true, state: null });
  }, [location.pathname, location.state, navigate]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/super-admin/subscription-plans", { signal: controller.signal })
      .then(({ data }) => {
        if (!Array.isArray(data?.plans)) throw new TypeError("Subscription plans response is invalid");
        setPlans(data.plans);
        setSubscriptionForm((current) => {
          const planId = current.planId || String(data.plans[0]?.id || "");
          const plan = data.plans.find((item) => String(item.id) === planId);
          return {
            ...current,
            planId,
            duration: plan?.plan_type === "trial"
              ? "days"
              : plan?.plan_type === "lifetime" ? "lifetime" : current.duration
          };
        });
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Failed to load subscription plans:", error);
          toast.error(error.response?.data?.message || "Could not load subscription plans.");
        }
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    api.get("/super-admin/gold-shops", {
      params: {
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch,
        status: statusFilter,
        ...(planFilter !== "all" ? { planId: planFilter } : {})
      },
      signal: controller.signal
    })
      .then(({ data }) => {
        if (!Array.isArray(data?.shops) || !data?.pagination || !data?.summary) {
          throw new TypeError("Gold shop list response is invalid");
        }
        setShops(data.shops);
        setPagination(data.pagination);
        setSummary(data.summary);
        setLoadError("");
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Failed to load gold shops:", error);
          setLoadError(error.response?.data?.message || "Could not load gold shops.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch, page, planFilter, statusFilter]);

  useEffect(() => {
    if (modal !== "buy-plan-shops") return undefined;
    const controller = new AbortController();
    api.get("/super-admin/gold-shops", {
      params: { page: buyPlanPage, pageSize: 8, search: buyPlanSearch.trim(), status: "all" },
      signal: controller.signal
    })
      .then(({ data }) => {
        if (!Array.isArray(data?.shops) || !data?.pagination) {
          throw new TypeError("Gold shop chooser response is invalid");
        }
        setBuyPlanShops(data.shops);
        setBuyPlanPagination(data.pagination);
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Failed to load shops for plan purchase:", error);
          setBuyPlanError(error.response?.data?.message || "Could not load shops.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setBuyPlanLoading(false);
      });
    return () => controller.abort();
  }, [modal, buyPlanPage, buyPlanSearch, buyPlanRetry]);

  useEffect(() => {
    if (modal !== "details" || !selectedShop?.id) return undefined;
    const controller = new AbortController();
    api.get(`/super-admin/gold-shops/${selectedShop.id}`, { signal: controller.signal })
      .then(({ data }) => setSelectedShop(data.shop))
      .catch((error) => {
        if (!controller.signal.aborted) {
          console.error("Failed to load gold shop details:", error);
          toast.error(error.response?.data?.message || "Could not load shop details.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setDetailLoading(false);
      });
    return () => controller.abort();
  }, [modal, selectedShop?.id]);

  const planOptions = useMemo(() => plans.map((plan) => ({
    ...plan,
    displayName: `${plan.plan_name} · ${formatAmount(plan.monthly_price)}/mo`
  })), [plans]);

  const refreshList = () => {
    setLoading(true);
    setLoadError("");
    if (page !== 1) {
      setPage(1);
      return;
    }
    if (page === 1) {
      api.get("/super-admin/gold-shops", {
        params: {
          page: 1,
          pageSize: PAGE_SIZE,
          search: debouncedSearch,
          status: statusFilter,
          ...(planFilter !== "all" ? { planId: planFilter } : {})
        }
      }).then(({ data }) => {
        if (!Array.isArray(data?.shops) || !data?.pagination || !data?.summary) {
          throw new TypeError("Gold shop list response is invalid");
        }
        setShops(data.shops);
        setPagination(data.pagination);
        setSummary(data.summary);
      }).catch((error) => {
        console.error("Failed to refresh gold shops:", error);
        const message = error.response?.data?.message || "Could not refresh gold shops.";
        setLoadError(message);
        toast.error(message);
      }).finally(() => setLoading(false));
    }
  };

  const saveShop = async (payload, addAnother = false) => {
    setSubmitting(true);
    try {
      const { subscription, credentials, documents, ...shop } = payload;
      const formData = new FormData();
      formData.append("payload", JSON.stringify({
        ...shop,
        ...(credentials ? { credentials } : {}),
        ...(subscription ? { subscription } : {})
      }));
      if (documents?.profilePhoto) formData.append("profilePhoto", documents.profilePhoto);
      const response = modal === "edit"
        ? await api.put(`/super-admin/gold-shops/${selectedShop.id}`, formData)
        : await api.post("/super-admin/gold-shops", formData);
      toast.success(response.data?.message || (modal === "edit" ? "Shop updated." : "Gold shop created."));
      if (addAnother) {
        setFormKey((key) => key + 1);
      } else {
        setModal(null);
      }
      refreshList();
    } catch (error) {
      console.error("Failed to save gold shop.", { status: error.response?.status });
      toast.error(error.response?.data?.message || "Could not save this gold shop.");
    } finally {
      setSubmitting(false);
    }
  };

  const openDetails = (shop) => {
    navigate(`/superadmin/goldshop/${shop.id}`);
  };

  const openPaymentConfirmation = () => {
    if (selectedShop) openShopPaymentConfirmation(selectedShop);
  };

  const openShopPaymentConfirmation = async (shopRow) => {
    setPaymentDetailsLoadingShopId(shopRow.id);
    try {
      const { data } = await api.get(`/super-admin/gold-shops/${shopRow.id}/payment`);
      const shop = data?.shop;
      if (!data || !shop || !Array.isArray(shop.payments)
        || !Object.prototype.hasOwnProperty.call(data, "payment")) {
        throw new TypeError("Gold shop payment details response is invalid");
      }
      const payment = data.payment;
      setPaymentVerification({ shop, payment });
      setPaymentForm({
        transactionId: payment?.transaction_id || "",
        paymentMethod: paymentMethodValue(payment?.payment_method) || "upi",
        verificationRemarks: ""
      });
    } catch (error) {
      console.error("Failed to load gold shop payment details:", error);
      toast.error(error.response?.data?.message || "Could not load this shop's payment details.");
    } finally {
      setPaymentDetailsLoadingShopId(null);
    }
  };

  const confirmSubscriptionPayment = async (event) => {
    event.preventDefault();
    if (!paymentVerification?.shop || !paymentVerification.payment || paymentSubmitting) return;
    const { shop, payment } = paymentVerification;
    if (!isVerifiablePayment(shop, payment)) return;
    if (!window.confirm(`Confirm the ${formatAmount(payment.amount)} payment for ${shop.shop_name}? Only continue after independently verifying the transaction.`)) return;
    setPaymentSubmitting(true);
    try {
      const { data } = await api.put(
        `/super-admin/gold-shops/${shop.id}/payment/verify`,
        paymentForm
      );
      if (!data?.shop) throw new TypeError("Payment confirmation response is invalid");
      setSelectedShop(data.shop);
      setPaymentVerification(null);
      toast.success(data.message || "Subscription payment confirmed.");
      refreshList();
    } catch (error) {
      console.error("Failed to confirm subscription payment:", error);
      toast.error(error.response?.data?.message || "Could not confirm this subscription payment.");
    } finally {
      setPaymentSubmitting(false);
    }
  };

  const openEdit = (shop) => {
    setSelectedShop(shop);
    setModal("edit");
  };

  const openSubscriptionForShop = (shop, intent = "change") => {
    setSelectedShop(shop);
    setSubscriptionIntent(intent);
    setSubscriptionForm((current) => ({ ...current, startDate: today() }));
    setModal("subscription");
  };

  const openBuyPlan = () => {
    setBuyPlanSearch("");
    setBuyPlanPage(1);
    setBuyPlanShops([]);
    setBuyPlanError("");
    setBuyPlanLoading(true);
    setModal("buy-plan-shops");
  };

  const changeStatus = async (shop) => {
    const nextStatus = shop.status === "active" ? "suspended" : "active";
    const action = nextStatus === "active" ? "activate" : "suspend";
    if (!window.confirm(`Are you sure you want to ${action} ${shop.shop_name}?`)) return;
    try {
      const { data } = await api.patch(`/super-admin/gold-shops/${shop.id}/status`, { status: nextStatus });
      toast.success(data.message || `Shop ${action}d.`);
      refreshList();
    } catch (error) {
      console.error(`Failed to ${action} gold shop:`, error);
      toast.error(error.response?.data?.message || `Could not ${action} this shop.`);
    }
  };

  const approveShop = async (shop) => {
    setApprovalDetailLoadingShopId(shop.id);
    try {
      const { data } = await api.get(`/super-admin/gold-shops/${shop.id}`);
      if (!data?.shop) throw new TypeError("Gold shop details response is invalid");
      setPendingApproval(data.shop);
    } catch (error) {
      console.error("Failed to load gold shop details for approval:", error);
      toast.error(error.response?.data?.message || "Could not load all shop details for approval.");
    } finally {
      setApprovalDetailLoadingShopId(null);
    }
  };

  const confirmApproveShop = async () => {
    if (!pendingApproval || approvalSubmitting) return;
    setApprovalSubmitting(true);
    try {
      const { data } = await api.post(`/super-admin/gold-shops/${pendingApproval.id}/approve`);
      setApprovalCredentials({
        identifier: data.credentials?.identifier || data.shop?.owner_email || pendingApproval.email || "",
        username: data.shop?.owner_username || "",
        userId: data.shop?.owner_user_uuid || "",
        name: data.shop?.owner_name || pendingApproval.owner_name || "",
        mobile: data.shop?.mobile || pendingApproval.mobile || "",
        temporaryPassword: data.credentials?.temporaryPassword || ""
      });
      setPendingApproval(null);
      toast.success(data.message || "Gold shop approved.");
      refreshList();
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not approve this gold shop.");
    } finally {
      setApprovalSubmitting(false);
    }
  };

  const rejectShop = async (shop) => {
    if (!window.confirm(`Reject ${shop.shop_name}? Its pending login credentials will be removed.`)) return;
    setRejectingShopId(shop.id);
    try {
      const { data } = await api.post(`/super-admin/gold-shops/${shop.id}/reject`);
      toast.success(data.message || "Gold shop rejected.");
      refreshList();
    } catch (error) {
      console.error("Failed to reject gold shop:", error);
      toast.error(error.response?.data?.message || "Could not reject this gold shop.");
    } finally {
      setRejectingShopId(null);
    }
  };

  const archiveShop = async (shop) => {
    if (!window.confirm(`Archive ${shop.shop_name}? Its record and history will be retained.`)) return;
    try {
      const { data } = await api.delete(`/super-admin/gold-shops/${shop.id}`);
      toast.success(data.message || "Gold shop archived.");
      refreshList();
    } catch (error) {
      console.error("Failed to archive gold shop:", error);
      toast.error(error.response?.data?.message || "Could not archive this shop.");
    }
  };

  const submitSubscription = async (event) => {
    event.preventDefault();
    if (!selectedShop) return;
    if (isTrialPlan && (!hasTrialDays || !trialEndDate || !hasSubscriptionPrice)) {
      toast.error("The selected trial plan is missing a valid duration, amount, or start date.");
      return;
    }
    if (isLifetimePlan && !hasSubscriptionPrice) {
      toast.error("The selected Lifetime Plan must have a positive one-time price.");
      return;
    }
    setSubmitting(true);
    try {
      const { data } = await api.post(`/super-admin/gold-shops/${selectedShop.id}/subscription`, {
        planId: Number(subscriptionForm.planId),
        duration: subscriptionForm.duration,
        startDate: subscriptionForm.startDate
      });
      toast.success(data.message || "Subscription added.");
      setModal(null);
      refreshList();
    } catch (error) {
      console.error("Failed to update shop subscription:", error);
      toast.error(error.response?.data?.message || "Could not update subscription.");
    } finally {
      setSubmitting(false);
    }
  };

  const selectedPlan = plans.find((plan) => String(plan.id) === String(subscriptionForm.planId));
  const isTrialPlan = selectedPlan?.plan_type === "trial";
  const isLifetimePlan = selectedPlan?.plan_type === "lifetime";
  const trialDays = Number(selectedPlan?.trial_days);
  const hasTrialDays = Number.isSafeInteger(trialDays) && trialDays > 0;
  const trialEndDate = isTrialPlan && hasTrialDays
    ? calculateTrialEndDate(subscriptionForm.startDate, trialDays)
    : "";
  const subscriptionPrice = selectedPlan
    ? isTrialPlan
      ? Number(selectedPlan.trial_amount)
      : Number(selectedPlan[subscriptionForm.duration === "days" ? "days_price" : `${subscriptionForm.duration}_price`] || 0)
    : 0;
  const hasSubscriptionPrice = Number.isFinite(subscriptionPrice)
    && (isTrialPlan ? subscriptionPrice >= 0 : subscriptionPrice > 0);
  const hasDayDuration = Number(selectedPlan?.duration_days) > 0 && Number(selectedPlan?.days_price) > 0;
  const hasFilters = Boolean(search.trim()) || statusFilter !== "all" || planFilter !== "all";
  const firstVisibleShop = shops.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const lastVisibleShop = shops.length ? firstVisibleShop + shops.length - 1 : 0;

  return (
    <main className="space-y-5 pb-6">
      <section className="relative isolate overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] p-5 text-[var(--brand-surface)] shadow-[0_18px_38px_rgba(var(--brand-primary-rgb), 0.2)] sm:p-6">
        <div aria-hidden="true" className="absolute -right-12 -top-24 h-64 w-64 rounded-full border border-[var(--brand-surface)]/10 bg-[var(--brand-surface)]/5" />
        <div aria-hidden="true" className="absolute -right-2 -top-14 h-44 w-44 rounded-full border border-[var(--brand-gold)]/20 bg-[var(--brand-gold)]/10 blur-sm" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="mt-1 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/10 text-[var(--brand-gold)] shadow-inner">
              <Store size={23} />
            </span>
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--brand-gold)]">Super Admin · Control Center</p>
              <h2 className="mt-1 text-xl font-black tracking-tight sm:text-2xl">Gold shop portfolio</h2>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-[var(--brand-primary)]/80 sm:text-sm">Manage onboarding, approvals, subscriptions, and payment verification from one place.</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:justify-end">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/10 px-3 py-2 text-[11px] font-bold text-[var(--brand-surface)]/90 backdrop-blur">
              <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--brand-primary)]" />
              Shop operations
            </span>
            <button
              type="button"
              onClick={openBuyPlan}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 px-4 py-2.5 text-sm font-extrabold text-[var(--brand-surface)] shadow-sm backdrop-blur transition hover:-translate-y-0.5 hover:bg-[var(--brand-surface)]/20 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--brand-surface)]/25"
            >
              <CreditCard size={17} /> Buy Plan
            </button>
            <button
              type="button"
              onClick={() => { setSelectedShop(null); setModal("create"); }}
              className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-gold)] to-[var(--brand-gold)] px-4 py-2.5 text-sm font-extrabold text-[var(--brand-primary)] shadow-lg shadow-black/15 transition hover:-translate-y-0.5 hover:from-[var(--brand-gold)] hover:to-[var(--brand-gold)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--brand-gold)]/40"
            >
              <Plus size={17} /> Add Gold Shop
            </button>
          </div>
        </div>
      </section>

      <section aria-label="Gold shop summary" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Shops" value={summary.total_shops} note="All registered gold shops" icon={Store} theme="emerald" />
        <StatCard label="Pending" value={summary.pending_shops} note="Awaiting activation" icon={Clock3} theme="amber" />
        <StatCard label="Active" value={summary.active_shops} note="Active subscriptions" icon={CheckCircle2} theme="sky" />
        <StatCard label="Expired" value={summary.expired_subscriptions} note="Expired subscriptions" icon={ShieldAlert} theme="rose" />
      </section>

      <section aria-label="Shop search and filters" className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-3 shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.06)] sm:p-4">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
          <label className="relative min-w-0 flex-1">
            <span className="sr-only">Search gold shops</span>
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--brand-primary)]" />
            <input
              value={search}
              onChange={(event) => { setLoading(true); setSearch(event.target.value); setPage(1); }}
              className="min-h-11 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/70 pl-10 pr-3.5 text-sm text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/70"
              placeholder="Search by shop, code, owner, or mobile..."
            />
          </label>
          <div className="flex flex-wrap items-center gap-2 xl:ml-auto">
            <span className="inline-flex items-center gap-1.5 pr-1 text-[11px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">
              <SlidersHorizontal size={14} /> Filters
            </span>
            <CustomSelect value={statusFilter} onChange={(event) => { setLoading(true); setStatusFilter(event.target.value); setPage(1); }} aria-label="Filter by operational shop status" className="min-h-10 min-w-[145px] rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 text-xs font-semibold text-[var(--brand-text)] outline-none transition hover:border-[var(--brand-primary)] focus:border-[var(--brand-primary)]">
              <option value="all">All statuses</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="pending">Pending</option>
              <option value="suspended">Suspended</option>
            </CustomSelect>
            <CustomSelect value={planFilter} onChange={(event) => { setLoading(true); setPlanFilter(event.target.value); setPage(1); }} aria-label="Filter by subscription plan" className="min-h-10 min-w-[145px] rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 text-xs font-semibold text-[var(--brand-text)] outline-none transition hover:border-[var(--brand-primary)] focus:border-[var(--brand-primary)]">
              <option value="all">All plans</option>
              {planOptions.map((plan) => <option key={plan.id} value={plan.id}>{plan.displayName}</option>)}
            </CustomSelect>
            {hasFilters && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setPlanFilter("all");
                  setPage(1);
                  setLoading(true);
                }}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-xl px-2.5 text-xs font-bold text-[var(--brand-muted)] transition hover:bg-[var(--brand-danger)] hover:text-[var(--brand-danger)]"
              >
                <RotateCcw size={14} /> Reset
              </button>
            )}
            <div className="ml-auto inline-flex rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1">
              <button type="button" title="Table view" aria-label="Table view" aria-pressed={viewMode === "table"} onClick={() => setViewMode("table")} className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition ${viewMode === "table" ? "bg-[var(--brand-surface)] text-[var(--brand-primary)] shadow-sm" : "text-[var(--brand-muted)] hover:text-[var(--brand-text)]"}`}><List size={16} /></button>
              <button type="button" title="Grid view" aria-label="Grid view" aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")} className={`inline-flex h-9 w-9 items-center justify-center rounded-lg transition ${viewMode === "grid" ? "bg-[var(--brand-surface)] text-[var(--brand-primary)] shadow-sm" : "text-[var(--brand-muted)] hover:text-[var(--brand-text)]"}`}><LayoutGrid size={16} /></button>
            </div>
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-[0_12px_34px_rgba(var(--brand-text-rgb), 0.07)]">
        <header className="flex flex-col gap-2 border-b border-[var(--brand-surface)] px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="text-sm font-extrabold tracking-tight text-[var(--brand-text)]">Shop directory</h2>
            <p className="mt-0.5 text-xs text-[var(--brand-muted)]">Review each shop’s plan, payment, and approval status.</p>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full bg-[var(--brand-primary)] px-3 py-1.5 text-xs font-bold text-[var(--brand-primary)] ring-1 ring-inset ring-[var(--brand-primary)]">
            <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)]" />
            {Number(pagination.total || 0).toLocaleString("en-IN")} shops
          </span>
        </header>
        {loading ? (
          <div className="space-y-3 p-5" aria-label="Loading shops" role="status">
            {[1, 2, 3, 4].map((row) => <div key={row} className="h-14 animate-pulse rounded-xl bg-gradient-to-r from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-surface)]" />)}
          </div>
        ) : loadError ? (
          <div role="alert" className="flex flex-col items-center gap-3 p-10 text-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-danger)] text-[var(--brand-danger)]"><ShieldAlert size={22} /></span>
            <p className="max-w-md text-sm font-semibold text-[var(--brand-danger)]">{loadError}</p>
            <button type="button" onClick={refreshList} className="rounded-xl border border-[var(--brand-danger)] bg-[var(--brand-surface)] px-4 py-2 text-xs font-bold text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)]">Try again</button>
          </div>
        ) : !shops.length ? (
          <div className="flex min-h-64 flex-col items-center justify-center px-5 py-12 text-center">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--brand-primary)] text-[var(--brand-primary)] ring-1 ring-inset ring-[var(--brand-primary)]"><Store size={25} /></span>
            <h3 className="mt-4 text-sm font-extrabold text-[var(--brand-text)]">{hasFilters ? "No shops match these filters" : "No gold shops yet"}</h3>
            <p className="mt-1 max-w-sm text-xs leading-5 text-[var(--brand-muted)]">{hasFilters ? "Try changing the search or filters to find the shop you’re looking for." : "Create the first shop to begin managing onboarding and subscriptions."}</p>
            {hasFilters ? (
              <button type="button" onClick={() => { setSearch(""); setStatusFilter("all"); setPlanFilter("all"); setPage(1); setLoading(true); }} className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]">
                <RotateCcw size={14} /> Clear filters
              </button>
            ) : (
              <button type="button" onClick={() => { setSelectedShop(null); setModal("create"); }} className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-bold text-[var(--brand-surface)] transition hover:bg-[var(--brand-primary)]">
                <Plus size={15} /> Add Gold Shop
              </button>
            )}
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {shops.map((shop) => {
              const isPendingApproval = approvalStatus(shop) === "pending";
              const canActivate = Boolean(shop.approved_at)
                && shop.subscription_status !== "expired"
                && hasCurrentSubscription(shop);
              const action = shop.status === "active" ? "Suspend Shop" : "Activate Shop";
              return (
              <article key={shop.id} className="group relative overflow-hidden rounded-2xl border border-[var(--brand-border)]/80 bg-gradient-to-br from-[var(--brand-surface)] via-[var(--brand-surface)] to-[var(--brand-primary)]/40 p-4 shadow-sm transition duration-200 hover:-translate-y-0.5 hover:border-[var(--brand-primary)] hover:shadow-lg">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary)] text-xs font-black text-[var(--brand-surface)] shadow-md shadow-emerald-900/15">
                      {getInitials(shop.shop_name)}
                    </span>
                    <div className="min-w-0">
                      <p className="inline-flex rounded-md bg-[var(--brand-gold)] px-2 py-1 font-mono text-[10px] font-black tracking-wide text-[var(--brand-gold)]">{shop.shop_code}</p>
                      <h3 className="mt-1 truncate font-bold text-[var(--brand-text)]">{shop.shop_name}</h3>
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusBadge value={approvalStatus(shop)} />
                    <p className="mt-1 text-[11px] capitalize text-[var(--brand-muted)]">Shop {shop.status}</p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-xs">
                  <div className="col-span-2 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3"><dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">Owner</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{shop.owner_name || "—"}</dd></div>
                  <div className="col-span-2 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3"><dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">Mobile</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{shop.mobile || "—"}</dd></div>
                  <div className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3"><dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">City</dt><dd className="mt-1 truncate font-semibold text-[var(--brand-text)]">{shop.city || "—"}</dd></div>
                  <div className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3"><dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">Plan</dt><dd className="mt-1 truncate font-semibold text-[var(--brand-text)]">{shop.plan_name || "No plan"}</dd></div>
                  <div className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3"><dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">Account type</dt><dd className="mt-1 truncate font-semibold capitalize text-[var(--brand-text)]">{accountPlanTypeLabel(shop)}</dd></div>
                  <div className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3"><dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">Payment</dt><dd className="mt-1"><StatusBadge value={shop.payment_status || "unpaid"} /></dd></div>
                  <div className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3"><dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">Start</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{formatDate(shop.account_start_date)}</dd></div>
                  <div className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)]/80 p-3"><dt className="text-[10px] font-bold uppercase tracking-wide text-[var(--brand-muted)]">Expiry</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{subscriptionExpiryLabel(shop)}</dd></div>
                </dl>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--brand-surface)] pt-3">
                  {isPendingApproval && (
                    <>
                      <button
                        type="button"
                        disabled={approvalSubmitting || rejectingShopId !== null || approvalDetailLoadingShopId !== null}
                        onClick={() => approveShop(shop)}
                        title="Approve and create login"
                        className="whitespace-nowrap rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-3 py-2 text-xs font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-50"
                      >
                        {approvalDetailLoadingShopId === shop.id ? "Loading…" : approvalSubmitting && pendingApproval?.id === shop.id ? "Approving…" : "Approve"}
                      </button>
                      <button
                        type="button"
                        disabled={approvalSubmitting || rejectingShopId !== null || approvalDetailLoadingShopId !== null}
                        onClick={() => rejectShop(shop)}
                        title="Reject this shop"
                        className="whitespace-nowrap rounded-lg border border-[var(--brand-danger)] bg-[var(--brand-danger)] px-3 py-2 text-xs font-bold text-[var(--brand-danger)] hover:bg-[var(--brand-danger)] disabled:cursor-wait disabled:opacity-50"
                      >
                        {rejectingShopId === shop.id ? "Rejecting…" : "Reject"}
                      </button>
                    </>
                  )}
                  <div className="flex items-center gap-1">
                  <button type="button" onClick={() => openDetails(shop)} className="rounded-lg p-2 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)]" title="View details and confirm payment" aria-label={`View details for ${shop.shop_name}`}><Eye size={16} /></button>
                  <button type="button" onClick={() => openEdit(shop)} className="rounded-lg p-2 text-[var(--brand-info)] transition hover:bg-[var(--brand-info)]" title="Edit shop" aria-label={`Edit ${shop.shop_name}`}><Pencil size={16} /></button>
                  <button type="button" onClick={() => openSubscriptionForShop(shop)} className="rounded-lg p-2 text-[var(--brand-gold)] transition hover:bg-[var(--brand-gold)]" title="Change subscription" aria-label={`Change subscription for ${shop.shop_name}`}><CreditCard size={16} /></button>
                  <button type="button" title={canActivate || shop.status === "active" ? action : "Approval and a current paid subscription are required"} aria-label={`${action}: ${shop.shop_name}`} disabled={shop.status !== "active" && !canActivate} onClick={() => changeStatus(shop)} className="rounded-lg p-2 text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-35"><CheckCircle2 size={16} /></button>
                  <button type="button" onClick={() => archiveShop(shop)} className="rounded-lg p-2 text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)]" title="Archive shop" aria-label={`Archive ${shop.shop_name}`}><Trash2 size={16} /></button>
                  </div>
                </div>
              </article>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto overscroll-x-contain">
            <table className="w-full min-w-[1220px] table-auto overflow-hidden rounded-t-2xl text-left text-sm">
              <thead className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[10px] font-extrabold uppercase tracking-[0.08em] text-[var(--brand-surface)]">
                <tr>
                  <th className="whitespace-nowrap rounded-tl-2xl px-4 py-4">Shop ID</th><th className="px-4 py-4">Shop name</th><th className="px-4 py-4">Owner</th><th className="px-4 py-4">Plan</th><th className="px-4 py-4">Payment confirmation</th><th className="px-4 py-4">Approval status</th><th className="px-4 py-4">Review</th><th className="rounded-tr-2xl px-4 py-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-surface)]">
                {shops.map((shop) => {
                  const hasPaidCurrentSubscription = String(shop.payment_status).toLowerCase() === "paid"
                    && shop.subscription_status !== "expired"
                    && hasCurrentSubscription(shop);
                  const isPendingApproval = approvalStatus(shop) === "pending";
                  const canActivate = Boolean(shop.approved_at) && hasPaidCurrentSubscription;
                  const action = shop.status === "active" ? "Suspend Shop" : "Activate Shop";
                  const currentPaymentStatus = String(shop.current_payment_status || shop.payment_status || "unpaid").toLowerCase();
                  const canVerifyPayment = Boolean(shop.subscription_id)
                    && ["pending", "unpaid"].includes(currentPaymentStatus);
                  return (
                    <tr key={shop.id} className="transition-colors hover:bg-[var(--brand-primary)]/45">
                      <td className="whitespace-nowrap px-4 py-4"><span className="rounded-md bg-[var(--brand-gold)] px-2 py-1 font-mono text-[11px] font-black text-[var(--brand-gold)]">{shop.shop_code}</span></td>
                      <td className="px-4 py-4">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-primary)] to-[var(--brand-primary)] text-[10px] font-black text-[var(--brand-surface)] shadow-sm shadow-emerald-900/15">{getInitials(shop.shop_name)}</span>
                          <div className="min-w-0">
                            <p className="truncate font-bold text-[var(--brand-text)]">{shop.shop_name}</p>
                            <p className="mt-1 truncate text-xs text-[var(--brand-muted)]">{shop.email || "No email"}</p>
                            <p className={`mt-1 inline-flex items-center gap-1.5 text-[10px] font-bold capitalize ${shop.status === "active" ? "text-[var(--brand-primary)]" : "text-[var(--brand-muted)]"}`}>
                              <span className={`h-1.5 w-1.5 rounded-full ${shop.status === "active" ? "bg-[var(--brand-primary)]" : "bg-[var(--brand-muted)]"}`} />
                              Shop {shop.status || "unknown"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2.5">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[var(--brand-gold)] text-[10px] font-black text-[var(--brand-gold)]">{getInitials(shop.owner_name || shop.shop_name)}</span>
                          <div>
                            <p className="whitespace-nowrap font-semibold text-[var(--brand-text)]">{shop.owner_name || "—"}</p>
                            <p className="mt-1 whitespace-nowrap text-xs text-[var(--brand-muted)]">{shop.mobile || "—"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4"><p className="whitespace-nowrap font-semibold text-[var(--brand-text)]">{shop.plan_name || "No plan"}</p><p className="mt-1 whitespace-nowrap text-xs text-[var(--brand-muted)]">Start: {formatDate(shop.account_start_date)}</p><p className="whitespace-nowrap text-xs text-[var(--brand-muted)]">Expiry: {subscriptionExpiryLabel(shop)}</p></td>
                      <td className="px-4 py-4">
                        {canVerifyPayment ? (
                          <button
                            type="button"
                            disabled={paymentDetailsLoadingShopId !== null}
                            onClick={() => openShopPaymentConfirmation(shop)}
                            className="whitespace-nowrap rounded-lg border border-[var(--brand-gold)] bg-[var(--brand-gold)] px-3 py-2 text-xs font-bold text-[var(--brand-gold)] transition hover:bg-[var(--brand-gold)] disabled:cursor-wait disabled:opacity-50"
                          >
                            {paymentDetailsLoadingShopId === shop.id ? "Loading…" : "Verify Payment"}
                          </button>
                        ) : currentPaymentStatus === "paid" ? (
                          <StatusBadge value="paid" />
                        ) : currentPaymentStatus === "failed" ? (
                          <span className="inline-flex whitespace-nowrap rounded-full bg-[var(--brand-danger)] px-2.5 py-1 text-[11px] font-bold text-[var(--brand-danger)] ring-1 ring-inset ring-[var(--brand-danger)]">Payment Failed</span>
                        ) : (
                          <StatusBadge value={currentPaymentStatus} />
                        )}
                      </td>
                      <td className="px-4 py-4"><StatusBadge value={approvalStatus(shop)} /></td>
                      <td className="px-4 py-4">
                        {isPendingApproval ? (
                          <div className="flex items-center gap-2">
                            <button type="button" disabled={approvalSubmitting || rejectingShopId !== null || approvalDetailLoadingShopId !== null} aria-label={`Approve ${shop.shop_name}`} onClick={() => approveShop(shop)} className="whitespace-nowrap rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-primary)] px-3 py-2 text-xs font-bold text-[var(--brand-primary)] hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-50">
                              {approvalDetailLoadingShopId === shop.id ? "Loading…" : approvalSubmitting && pendingApproval?.id === shop.id ? "Approving…" : "Approve"}
                            </button>
                            <button type="button" title={`Reject ${shop.shop_name}`} disabled={approvalSubmitting || rejectingShopId !== null || approvalDetailLoadingShopId !== null} aria-label={`Reject ${shop.shop_name}`} onClick={() => rejectShop(shop)} className="rounded-lg border border-[var(--brand-danger)] bg-[var(--brand-danger)] p-2 text-[var(--brand-danger)] hover:bg-[var(--brand-danger)] disabled:cursor-wait disabled:opacity-50">
                              <X size={16} aria-hidden="true" />
                            </button>
                          </div>
                        ) : "—"}
                      </td>
                      <td className="px-4 py-4">
                        <div className="inline-flex items-center gap-0.5 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-1">
                          <button type="button" title="View details and confirm payment" aria-label={`View details and confirm payment for ${shop.shop_name}`} onClick={() => openDetails(shop)} className="rounded-lg p-2 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)]"><Eye size={16} /></button>
                          <button type="button" title="Edit shop" aria-label={`Edit ${shop.shop_name}`} onClick={() => openEdit(shop)} className="rounded-lg p-2 text-[var(--brand-info)] transition hover:bg-[var(--brand-info)]"><Pencil size={16} /></button>
                          <button type="button" title="Change subscription" aria-label={`Change subscription for ${shop.shop_name}`} onClick={() => openSubscriptionForShop(shop)} className="rounded-lg p-2 text-[var(--brand-gold)] transition hover:bg-[var(--brand-gold)]"><CreditCard size={16} /></button>
                          <button type="button" title={canActivate || shop.status === "active" ? action : "Approval and a current paid subscription are required"} aria-label={`${action}: ${shop.shop_name}`} disabled={shop.status !== "active" && !canActivate} onClick={() => changeStatus(shop)} className="rounded-lg p-2 text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-35"><CheckCircle2 size={16} /></button>
                          <button type="button" title="Archive shop" aria-label={`Archive ${shop.shop_name}`} onClick={() => archiveShop(shop)} className="rounded-lg p-2 text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)]"><Trash2 size={16} /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        <footer className="flex flex-col gap-3 border-t border-[var(--brand-surface)] bg-[var(--brand-surface)]/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-xs text-[var(--brand-muted)]">
            Showing <span className="font-bold text-[var(--brand-text)]">{firstVisibleShop}–{lastVisibleShop}</span> of <span className="font-bold text-[var(--brand-text)]">{Number(pagination.total || 0).toLocaleString("en-IN")}</span> shops
          </p>
          <div className="flex items-center gap-2">
            <span className="mr-1 text-xs font-semibold text-[var(--brand-muted)]">Page {page} of {Math.max(Number(pagination.totalPages || 1), 1)}</span>
            <button type="button" aria-label="Previous page" disabled={page <= 1 || loading} onClick={() => { setLoading(true); setPage((current) => Math.max(current - 1, 1)); }} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={17} /></button>
            <button type="button" aria-label="Next page" disabled={page >= (pagination.totalPages || 1) || loading} onClick={() => { setLoading(true); setPage((current) => current + 1); }} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight size={17} /></button>
          </div>
        </footer>
      </section>

      {modal === "create" && (
        <AddGoldShop key={formKey} mode="create" plans={plans} submitting={submitting} onCancel={() => setModal(null)} onSubmit={saveShop} />
      )}
      {modal === "edit" && (
        <AddGoldShop mode="edit" initialShop={selectedShop} plans={plans} submitting={submitting} onCancel={() => setModal(null)} onSubmit={saveShop} />
      )}
      {modal === "details" && (
        <Modal title="Gold shop details" onClose={() => setModal(null)} wide>
          <ShopDetails shop={selectedShop} loading={detailLoading} onConfirmPayment={openPaymentConfirmation} />
        </Modal>
      )}
      {paymentVerification && (
        <Modal
          title="Verify subscription payment"
          wide
          footer={(
            <>
              <button type="button" disabled={paymentSubmitting} onClick={() => setPaymentVerification(null)} className="rounded-xl border border-[var(--brand-border)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] disabled:opacity-50">Cancel</button>
              <button type="submit" form="subscription-payment-form" disabled={paymentSubmitting || !isVerifiablePayment(paymentVerification.shop, paymentVerification.payment)} className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] disabled:cursor-wait disabled:opacity-60">
                {paymentSubmitting && <LoaderCircle size={16} className="animate-spin" />}
                {paymentSubmitting ? "Verifying…" : "Confirm Payment"}
              </button>
            </>
          )}
          onClose={() => {
            if (!paymentSubmitting) setPaymentVerification(null);
          }}
        >
          <form id="subscription-payment-form" onSubmit={confirmSubscriptionPayment} className="space-y-4 p-5">
            <p className="text-sm text-[var(--brand-text)]">Confirm only after you have verified that the payment was received. This marks the current subscription as paid and records your reference.</p>
            <section className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4">
              <h3 className="mb-3 text-sm font-bold text-[var(--brand-text)]">Shop details</h3>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Shop name</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{paymentVerification.shop.shop_name || "—"}</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Shop code</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{paymentVerification.shop.shop_code || "—"}</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Owner</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{paymentVerification.shop.owner_name || "—"}</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Contact</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{paymentVerification.shop.mobile || paymentVerification.shop.email || "—"}</dd></div>
              </dl>
            </section>
            <section className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4">
              <h3 className="mb-3 text-sm font-bold text-[var(--brand-text)]">Subscription details</h3>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Plan</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{paymentVerification.shop.plan_name || "—"}</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Duration</dt><dd className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{paymentVerification.shop.duration === "days" ? `${paymentVerification.shop.duration_days || "Custom"} days` : paymentVerification.shop.duration || "—"}</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Start date</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{formatDate(paymentVerification.shop.account_start_date || paymentVerification.shop.start_date)}</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">End date</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{subscriptionExpiryLabel(paymentVerification.shop)}</dd></div>
              </dl>
            </section>
            <section className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4">
              <h3 className="mb-3 text-sm font-bold text-[var(--brand-text)]">Payment details</h3>
              <dl className="grid gap-3 text-sm sm:grid-cols-2">
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Amount</dt><dd className="mt-1 font-bold text-[var(--brand-text)]">{formatAmount(paymentVerification.payment.amount)}</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Status</dt><dd className="mt-1"><StatusBadge value={paymentVerification.payment.payment_status} /></dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Current method</dt><dd className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{paymentVerification.payment.payment_method?.replaceAll("_", " ") || "Not recorded"}</dd></div>
                <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Payment date</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{formatDate(paymentVerification.payment.payment_date || paymentVerification.payment.created_at)}</dd></div>
                <div className="sm:col-span-2"><dt className="text-xs font-semibold text-[var(--brand-muted)]">Existing reference</dt><dd className="mt-1 break-all font-semibold text-[var(--brand-text)]">{paymentVerification.payment.transaction_id || "Not recorded"}</dd></div>
              </dl>
            </section>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">
                Transaction / reference ID <span className="font-normal normal-case text-[var(--brand-muted)]">(optional)</span>
                <input
                  autoFocus
                  maxLength={120}
                  value={paymentForm.transactionId}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, transactionId: event.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case"
                  placeholder="Optional: enter bank, UPI, or receipt reference"
                />
              </label>
              <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">
                Payment method
                <CustomSelect
                  required
                  value={paymentForm.paymentMethod}
                  onChange={(event) => setPaymentForm((current) => ({ ...current, paymentMethod: event.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case"
                >
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                </CustomSelect>
              </label>
            </div>
          </form>
        </Modal>
      )}
      {pendingApproval && (
        <Modal
          title="Verify shop approval"
          wide
          footer={(
            <>
              <button type="button" disabled={approvalSubmitting} onClick={() => setPendingApproval(null)} className="rounded-xl border border-[var(--brand-border)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] disabled:opacity-50">Cancel</button>
              <button type="button" disabled={approvalSubmitting} onClick={confirmApproveShop} className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] disabled:cursor-wait disabled:opacity-60">
                {approvalSubmitting && <LoaderCircle size={16} className="animate-spin" />}
                {approvalSubmitting ? "Approving…" : "Verify & Approve"}
              </button>
            </>
          )}
          onClose={() => {
            if (!approvalSubmitting) setPendingApproval(null);
          }}
        >
          <div className="space-y-4">
            <p className="text-sm text-[var(--brand-text)]">Confirm the shop and owner details before approving. This creates the Shop Admin account; subscription activation continues through the existing payment workflow.</p>
            <section>
              <h3 className="mb-3 font-bold text-[var(--brand-text)]">Shop information</h3>
              <dl className="grid gap-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                <div className="rounded-lg bg-[var(--brand-surface)] p-3"><dt className="text-xs font-semibold text-[var(--brand-muted)]">Shop name</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{pendingApproval.shop_name || "—"}</dd></div>
                <div className="rounded-lg bg-[var(--brand-surface)] p-3"><dt className="text-xs font-semibold text-[var(--brand-muted)]">Shop UUID</dt><dd className="mt-1 break-all font-semibold text-[var(--brand-text)]">{pendingApproval.shop_uuid || "—"}</dd></div>
                <div className="rounded-lg bg-[var(--brand-surface)] p-3"><dt className="text-xs font-semibold text-[var(--brand-muted)]">Shop status</dt><dd className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{pendingApproval.status || "—"}</dd></div>
                {shopInformationFields(pendingApproval).map(([label, value]) => (
                  <div key={label} className="rounded-lg bg-[var(--brand-surface)] p-3">
                    <dt className="text-xs font-semibold text-[var(--brand-muted)]">{label}</dt>
                    <dd className="mt-1 break-words whitespace-pre-wrap font-semibold text-[var(--brand-text)]">{value || "—"}</dd>
                  </div>
                ))}
                <div className="rounded-lg bg-[var(--brand-surface)] p-3 sm:col-span-2 lg:col-span-3">
                  <dt className="text-xs font-semibold text-[var(--brand-muted)]">Admin notes</dt>
                  <dd className="mt-1 whitespace-pre-wrap font-semibold text-[var(--brand-text)]">{pendingApproval.notes || "—"}</dd>
                </div>
              </dl>
            </section>
            <section>
              <h3 className="mb-3 font-bold text-[var(--brand-text)]">Current subscription</h3>
              {pendingApproval.current_subscription_id ? (
                <dl className="grid gap-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Plan</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{pendingApproval.plan_name || "—"}</dd></div>
                  <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Account type</dt><dd className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{accountPlanTypeLabel(pendingApproval)}</dd></div>
                  <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Duration / amount</dt><dd className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{pendingApproval.duration || "—"} · {formatAmount(pendingApproval.subscription_amount)}</dd></div>
                  <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Start date</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{formatDate(pendingApproval.account_start_date)}</dd></div>
                  <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Expiry</dt><dd className="mt-1 font-semibold text-[var(--brand-text)]">{subscriptionExpiryLabel(pendingApproval)}</dd></div>
                  <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Subscription status</dt><dd className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{pendingApproval.subscription_status || "—"}</dd></div>
                  <div><dt className="text-xs font-semibold text-[var(--brand-muted)]">Payment status</dt><dd className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{pendingApproval.payment_status || "—"}</dd></div>
                </dl>
              ) : <p className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 text-sm text-[var(--brand-muted)]">No subscription history.</p>}
            </section>
            <p className="rounded-xl border border-[var(--brand-gold)] bg-[var(--brand-gold)] p-3 text-xs text-[var(--brand-gold)]">The password set during registration will remain unchanged and will not be displayed.</p>
          </div>
        </Modal>
      )}
      {approvalCredentials && (
        <Modal
          title="Shop Admin login approved"
          onClose={() => setApprovalCredentials(null)}
          footer={<button type="button" onClick={() => setApprovalCredentials(null)} className="rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)]">Done</button>}
        >
          <div className="space-y-4">
            <p className="text-sm text-[var(--brand-text)]">
              {approvalCredentials.temporaryPassword
                ? "The account is active. Log in with the mobile number and temporary password below. Email or username can also be used; change the temporary password after login."
                : "The account is active. Log in with the mobile number and the password entered during registration. Email or username can also be used; the password cannot be viewed again because only its secure hash is stored."}
            </p>
            <div className="grid gap-3">
              {approvalCredentials.mobile && (
                <label className="rounded-xl border border-[var(--brand-primary)] bg-[var(--brand-primary)] p-3 text-xs font-semibold text-[var(--brand-primary)]">
                  Login ID (mobile number)
                  <input readOnly value={approvalCredentials.mobile} className="mt-1.5 w-full rounded-lg border border-[var(--brand-primary)] bg-[var(--brand-surface)] px-3 py-2 text-sm text-[var(--brand-text)]" />
                </label>
              )}
              <label className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-xs font-semibold text-[var(--brand-muted)]">
                Email ID (also accepted)
                <input readOnly value={approvalCredentials.identifier} className="mt-1.5 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-sm text-[var(--brand-text)]" />
              </label>
              {approvalCredentials.username && (
                <label className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-xs font-semibold text-[var(--brand-muted)]">
                  Username
                  <input readOnly value={approvalCredentials.username} className="mt-1.5 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-sm text-[var(--brand-text)]" />
                </label>
              )}
              {approvalCredentials.userId && (
                <label className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-xs font-semibold text-[var(--brand-muted)]">
                  User ID
                  <input readOnly value={approvalCredentials.userId} className="mt-1.5 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 font-mono text-xs text-[var(--brand-text)]" />
                </label>
              )}
              {approvalCredentials.name && (
                <label className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-xs font-semibold text-[var(--brand-muted)]">
                  Name
                  <input readOnly value={approvalCredentials.name} className="mt-1.5 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 text-sm text-[var(--brand-text)]" />
                </label>
              )}
              {approvalCredentials.temporaryPassword && (
                <label className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-xs font-semibold text-[var(--brand-muted)]">
                  Temporary password
                  <input readOnly value={approvalCredentials.temporaryPassword} className="mt-1.5 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2 font-mono text-sm text-[var(--brand-text)]" />
                </label>
              )}
              {!approvalCredentials.temporaryPassword && (
                <p className="rounded-xl border border-[var(--brand-gold)] bg-[var(--brand-gold)] p-3 text-xs text-[var(--brand-gold)]">Use the password created in the Login Credential tab. It is not recoverable from the database.</p>
              )}
            </div>
          </div>
        </Modal>
      )}
      {modal === "buy-plan-shops" && (
        <Modal
          title="Buy a plan · Choose a shop"
          onClose={() => setModal(null)}
          wide
          footer={(
            <>
              <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-[var(--brand-border)] px-4 py-2.5 text-sm font-semibold">Cancel</button>
              <div className="flex items-center gap-2">
                <button type="button" disabled={buyPlanLoading || buyPlanPage <= 1} onClick={() => {
                  setBuyPlanError("");
                  setBuyPlanLoading(true);
                  setBuyPlanPage((current) => current - 1);
                }} className="inline-flex items-center gap-1 rounded-xl border border-[var(--brand-border)] px-3 py-2.5 text-sm font-semibold disabled:opacity-40"><ChevronLeft size={16} /> Previous</button>
                <span className="min-w-16 text-center text-xs font-semibold text-[var(--brand-muted)]">{buyPlanPagination.totalPages ? `${buyPlanPage} / ${buyPlanPagination.totalPages}` : "0 shops"}</span>
                <button type="button" disabled={buyPlanLoading || buyPlanPage >= buyPlanPagination.totalPages} onClick={() => {
                  setBuyPlanError("");
                  setBuyPlanLoading(true);
                  setBuyPlanPage((current) => current + 1);
                }} className="inline-flex items-center gap-1 rounded-xl border border-[var(--brand-border)] px-3 py-2.5 text-sm font-semibold disabled:opacity-40">Next <ChevronRight size={16} /></button>
              </div>
            </>
          )}
        >
          <div className="space-y-4">
            <div className="rounded-2xl bg-gradient-to-r from-[var(--brand-primary)] to-[var(--brand-surface)] p-4">
              <p className="text-sm font-bold text-[var(--brand-text)]">Select a gold shop</p>
              <p className="mt-1 text-xs leading-5 text-[var(--brand-text)]">Choose a shop to view available plans and pricing before creating its subscription.</p>
            </div>
            <label className="relative block">
              <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
              <input
                type="search"
                value={buyPlanSearch}
                onChange={(event) => {
                  setBuyPlanSearch(event.target.value);
                  setBuyPlanPage(1);
                  setBuyPlanError("");
                  setBuyPlanLoading(true);
                }}
                placeholder="Search shops by name, owner, code, or mobile..."
                className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] py-3 pl-10 pr-4 text-sm outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
              />
            </label>
            {buyPlanError ? (
              <div role="alert" className="rounded-xl border border-[var(--brand-danger)] bg-[var(--brand-danger)] p-4">
                <p className="text-sm font-semibold text-[var(--brand-danger)]">{buyPlanError}</p>
                <button type="button" onClick={() => {
                  setBuyPlanError("");
                  setBuyPlanLoading(true);
                  setBuyPlanRetry((current) => current + 1);
                }} className="mt-2 text-xs font-bold text-[var(--brand-danger)] hover:underline">Try again</button>
              </div>
            ) : buyPlanLoading ? (
              <div className="flex min-h-40 items-center justify-center text-sm font-semibold text-[var(--brand-muted)]" role="status"><LoaderCircle size={18} className="mr-2 animate-spin" />Loading shops…</div>
            ) : buyPlanShops.length ? (
              <ul className="grid gap-3 md:grid-cols-2">
                {buyPlanShops.map((shop) => (
                  <li key={shop.id}>
                    <button
                      type="button"
                      onClick={() => openSubscriptionForShop(shop, "buy")}
                      className="group flex h-full w-full items-center justify-between gap-3 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--brand-primary)] hover:shadow-md focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--brand-primary)]/10"
                    >
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-sm font-extrabold text-[var(--brand-text)]">{shop.shop_name}</span>
                          {shop.shop_code && <span className="rounded-md bg-[var(--brand-gold)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-gold)]">{shop.shop_code}</span>}
                        </span>
                        <span className="mt-1 block truncate text-xs text-[var(--brand-muted)]">{shop.owner_name || "Owner not listed"}{shop.mobile ? ` · ${shop.mobile}` : ""}</span>
                        <span className="mt-3 flex flex-wrap items-center gap-2">
                          <span className="truncate text-[11px] font-semibold text-[var(--brand-text)]">{shop.plan_name || "No plan assigned"}</span>
                          <StatusBadge value={shop.status || "pending"} />
                        </span>
                      </span>
                      <span className="shrink-0 rounded-lg bg-[var(--brand-primary)] px-3 py-2 text-xs font-extrabold text-[var(--brand-primary)] transition group-hover:bg-[var(--brand-primary)] group-hover:text-[var(--brand-surface)]">Select</span>
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="rounded-xl border border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)] p-6 text-center text-sm text-[var(--brand-muted)]">No shops match your search.</p>
            )}
          </div>
        </Modal>
      )}
      {modal === "subscription" && selectedShop && (
        <Modal
          title={`${subscriptionIntent === "buy" ? "Buy plan" : "Change subscription"} · ${selectedShop.shop_name}`}
          onClose={() => setModal(null)}
          footer={(
            <>
              <button type="button" onClick={() => setModal(null)} className="rounded-xl border border-[var(--brand-border)] px-4 py-2.5 text-sm font-semibold">Cancel</button>
              <button type="submit" form="shop-subscription-form" disabled={submitting || !plans.length || (isTrialPlan && (!hasTrialDays || !trialEndDate || !hasSubscriptionPrice)) || (isLifetimePlan && !hasSubscriptionPrice)} className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-gold)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] disabled:opacity-50">
                {submitting && <LoaderCircle size={16} className="animate-spin" />} {subscriptionIntent === "buy" ? "Buy Plan" : "Save Subscription"}
              </button>
            </>
          )}
        >
          <form id="shop-subscription-form" onSubmit={submitSubscription} className="space-y-4">
            <p className="text-sm text-[var(--brand-text)]">
              {subscriptionIntent === "buy"
                ? "Choose an active plan and duration to view its price. The purchase is recorded as pending until payment is received and verified."
                : "A new subscription starts as pending. The server calculates the amount and expiry. After verifying receipt, you can optionally enter a transaction/reference ID when confirming payment."}
            </p>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">
              Plan
              <CustomSelect className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case" value={subscriptionForm.planId} onChange={(event) => setSubscriptionForm((current) => {
                const plan = plans.find((item) => String(item.id) === event.target.value);
                const duration = plan?.plan_type === "trial"
                  ? "days"
                  : plan?.plan_type === "lifetime"
                    ? "lifetime"
                    : current.duration === "lifetime"
                      ? "monthly"
                      : current.duration === "days"
                    && !(Number(plan?.duration_days) > 0 && Number(plan?.days_price) > 0)
                    ? "monthly"
                    : current.duration;
                return { ...current, planId: event.target.value, duration };
              })} required>
                {plans.map((plan) => <option key={plan.id} value={plan.id}>{plan.plan_name}</option>)}
              </CustomSelect>
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">
              {isLifetimePlan ? "Lifetime duration" : isTrialPlan ? "Trial duration" : "Duration"}
              {isTrialPlan ? (
                <div className="mt-1.5 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case text-[var(--brand-text)]">
                  {hasTrialDays ? `${trialDays} days` : "Trial duration not configured"}
                </div>
              ) : isLifetimePlan ? (
                <div className="mt-1.5 rounded-xl border border-[var(--brand-accent)] bg-[var(--brand-accent)] px-3.5 py-2.5 text-sm font-semibold normal-case text-[var(--brand-accent)]">
                  Lifetime · One-time payment · No expiry · Auto-renewal disabled
                </div>
              ) : (
                <CustomSelect className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case" value={subscriptionForm.duration} onChange={(event) => setSubscriptionForm((current) => ({ ...current, duration: event.target.value }))}>
                  <option value="monthly">Monthly</option><option value="quarterly">Quarterly</option><option value="half_yearly">Half-Yearly</option><option value="yearly">Yearly</option>{hasDayDuration && <option value="days">{selectedPlan.duration_days} days</option>}
                </CustomSelect>
              )}
            </label>
            <label className="block text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">
              Start date
              <input type="date" className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case" value={subscriptionForm.startDate} onChange={(event) => setSubscriptionForm((current) => ({ ...current, startDate: event.target.value }))} required />
            </label>
            {isTrialPlan && (
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">End date</p>
                <input
                  type="date"
                  aria-label="End date"
                  readOnly
                  value={trialEndDate}
                  className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm normal-case"
                />
              </div>
            )}
            <div className="rounded-xl bg-[var(--brand-gold)] p-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]">
                {isLifetimePlan ? "One-time lifetime price" : isTrialPlan ? "Trial amount to pay" : "Price from plan"}
              </p>
              <p className="mt-1 text-lg font-bold text-[var(--brand-gold)]">
                {hasSubscriptionPrice ? formatAmount(subscriptionPrice) : "Amount not configured"}
              </p>
            </div>
          </form>
        </Modal>
      )}
    </main>
  );
}