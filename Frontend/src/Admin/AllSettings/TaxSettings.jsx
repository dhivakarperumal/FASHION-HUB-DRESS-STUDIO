import { useEffect, useState } from "react";
import { FiArrowLeft, FiPercent, FiSave } from "react-icons/fi";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api";
import CustomSelect from "../../Components/CustomSelect.jsx";
import { AdminFormSkeleton } from "../Components/AdminSkeletons";

function normalizeSettings(data) {
  const rate = Number(data?.rate);
  if (typeof data?.enabled !== "boolean" || !Number.isFinite(rate) || rate < 0 || rate > 100 ||
      !["Tax Exclusive", "Tax Inclusive"].includes(data?.mode)) {
    throw new Error("The tax settings response was invalid.");
  }
  return { enabled: data.enabled, rate, mode: data.mode };
}

const TaxSettings = () => {
  const [settings, setSettings] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    api.get("/tax-settings")
      .then(({ data }) => {
        const normalized = normalizeSettings(data);
        if (active) {
          setSettings(normalized);
          setSavedSettings(normalized);
          setError("");
        }
      })
      .catch((requestError) => {
        if (!active) return;
        console.error("Failed to load tax settings:", requestError);
        setError(requestError.response?.data?.message || requestError.message || "Could not load tax settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [retryKey]);

  const hasChanges = settings && savedSettings &&
    (settings.enabled !== savedSettings.enabled ||
      Number(settings.rate) !== savedSettings.rate ||
      settings.mode !== savedSettings.mode);

  const saveSettings = async (event) => {
    event.preventDefault();
    if (!settings || saving || !hasChanges) return;
    const rate = Number(settings.rate);
    if (!Number.isFinite(rate) || rate < 0 || rate > 100) {
      toast.error("GST rate must be between 0 and 100.");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put("/tax-settings", { ...settings, rate });
      const saved = normalizeSettings(data);
      setSettings(saved);
      setSavedSettings(saved);
      toast.success("Tax settings saved.");
    } catch (requestError) {
      console.error("Failed to save tax settings:", requestError);
      toast.error(requestError.response?.data?.message || requestError.message || "Could not save tax settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-7xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-6 text-[var(--brand-surface)] shadow-lg sm:px-7">
        <Link to="/admin/settings" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-surface)]/80 transition hover:text-[var(--brand-surface)]">
          <FiArrowLeft /> All Settings
        </Link>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">Checkout configuration</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">Tax Settings</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--brand-surface)]/75">Choose whether GST is applied and how it is shown in checkout totals.</p>
      </header>

      <form onSubmit={saveSettings} className="space-y-6 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-7">
        {loading ? (
          <AdminFormSkeleton fields={3} />
        ) : error ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <p role="alert" className="text-sm font-semibold text-red-700">{error}</p>
            <button type="button" onClick={() => {
              setLoading(true);
              setError("");
              setRetryKey((current) => current + 1);
            }} className="rounded-lg bg-white px-4 py-2 text-sm font-bold text-red-700 shadow-sm hover:bg-red-100">
              Retry
            </button>
          </div>
        ) : settings && (
          <>
            <label className="flex min-h-16 items-center justify-between gap-4 rounded-xl border border-[var(--brand-border)] px-4 py-3">
              <span>
                <span className="block text-sm font-bold text-[var(--brand-text)]">Enable GST</span>
                <span className="mt-1 block text-xs text-[var(--brand-muted)]">When disabled, no GST is added to the checkout estimate.</span>
              </span>
              <input
                type="checkbox"
                checked={settings.enabled}
                onChange={(event) => setSettings((current) => ({ ...current, enabled: event.target.checked }))}
                className="h-5 w-5 accent-[var(--brand-primary)]"
              />
            </label>

            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-[var(--brand-text)]">
                GST rate (%)
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  required
                  value={settings.rate}
                  onChange={(event) => setSettings((current) => ({ ...current, rate: event.target.value }))}
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
              </label>
              <label className="block text-sm font-semibold text-[var(--brand-text)]">
                Tax calculation mode
                <CustomSelect
                  value={settings.mode}
                  onChange={(event) => setSettings((current) => ({ ...current, mode: event.target.value }))}
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                >
                  <option value="Tax Exclusive">Tax Exclusive — add GST to subtotal</option>
                  <option value="Tax Inclusive">Tax Inclusive — GST is included in subtotal</option>
                </CustomSelect>
              </label>
            </div>

            <div className="flex flex-wrap justify-end gap-3 border-t border-[var(--brand-border)] pt-5">
              <button
                type="button"
                disabled={!hasChanges || saving}
                onClick={() => setSettings(savedSettings)}
                className="rounded-xl border border-[var(--brand-border)] px-4 py-3 text-sm font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-background)] disabled:opacity-50"
              >
                Discard Changes
              </button>
              <button
                type="submit"
                disabled={!hasChanges || saving}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--brand-primary-dark)] px-5 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary)] disabled:opacity-50"
              >
                <FiSave /> {saving ? "Saving..." : "Save Tax Settings"}
              </button>
            </div>
          </>
        )}
        {!loading && !error && !settings && (
          <p className="text-sm text-[var(--brand-muted)]"><FiPercent className="mr-2 inline" />Tax settings are unavailable.</p>
        )}
      </form>
    </main>
  );
};

export default TaxSettings;
