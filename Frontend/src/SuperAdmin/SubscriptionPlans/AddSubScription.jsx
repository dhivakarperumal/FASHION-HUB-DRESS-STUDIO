import CustomSelect from "../../Components/CustomSelect.jsx";
import { useMemo, useState } from "react";
import { CircleDollarSign, Layers3, LoaderCircle, ShieldCheck, Sparkles, X } from "lucide-react";

const FEATURE_OPTIONS = [
  ["goldInventory", "Gold Inventory"],
  ["silverInventory", "Silver Inventory"],
  ["purchaseManagement", "Purchase Management"],
  ["salesBilling", "Sales & Billing"],
  ["customerManagement", "Customer Management"],
  ["supplierManagement", "Supplier Management"],
  ["goldRateManagement", "Gold Rate Management"],
  ["stockManagement", "Stock Management"],
  ["barcodeManagement", "Barcode Management"],
  ["invoicePrinting", "Invoice Printing"],
  ["reportsAnalytics", "Reports & Analytics"],
  ["backupExport", "Backup & Export"]
];

const EMPTY_FEATURES = Object.fromEntries(FEATURE_OPTIONS.map(([key]) => [key, false]));
const DEFAULT_FEATURES = Object.fromEntries(FEATURE_OPTIONS.map(([key]) => [key, true]));

const EMPTY = {
  planName: "",
  planCode: "",
  description: "",
  planType: "live",
  trialDays: "",
  trialAmount: "",
  monthlyPrice: "",
  quarterlyPrice: "",
  halfYearlyPrice: "",
  yearlyPrice: "",
  lifetimePrice: "",
  durationDays: "",
  daysPrice: "",
  freeTrialDays: 0,
  maxBranches: "",
  maxStaff: "",
  maxUsers: "",
  maxProducts: "",
  maxMonthlyInvoices: "",
  gracePeriodDays: 0,
  status: "active",
  isFeatured: false,
  displayOrder: 0,
  features: DEFAULT_FEATURES
};

const inputClass = "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/70 px-3 py-2.5 text-sm font-medium text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] hover:border-[var(--brand-border)] focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/70";
const labelClass = "block min-w-0 text-[11px] font-bold text-[var(--brand-text)]";

function numberField(label, name, value, onChange, min = 0, placeholder = "0", required = false) {
  return (
    <label className={labelClass}>
      {label}{required && <span className="text-[var(--brand-danger)]"> *</span>}
      <input type="number" min={min} step={name.includes("Price") || name === "trialAmount" ? "0.01" : "1"} name={name} value={value} placeholder={placeholder} required={required} onChange={onChange} className={inputClass} />
    </label>
  );
}

