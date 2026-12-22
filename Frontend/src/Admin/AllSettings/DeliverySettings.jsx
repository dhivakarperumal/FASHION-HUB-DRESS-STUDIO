import { useEffect, useState } from "react";
import { FiArrowLeft, FiMapPin, FiSave, FiTruck } from "react-icons/fi";
import { Link } from "react-router-dom";
import { toast } from "react-hot-toast";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";
import { getCurrentCoordinates, reverseGeocodeCoordinates } from "../../utils/geolocation";
import CustomSelect from "../../Components/CustomSelect.jsx";
import { AdminFormSkeleton } from "../Components/AdminSkeletons";

function normalizeSettings(data) {
  const baseCharge = Number(data?.baseCharge);
  const freeDeliveryMinimum = Number(data?.freeDeliveryMinimum);
  const perKmCharge = Number(data?.perKmCharge);
  const maxDeliveryDistance = Number(data?.maxDeliveryDistance);
  const expressCharge = Number(data?.expressCharge);
  const storeLatitude = data?.storeLatitude == null ? "" : String(Number(data.storeLatitude));
  const storeLongitude = data?.storeLongitude == null ? "" : String(Number(data.storeLongitude));
  const latitude = storeLatitude === "" ? null : Number(storeLatitude);
  const longitude = storeLongitude === "" ? null : Number(storeLongitude);
  if (!Number.isFinite(baseCharge) || baseCharge < 0 ||
      !Number.isFinite(freeDeliveryMinimum) || freeDeliveryMinimum < 0 ||
      !Number.isFinite(perKmCharge) || perKmCharge < 0 ||
      !Number.isFinite(maxDeliveryDistance) || maxDeliveryDistance < 0 || maxDeliveryDistance > 20015 ||
      !Number.isFinite(expressCharge) || expressCharge < 0 ||
      !["Local", "City", "Custom radius"].includes(data?.deliveryArea) ||
      typeof data?.expressDelivery !== "boolean" ||
      typeof data?.estimatedDelivery !== "string" ||
      !data.estimatedDelivery.trim() || data.estimatedDelivery.length > 100 ||
      (latitude === null) !== (longitude === null) ||
      (latitude !== null && (!Number.isFinite(latitude) || latitude < -90 || latitude > 90)) ||
      (longitude !== null && (!Number.isFinite(longitude) || longitude < -180 || longitude > 180))) {
    throw new Error("The delivery settings response was invalid.");
  }
  return {
    baseCharge,
    freeDeliveryMinimum,
    perKmCharge,
    maxDeliveryDistance,
    deliveryArea: data.deliveryArea,
    expressDelivery: data.expressDelivery,
    expressCharge,
    estimatedDelivery: data.estimatedDelivery,
    storeLatitude,
    storeLongitude,
  };
}

