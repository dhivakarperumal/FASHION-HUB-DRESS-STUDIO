import { useEffect, useState } from "react";
import { FiArrowLeft, FiSave, FiTruck } from "react-icons/fi";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";

function normalizeSettings(data) {
  const baseCharge = Number(data?.baseCharge);
  const freeDeliveryMinimum = Number(data?.freeDeliveryMinimum);
  if (!Number.isFinite(baseCharge) || baseCharge < 0 ||
      !Number.isFinite(freeDeliveryMinimum) || freeDeliveryMinimum < 0 ||
      typeof data?.estimatedDelivery !== "string" ||
      !data.estimatedDelivery.trim() || data.estimatedDelivery.length > 100) {
    throw new Error("The delivery settings response was invalid.");
  }
  return { baseCharge, freeDeliveryMinimum, estimatedDelivery: data.estimatedDelivery };
}

const DeliverySettings = () => {
  const [settings, setSettings] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    let active = true;
    api.get("/delivery-settings")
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
        console.error("Failed to load delivery settings:", requestError);
        setError(requestError.response?.data?.message || requestError.message || "Could not load delivery settings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [retryKey]);

  const hasChanges = settings && savedSettings &&
    (Number(settings.baseCharge) !== savedSettings.baseCharge ||
      Number(settings.freeDeliveryMinimum) !== savedSettings.freeDeliveryMinimum ||
      settings.estimatedDelivery !== savedSettings.estimatedDelivery);
  const sampleSubtotal = 5000;
  const sampleDeliveryCharge = settings && settings.freeDeliveryMinimum > 0 &&
    sampleSubtotal >= Number(settings.freeDeliveryMinimum)
    ? 0
    : Number(settings?.baseCharge || 0);

  const saveSettings = async (event) => {
    event.preventDefault();
    if (!settings || saving || !hasChanges) return;
    const payload = {
      baseCharge: Number(settings.baseCharge),
      freeDeliveryMinimum: Number(settings.freeDeliveryMinimum),
      estimatedDelivery: settings.estimatedDelivery.trim(),
    };
    if (![payload.baseCharge, payload.freeDeliveryMinimum].every((value) => Number.isFinite(value) && value >= 0)) {
      toast.error("Delivery charges and minimum must be non-negative numbers.");
      return;
    }
    if (!payload.estimatedDelivery || payload.estimatedDelivery.length > 100) {
      toast.error("Estimated delivery must be 1 to 100 characters.");
      return;
    }

    setSaving(true);
    try {
      const { data } = await api.put("/delivery-settings", payload);
      const saved = normalizeSettings(data);
      setSettings(saved);
      setSavedSettings(saved);
      toast.success("Delivery settings saved.");
    } catch (requestError) {
      console.error("Failed to save delivery settings:", requestError);
      toast.error(requestError.response?.data?.message || requestError.message || "Could not save delivery settings.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <main className="mx-auto max-w-4xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-6 text-[var(--brand-surface)] shadow-lg sm:px-7">
        <Link to="/admin/settings" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-surface)]/80 transition hover:text-[var(--brand-surface)]">
          <FiArrowLeft /> All Settings
        </Link>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">Checkout configuration</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">Delivery Charges</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--brand-surface)]/75">Set a flat delivery fee, an optional free-delivery minimum, and the estimated delivery time.</p>
      </header>

      <form onSubmit={saveSettings} className="space-y-6 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-7">
        {loading ? (
          <p role="status" className="text-sm text-[var(--brand-muted)]">Loading delivery settings...</p>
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
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-[var(--brand-text)]">
                Base delivery charge (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={settings.baseCharge}
                  onChange={(event) => setSettings((current) => ({ ...current, baseCharge: event.target.value }))}
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
              </label>
              <label className="block text-sm font-semibold text-[var(--brand-text)]">
                Free delivery minimum (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={settings.freeDeliveryMinimum}
                  onChange={(event) => setSettings((current) => ({ ...current, freeDeliveryMinimum: event.target.value }))}
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
                <span className="mt-1 block text-xs font-normal text-[var(--brand-muted)]">Set to 0 to disable free delivery.</span>
              </label>
              <label className="block text-sm font-semibold text-[var(--brand-text)] sm:col-span-2">
                Estimated delivery
                <input
                  type="text"
                  maxLength={100}
                  required
                  value={settings.estimatedDelivery}
                  onChange={(event) => setSettings((current) => ({ ...current, estimatedDelivery: event.target.value }))}
                  placeholder="e.g. 3-7 business days"
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
              </label>
            </div>

            <div className="rounded-xl border border-[var(--brand-border)] bg-white p-4">
              <p className="flex items-center gap-2 text-sm font-bold text-[var(--brand-text)]"><FiTruck /> Example estimate</p>
              <p className="mt-2 text-sm text-[var(--brand-muted)]">
                For a {formatCurrency(sampleSubtotal)} order, delivery is {formatCurrency(sampleDeliveryCharge)}.
                {settings.freeDeliveryMinimum > 0 && sampleDeliveryCharge === 0 ? " The order qualifies for free delivery." : ""}
              </p>
              <p className="mt-1 text-xs text-[var(--brand-muted)]">Estimated arrival: {settings.estimatedDelivery || "Not set"}</p>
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
                <FiSave /> {saving ? "Saving..." : "Save Delivery Settings"}
              </button>
            </div>
          </>
        )}
        {!loading && !error && !settings && <p className="text-sm text-[var(--brand-muted)]">Delivery settings are unavailable.</p>}
      </form>
    </main>
  );
};

export default DeliverySettings;