export default function AddSubScription({ initialPlan = null, mode = "create", submitting = false, onCancel, onSubmit }) {
  const [form, setForm] = useState(() => initialPlan ? {
      planName: initialPlan.plan_name || "",
      planCode: initialPlan.plan_code || "",
      description: initialPlan.description || "",
      planType: initialPlan.plan_type || "live",
      trialDays: initialPlan.trial_days ?? "",
      trialAmount: initialPlan.trial_amount ?? "",
      monthlyPrice: initialPlan.monthly_price ?? "",
      quarterlyPrice: initialPlan.quarterly_price ?? "",
      halfYearlyPrice: initialPlan.half_yearly_price ?? "",
      yearlyPrice: initialPlan.yearly_price ?? "",
      lifetimePrice: initialPlan.lifetime_price ?? "",
      durationDays: initialPlan.duration_days ?? "",
      daysPrice: initialPlan.days_price ?? "",
      freeTrialDays: initialPlan.free_trial_days ?? 0,
      maxBranches: initialPlan.max_branches ?? "",
      maxStaff: initialPlan.max_staff ?? "",
      maxUsers: initialPlan.max_users ?? "",
      maxProducts: initialPlan.max_products ?? "",
      maxMonthlyInvoices: initialPlan.max_monthly_invoices ?? "",
      gracePeriodDays: initialPlan.grace_period_days ?? 0,
      status: initialPlan.status || "active",
      isFeatured: Boolean(initialPlan.is_featured),
      displayOrder: initialPlan.display_order ?? 0,
      features: { ...EMPTY_FEATURES, ...(initialPlan.features || {}) }
    } : EMPTY);
  const [manuallyEnteredPrices, setManuallyEnteredPrices] = useState({
    quarterlyPrice: false,
    halfYearlyPrice: false,
    yearlyPrice: false
  });

  const handleChange = (event) => {
    const { name, value, type, checked } = event.target;
    if (name === "planType") {
      setForm((current) => ({
        ...current,
        planType: value,
        planName: value === "lifetime" && !current.planName ? "Lifetime Plan" : current.planName
      }));
      return;
    }
    if (name === "monthlyPrice") {
      const monthlyPrice = value === "" ? null : Number(value);
      const calculatedPrices = monthlyPrice === null ? {
        quarterlyPrice: "",
        halfYearlyPrice: "",
        yearlyPrice: ""
      } : {
        quarterlyPrice: (monthlyPrice * 3).toFixed(2),
        halfYearlyPrice: (monthlyPrice * 6).toFixed(2),
        yearlyPrice: (monthlyPrice * 12).toFixed(2)
      };
      setForm((current) => ({
        ...current,
        monthlyPrice: value,
        ...Object.fromEntries(
          Object.entries(calculatedPrices).filter(([priceName]) => !manuallyEnteredPrices[priceName])
        )
      }));
      return;
    }

    if (name in manuallyEnteredPrices) {
      setManuallyEnteredPrices((current) => ({ ...current, [name]: true }));
    }
    setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
  };

  const payload = useMemo(() => ({
    planName: form.planName,
    planCode: form.planCode,
    description: form.description,
    planType: form.planType,
    trialDays: form.trialDays === "" ? null : Number(form.trialDays),
    trialAmount: form.trialAmount === "" ? null : Number(form.trialAmount),
    monthlyPrice: Number(form.monthlyPrice || 0),
    quarterlyPrice: Number(form.quarterlyPrice || 0),
    halfYearlyPrice: Number(form.halfYearlyPrice || 0),
    yearlyPrice: Number(form.yearlyPrice || 0),
    lifetimePrice: form.lifetimePrice === "" ? null : Number(form.lifetimePrice),
    durationDays: form.durationDays === "" ? null : Number(form.durationDays),
    daysPrice: form.daysPrice === "" ? null : Number(form.daysPrice),
    freeTrialDays: Number(form.freeTrialDays || 0),
    maxBranches: form.maxBranches === "" ? null : Number(form.maxBranches),
    maxStaff: form.maxStaff === "" ? null : Number(form.maxStaff),
    maxUsers: form.maxUsers === "" ? null : Number(form.maxUsers),
    maxProducts: form.maxProducts === "" ? null : Number(form.maxProducts),
    maxMonthlyInvoices: form.maxMonthlyInvoices === "" ? null : Number(form.maxMonthlyInvoices),
    gracePeriodDays: Number(form.gracePeriodDays || 0),
    status: form.status,
    isFeatured: form.isFeatured,
    displayOrder: Number(form.displayOrder || 0),
    features: form.features
  }), [form]);

  const submit = (event) => {
    event.preventDefault();
    onSubmit(payload);
  };

  const selectedFeatureCount = FEATURE_OPTIONS.filter(([key]) => Boolean(form.features[key])).length;
  const allFeaturesEnabled = selectedFeatureCount === FEATURE_OPTIONS.length;

  return (
    <div className="fixed inset-0 z-[120] flex items-center justify-center overflow-y-auto bg-[var(--brand-text)]/65 p-3 backdrop-blur-sm sm:p-6">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="subscription-plan-dialog-title"
        className="my-auto flex max-h-[calc(100dvh-1.5rem)] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-[var(--brand-surface)]/70 bg-[var(--brand-surface)] shadow-2xl shadow-slate-950/40 sm:max-h-[calc(100dvh-3rem)]"
      >
        <header className="relative isolate flex shrink-0 items-center justify-between gap-4 overflow-hidden rounded-t-3xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-4 text-[var(--brand-surface)] sm:px-7 sm:py-5">
          <span aria-hidden="true" className="absolute -right-8 -top-20 h-48 w-48 rounded-full border border-[var(--brand-surface)]/10 bg-[var(--brand-surface)]/5" />
          <div className="relative flex min-w-0 items-center gap-3.5">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/10 text-[var(--brand-gold)] shadow-inner">
              <Layers3 size={23} />
            </span>
            <div className="min-w-0">
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--brand-gold)]">Subscription Plans · Control Center</p>
              <h2 id="subscription-plan-dialog-title" className="mt-1 truncate text-lg font-black sm:text-xl">{mode === "edit" ? "Edit Subscription Plan" : "Create New Plan"}</h2>
              <p className="mt-1 text-xs text-[var(--brand-primary)]/80">{mode === "edit" ? "Update pricing, access, and plan limits." : "Configure pricing, access, and plan limits."}</p>
            </div>
          </div>
          <div className="relative flex shrink-0 items-center gap-2">
            <span className="hidden items-center gap-1.5 rounded-full border border-[var(--brand-surface)]/15 bg-[var(--brand-surface)]/10 px-3 py-1.5 text-[10px] font-bold text-[var(--brand-surface)]/90 sm:inline-flex">
              <Sparkles size={13} className="text-[var(--brand-gold)]" />
              {mode === "edit" ? "Plan settings" : "New plan"}
            </span>
            <button type="button" onClick={onCancel} aria-label="Close plan form" className="rounded-xl p-2.5 text-[var(--brand-surface)]/80 transition hover:bg-[var(--brand-surface)]/10 hover:text-[var(--brand-surface)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold)]"><X size={19} /></button>
          </div>
        </header>

        <form onSubmit={submit} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-6">
          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(300px,.75fr)]">
            <div className="space-y-4">
              <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]"><Layers3 size={18} /></span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--brand-text)]">Basic information</h3>
                    <p className="mt-0.5 text-[10px] text-[var(--brand-muted)]">Name and identify this subscription plan.</p>
                  </div>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <label className={labelClass}>Plan Name <span className="text-[var(--brand-danger)]">*</span><input required maxLength={80} name="planName" value={form.planName} onChange={handleChange} placeholder="Enterprise" className={inputClass} /></label>
                  <label className={labelClass}>Plan Code <span className="text-[var(--brand-muted)]">(auto if blank)</span><input disabled maxLength={50} name="planCode" value={form.planCode} placeholder="Generated automatically" className={`${inputClass} cursor-not-allowed disabled:bg-[var(--brand-surface)] disabled:text-[var(--brand-muted)]`} /></label>
                  <div className={labelClass}>
                    Plan Status
                    <CustomSelect aria-label="Plan status" name="status" value={form.status} onChange={handleChange} className={inputClass}>
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </CustomSelect>
                  </div>
                  <div className={labelClass}>
                    Plan Type <span className="text-[var(--brand-danger)]">*</span>
                    <CustomSelect aria-label="Plan type" name="planType" value={form.planType} onChange={handleChange} className={inputClass}>
                      <option value="live">Live Plan</option>
                      <option value="trial">Trial Plan</option>
                      <option value="lifetime">Lifetime Plan</option>
                    </CustomSelect>
                  </div>
                  <label className={`${labelClass} sm:col-span-2`}>Description<textarea maxLength={5000} name="description" value={form.description} onChange={handleChange} rows="3" placeholder="Describe this subscription plan..." className={`${inputClass} min-h-24 resize-y`} /></label>
                </div>
              </section>

              <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm sm:p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-gold)] text-[var(--brand-gold)]"><CircleDollarSign size={18} /></span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--brand-text)]">Plan pricing</h3>
                    <p className="mt-0.5 text-[10px] text-[var(--brand-muted)]">
                      {form.planType === "trial"
                        ? "Set the trial duration and amount for this plan."
                        : form.planType === "lifetime"
                          ? "Set the one-time price. Lifetime subscriptions never expire and do not renew."
                          : "Enter a monthly price to calculate the other periods, or set each price manually. A custom day term is optional."}
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
                  {form.planType === "trial" ? (
                    <>
                      {numberField("Trial Days", "trialDays", form.trialDays, handleChange, 1, "e.g. 14", true)}
                      {numberField("Trial Amount (₹)", "trialAmount", form.trialAmount, handleChange, 0, "0", true)}
                    </>
                  ) : form.planType === "lifetime" ? (
                    <>
                      {numberField("One-Time Lifetime Price (₹)", "lifetimePrice", form.lifetimePrice, handleChange, 0.01, "e.g. 25000", true)}
                      <p className="col-span-2 self-center text-xs leading-5 text-[var(--brand-muted)] lg:col-span-2">
                        Payment is collected once. Access has no expiry date and auto-renewal is disabled.
                      </p>
                    </>
                  ) : (
                    <>
                      {numberField("Monthly Price (₹)", "monthlyPrice", form.monthlyPrice, handleChange, 0, "0", true)}
                      {numberField("Quarterly Price (₹)", "quarterlyPrice", form.quarterlyPrice, handleChange, 0, "0", true)}
                      {numberField("Half-Yearly Price (₹)", "halfYearlyPrice", form.halfYearlyPrice, handleChange, 0, "0", true)}
                      {numberField("Yearly Price (₹)", "yearlyPrice", form.yearlyPrice, handleChange, 0, "0", true)}
                      {numberField("Custom Term (Days)", "durationDays", form.durationDays, handleChange, 1, "e.g. 30", Boolean(form.daysPrice))}
                      {numberField("Custom Term Price (₹)", "daysPrice", form.daysPrice, handleChange, 0.01, "0.01", Boolean(form.durationDays))}
                    </>
                  )}
                </div>
              </section>
            </div>

            <section className="rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] p-4 shadow-sm sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]"><ShieldCheck size={18} /></span>
                  <div>
                    <h3 className="text-sm font-extrabold text-[var(--brand-text)]">Feature permissions</h3>
                    <p className="mt-0.5 text-[10px] text-[var(--brand-muted)]">Choose what shops can access.</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-[var(--brand-primary)] px-2.5 py-1 text-[10px] font-extrabold text-[var(--brand-primary)] ring-1 ring-inset ring-[var(--brand-primary)]">{selectedFeatureCount}/{FEATURE_OPTIONS.length}</span>
              </div>
              <div className="mt-4 flex items-center justify-between border-b border-[var(--brand-surface)] pb-3">
                <span className="text-[10px] font-semibold text-[var(--brand-muted)]">Included features</span>
                <button type="button" onClick={() => setForm((current) => ({ ...current, features: Object.fromEntries(FEATURE_OPTIONS.map(([key]) => [key, !allFeaturesEnabled])) }))} className="text-[10px] font-bold text-[var(--brand-primary)] transition hover:text-[var(--brand-primary)]">
                  {allFeaturesEnabled ? "Clear all" : "Select all"}
                </button>
              </div>
              <div className="mt-3 space-y-1.5">
                {FEATURE_OPTIONS.map(([key, label]) => {
                  const enabled = Boolean(form.features[key]);
                  return (
                    <label key={key} className={`flex min-h-10 cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2 text-xs transition ${enabled ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/70 text-[var(--brand-primary)]" : "border-transparent text-[var(--brand-text)] hover:border-[var(--brand-surface)] hover:bg-[var(--brand-surface)]"}`}>
                      <span className="font-semibold">{label}</span>
                      <input type="checkbox" checked={enabled} onChange={(event) => setForm((current) => ({ ...current, features: { ...current.features, [key]: event.target.checked } }))} className="h-4 w-4 shrink-0 accent-emerald-700" />
                    </label>
                  );
                })}
              </div>
            </section>
          </div>

          <footer className="sticky bottom-0 z-20 -mx-4 -mb-4 mt-5 flex flex-col-reverse gap-2 border-t border-[var(--brand-border)] bg-[var(--brand-surface)]/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:-mb-6 sm:flex-row sm:justify-end sm:px-6 sm:py-4">
            <button type="button" onClick={onCancel} className="min-h-11 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-5 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-border)] hover:bg-[var(--brand-surface)]">Cancel</button>
            <button type="submit" disabled={submitting} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 text-xs font-extrabold text-[var(--brand-surface)] shadow-md shadow-emerald-900/15 transition hover:-translate-y-0.5 hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50">
              {submitting && <LoaderCircle size={15} className="animate-spin" />}
              {mode === "edit" ? "Save Changes" : "Create Plan"}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
}