const DeliverySettings = () => {
  const [settings, setSettings] = useState(null);
  const [savedSettings, setSavedSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [locatingShop, setLocatingShop] = useState(false);
  const [storeAddress, setStoreAddress] = useState("");
  const [storeAddressKey, setStoreAddressKey] = useState("");
  const [storeAddressError, setStoreAddressError] = useState("");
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

  useEffect(() => {
    const latitude = Number(settings?.storeLatitude);
    const longitude = Number(settings?.storeLongitude);
    const hasCoordinates = settings?.storeLatitude !== "" &&
      settings?.storeLongitude !== "" &&
      Number.isFinite(latitude) && latitude >= -90 && latitude <= 90 &&
      Number.isFinite(longitude) && longitude >= -180 && longitude <= 180;
    if (!hasCoordinates) return undefined;

    let active = true;
    const coordinatesKey = `${settings.storeLatitude},${settings.storeLongitude}`;
    const timeout = setTimeout(() => {
      reverseGeocodeCoordinates({ latitude, longitude })
        .then((address) => {
          if (!active) return;
          const formattedAddress = [
            address.street,
            address.city,
            address.state,
            address.pinCode,
            address.country,
          ].filter(Boolean).join(", ");
          if (!formattedAddress) {
            throw new Error("No address details were found for these coordinates.");
          }
          setStoreAddress(formattedAddress);
          setStoreAddressError("");
          setStoreAddressKey(coordinatesKey);
        })
        .catch((lookupError) => {
          if (!active) return;
          console.error("Could not look up shop coordinates:", lookupError);
          setStoreAddress("");
          setStoreAddressError(lookupError.message || "Could not find an address for these coordinates.");
          setStoreAddressKey(coordinatesKey);
        });
    }, 500);

    return () => {
      active = false;
      clearTimeout(timeout);
    };
  }, [settings?.storeLatitude, settings?.storeLongitude]);

  const hasChanges = settings && savedSettings &&
    (Number(settings.baseCharge) !== savedSettings.baseCharge ||
      Number(settings.freeDeliveryMinimum) !== savedSettings.freeDeliveryMinimum ||
      Number(settings.perKmCharge) !== savedSettings.perKmCharge ||
      Number(settings.maxDeliveryDistance) !== savedSettings.maxDeliveryDistance ||
      settings.deliveryArea !== savedSettings.deliveryArea ||
      settings.expressDelivery !== savedSettings.expressDelivery ||
      Number(settings.expressCharge) !== savedSettings.expressCharge ||
      settings.estimatedDelivery !== savedSettings.estimatedDelivery ||
      settings.storeLatitude !== savedSettings.storeLatitude ||
      settings.storeLongitude !== savedSettings.storeLongitude);
  const sampleSubtotal = 5000;
  const sampleDistanceKm = settings?.maxDeliveryDistance > 0
    ? Math.min(5, settings.maxDeliveryDistance)
    : 5;
  const sampleQualifiesForFreeDelivery = settings && settings.freeDeliveryMinimum > 0 &&
    sampleSubtotal >= Number(settings.freeDeliveryMinimum)
    ? true
    : false;
  const sampleBaseCharge = sampleQualifiesForFreeDelivery ? 0 : Number(settings?.baseCharge || 0);
  const storeCoordinatesKey = `${settings?.storeLatitude},${settings?.storeLongitude}`;
  const hasValidStoreCoordinates = settings?.storeLatitude !== "" &&
    settings?.storeLongitude !== "" &&
    Number.isFinite(Number(settings?.storeLatitude)) &&
    Number(settings.storeLatitude) >= -90 && Number(settings.storeLatitude) <= 90 &&
    Number.isFinite(Number(settings?.storeLongitude)) &&
    Number(settings.storeLongitude) >= -180 && Number(settings.storeLongitude) <= 180;
  const sampleDeliveryCharge = Math.round((
    sampleQualifiesForFreeDelivery
      ? 0
      : sampleBaseCharge + Number(settings?.perKmCharge || 0) * sampleDistanceKm
  ) * 100) / 100;

  const useCurrentLocation = async () => {
    setLocatingShop(true);
    try {
      const location = await getCurrentCoordinates();
      setSettings((current) => ({
        ...current,
        storeLatitude: location.latitude.toFixed(7),
        storeLongitude: location.longitude.toFixed(7),
      }));
      toast.success("Shop location added. Save delivery settings to apply it.");
    } catch (locationError) {
      console.error("Could not get shop location:", locationError);
      toast.error(locationError.message || "Could not get the shop location.");
    } finally {
      setLocatingShop(false);
    }
  };

  const saveSettings = async (event) => {
    event.preventDefault();
    if (!settings || saving || !hasChanges) return;
    const payload = {
      baseCharge: Number(settings.baseCharge),
      freeDeliveryMinimum: Number(settings.freeDeliveryMinimum),
      perKmCharge: Number(settings.perKmCharge),
      maxDeliveryDistance: Number(settings.maxDeliveryDistance),
      deliveryArea: settings.deliveryArea,
      expressDelivery: settings.expressDelivery,
      expressCharge: Number(settings.expressCharge),
      estimatedDelivery: settings.estimatedDelivery.trim(),
      storeLatitude: settings.storeLatitude === "" ? null : Number(settings.storeLatitude),
      storeLongitude: settings.storeLongitude === "" ? null : Number(settings.storeLongitude),
    };
    if (![payload.baseCharge, payload.freeDeliveryMinimum, payload.perKmCharge, payload.expressCharge]
      .every((value) => Number.isFinite(value) && value >= 0)) {
      toast.error("Delivery charges and minimum must be non-negative numbers.");
      return;
    }
    if (!Number.isFinite(payload.maxDeliveryDistance) || payload.maxDeliveryDistance < 0 || payload.maxDeliveryDistance > 20015) {
      toast.error("Maximum delivery distance must be between 0 and 20,015 km.");
      return;
    }
    if (!payload.estimatedDelivery || payload.estimatedDelivery.length > 100) {
      toast.error("Estimated delivery must be 1 to 100 characters.");
      return;
    }
    if ((payload.storeLatitude === null) !== (payload.storeLongitude === null) ||
        (payload.storeLatitude !== null &&
          (!Number.isFinite(payload.storeLatitude) || payload.storeLatitude < -90 || payload.storeLatitude > 90 ||
           !Number.isFinite(payload.storeLongitude) || payload.storeLongitude < -180 || payload.storeLongitude > 180))) {
      toast.error("Enter a valid shop latitude and longitude, or clear both fields.");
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
    <main className="mx-auto max-w-7xl space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-6 text-[var(--brand-surface)] shadow-lg sm:px-7">
        <Link to="/admin/settings" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--brand-surface)]/80 transition hover:text-[var(--brand-surface)]">
          <FiArrowLeft /> All Settings
        </Link>
        <p className="mt-4 text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">Checkout configuration</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">Delivery Charges</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--brand-surface)]/75">Set delivery pricing, service area, express delivery, and the estimated delivery time.</p>
      </header>

      <form onSubmit={saveSettings} className="space-y-6 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm sm:p-7">
        {loading ? (
          <AdminFormSkeleton fields={8} />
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
            <section className="space-y-4 rounded-xl border border-[var(--brand-border)] bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-sm font-bold text-[var(--brand-text)]">Shop location</h2>
                  <p className="mt-1 text-xs leading-5 text-[var(--brand-muted)]">
                    Used as the starting point for checkout distance and delivery-charge estimates.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={useCurrentLocation}
                  disabled={locatingShop || saving}
                  className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary-dark)] px-4 py-2 text-sm font-bold text-white transition hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-60"
                >
                  <FiMapPin aria-hidden="true" />
                  {locatingShop ? "Getting location..." : "Use current location"}
                </button>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold text-[var(--brand-text)]">
                  Shop latitude
                  <input
                    type="number"
                    min="-90"
                    max="90"
                    step="any"
                    value={settings.storeLatitude}
                    onChange={(event) => setSettings((current) => ({ ...current, storeLatitude: event.target.value }))}
                    placeholder="e.g. 13.0827"
                    className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                  />
                </label>
                <label className="block text-sm font-semibold text-[var(--brand-text)]">
                  Shop longitude
                  <input
                    type="number"
                    min="-180"
                    max="180"
                    step="any"
                    value={settings.storeLongitude}
                    onChange={(event) => setSettings((current) => ({ ...current, storeLongitude: event.target.value }))}
                    placeholder="e.g. 80.2707"
                    className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                  />
                </label>
              </div>
              <p className="text-xs text-[var(--brand-muted)]">
                {settings.storeLatitude && settings.storeLongitude
                  ? `Shop coordinates: ${settings.storeLatitude}, ${settings.storeLongitude}. Save to update checkout.`
                  : "Set both coordinates to enable distance-based checkout pricing."}
              </p>
              {hasValidStoreCoordinates && (
                <div className="rounded-lg bg-[var(--brand-background)] px-3 py-2">
                  <p className="text-xs font-semibold text-[var(--brand-text)]">Address for these coordinates</p>
                  {storeAddressKey === storeCoordinatesKey ? (
                    storeAddress ? (
                      <p className="mt-1 text-sm text-[var(--brand-muted)]" role="status">{storeAddress}</p>
                    ) : (
                      <p className="mt-1 text-xs text-red-700" role="status">
                        {storeAddressError || "No address details were found for these coordinates."}
                      </p>
                    )
                  ) : (
                    <p className="mt-1 text-xs text-[var(--brand-muted)]" role="status">Looking up address...</p>
                  )}
                  <a
                    href="https://www.openstreetmap.org/copyright"
                    target="_blank"
                    rel="noreferrer"
                    className="mt-1 inline-block text-[10px] text-[var(--brand-muted)] underline"
                  >
                    © OpenStreetMap contributors
                  </a>
                </div>
              )}
            </section>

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
                <span className="mt-1 block text-xs font-normal text-[var(--brand-muted)]">When the order subtotal reaches this amount, base, distance, and express delivery charges are all waived. Set to 0 to disable free delivery.</span>
              </label>
              <label className="block text-sm font-semibold text-[var(--brand-text)]">
                Charge per kilometre (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={settings.perKmCharge}
                  onChange={(event) => setSettings((current) => ({ ...current, perKmCharge: event.target.value }))}
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
              </label>
              <label className="block text-sm font-semibold text-[var(--brand-text)]">
                Maximum delivery distance (km)
                <input
                  type="number"
                  min="0"
                  max="20015"
                  step="0.1"
                  required
                  value={settings.maxDeliveryDistance}
                  onChange={(event) => setSettings((current) => ({ ...current, maxDeliveryDistance: event.target.value }))}
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                />
                <span className="mt-1 block text-xs font-normal text-[var(--brand-muted)]">Set to 0 to disable the distance limit.</span>
              </label>
              <label className="block text-sm font-semibold text-[var(--brand-text)]">
                Delivery service area
                <CustomSelect
                  value={settings.deliveryArea}
                  onChange={(event) => setSettings((current) => ({ ...current, deliveryArea: event.target.value }))}
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                >
                  <option value="Local">Local</option>
                  <option value="City">City</option>
                  <option value="Custom radius">Custom radius</option>
                </CustomSelect>
              </label>
              <label className="flex min-h-12 cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--brand-border)] px-4 py-3 text-sm font-semibold text-[var(--brand-text)]">
                Offer express delivery
                <input
                  type="checkbox"
                  checked={settings.expressDelivery}
                  onChange={(event) => setSettings((current) => ({ ...current, expressDelivery: event.target.checked }))}
                  className="h-5 w-5 accent-[var(--brand-primary)]"
                />
              </label>
              <label className="block text-sm font-semibold text-[var(--brand-text)]">
                Express delivery charge (₹)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  disabled={!settings.expressDelivery}
                  value={settings.expressCharge}
                  onChange={(event) => setSettings((current) => ({ ...current, expressCharge: event.target.value }))}
                  className="mt-2 block w-full rounded-xl border border-[var(--brand-border)] bg-white px-4 py-3 text-sm font-normal text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)] disabled:opacity-50"
                />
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
                For a {formatCurrency(sampleSubtotal)} order {sampleDistanceKm} km away, delivery is {formatCurrency(sampleDeliveryCharge)}.
                {sampleQualifiesForFreeDelivery ? " All delivery charges are waived at this order subtotal." : ""}
              </p>
              <p className="mt-1 text-xs text-[var(--brand-muted)]">
                Service area: {settings.deliveryArea}. {settings.perKmCharge > 0
                  ? `Distance charges are ${formatCurrency(settings.perKmCharge)} per km, up to ${settings.maxDeliveryDistance} km.`
                  : "Distance-based charges are disabled."}
                {settings.expressDelivery ? ` Express delivery adds ${formatCurrency(settings.expressCharge)}.` : " Express delivery is disabled."}
              </p>
              <p className="mt-1 text-xs text-[var(--brand-muted)]">Estimated arrival: {settings.estimatedDelivery || "Not set"}</p>
            </div>
            <p className="rounded-xl bg-[var(--brand-background)] p-3 text-xs leading-5 text-[var(--brand-muted)]">
              Checkout uses the approximate straight-line distance from this shop location to the customer’s current location. Orders that meet the free-delivery minimum pay no base, distance, or express delivery charges. The maximum-distance service limit still applies.
            </p>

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
