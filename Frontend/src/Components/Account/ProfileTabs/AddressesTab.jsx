import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, MapPin, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api";
import { profileInputClass } from "./profileStyles";
import CustomSelect from "../../CustomSelect.jsx";
import { SkeletonBlock } from "../../CommenComponents/Skeletons";

const EMPTY_DELIVERY_ADDRESS = {
  name: "",
  email: "",
  phone: "",
  street: "",
  city: "",
  state: "",
  country: "India",
  pinCode: "",
};

const AddressesTab = ({ profile }) => {
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [deliveryAddress, setDeliveryAddress] = useState(EMPTY_DELIVERY_ADDRESS);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingAddressId, setDeletingAddressId] = useState(null);

  const requestAddresses = useCallback(async () => {
    const { data } = await api.get("/auth/me/addresses");
    if (!Array.isArray(data?.addresses)) {
      throw new Error("The saved addresses response was invalid.");
    }
    return data.addresses;
  }, []);

  useEffect(() => {
    let active = true;
    requestAddresses()
      .then((addresses) => {
        if (active) {
          setSavedAddresses(addresses);
          setLoadError("");
        }
      })
      .catch((error) => {
        console.error("Could not load saved addresses:", error);
        if (active) {
          setLoadError(error.response?.data?.message || error.message || "Could not load your saved addresses.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [requestAddresses]);

  const updateDeliveryAddress = (field, value) => {
    setDeliveryAddress((current) => ({ ...current, [field]: value }));
  };

  const openAddressModal = () => {
    setEditingAddressId(null);
    setDeliveryAddress({
      ...EMPTY_DELIVERY_ADDRESS,
      name: profile.name || "",
      email: profile.email || "",
      phone: profile.phone || "",
    });
    setAddressModalOpen(true);
  };

  const openEditAddressModal = (address) => {
    setEditingAddressId(address.id);
    setDeliveryAddress({
      name: address.name,
      email: address.email,
      phone: address.phone,
      street: address.street,
      city: address.city,
      state: address.state,
      country: address.country,
      pinCode: address.pinCode,
    });
    setAddressModalOpen(true);
  };

  const saveAddress = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = editingAddressId
        ? await api.put(`/auth/me/addresses/${encodeURIComponent(editingAddressId)}`, deliveryAddress)
        : await api.post("/auth/me/addresses", deliveryAddress);
      if (!Array.isArray(response.data?.addresses)) {
        throw new Error("The saved addresses response was invalid.");
      }
      setSavedAddresses(response.data.addresses);
      toast.success(response.data.message || (editingAddressId ? "Address updated." : "Address saved."));
      setAddressModalOpen(false);
      setEditingAddressId(null);
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not save this address.");
    } finally {
      setSaving(false);
    }
  };

  const deleteAddress = async () => {
    if (!addressToDelete) return;
    setDeletingAddressId(addressToDelete.id);
    try {
      const { data } = await api.delete(`/auth/me/addresses/${encodeURIComponent(addressToDelete.id)}`);
      if (!Array.isArray(data?.addresses)) {
        throw new Error("The saved addresses response was invalid.");
      }
      setSavedAddresses(data.addresses);
      setAddressToDelete(null);
      toast.success(data.message || "Address deleted.");
    } catch (error) {
      toast.error(error.response?.data?.message || error.message || "Could not delete this address.");
    } finally {
      setDeletingAddressId(null);
    }
  };

  const retryAddresses = async () => {
    setLoading(true);
    setLoadError("");
    try {
      setSavedAddresses(await requestAddresses());
    } catch (error) {
      console.error("Could not load saved addresses:", error);
      setLoadError(error.response?.data?.message || error.message || "Could not load your saved addresses.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <div className="p-5 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#f0dfd4] pb-5">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Delivery details</p>
            <h3 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Saved addresses</h3>
            <p className="mt-1 text-sm text-[var(--brand-muted)]">Manage your delivery addresses.</p>
          </div>
          <button type="button" onClick={openAddressModal} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 text-sm font-bold text-white shadow-sm transition hover:shadow-md">
            <Plus size={17} /> Add Address
          </button>
        </div>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {loading && (
            <div className="grid gap-4 md:col-span-2 md:grid-cols-2" role="status" aria-label="Loading saved addresses">
              {[0, 1].map((item) => (
                <article key={item} aria-hidden="true" className="rounded-2xl border border-[#edcbb9] bg-white p-5 shadow-sm">
                  <div className="flex items-center gap-3">
                    <SkeletonBlock className="h-9 w-9 rounded-full" />
                    <SkeletonBlock className="h-4 w-2/5" />
                  </div>
                  <SkeletonBlock className="mt-4 h-4 w-full" />
                  <SkeletonBlock className="mt-2 h-4 w-4/5" />
                  <div className="mt-4 flex justify-between">
                    <SkeletonBlock className="h-3 w-1/3" />
                    <SkeletonBlock className="h-8 w-20 rounded-lg" />
                  </div>
                </article>
              ))}
            </div>
          )}
          {!loading && loadError && (
            <div className="rounded-xl border border-red-200 bg-white px-5 py-8 text-center md:col-span-2" role="alert">
              <p className="text-sm font-semibold text-red-700">{loadError}</p>
              <button type="button" onClick={retryAddresses} className="mt-3 rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-white">
                Try again
              </button>
            </div>
          )}
          {!loading && !loadError && savedAddresses.length === 0 && (
            <p className="rounded-xl border border-dashed border-[#edcbb9] bg-white px-5 py-8 text-center text-sm text-[var(--brand-muted)] md:col-span-2">
              No saved addresses yet. Add an address to see it here.
            </p>
          )}
          {!loading && !loadError && savedAddresses.map((address) => (
            <article key={address.id} className="rounded-2xl border border-[#edcbb9] bg-white p-5 shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#f8e9df] text-[var(--brand-primary)]"><MapPin size={17} /></span>
                  <h4 className="font-bold text-[var(--brand-primary-dark)]">{address.name}</h4>
                </div>
                <div className="flex items-center gap-1.5">
                  {address.isDefault && <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-emerald-700">Default</span>}
                </div>
              </div>
              <p className="mt-3 text-sm leading-6 text-[var(--brand-text)]">
                {address.street}, {address.city}, {address.state}, {address.country} - {address.pinCode}
              </p>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
                <p className="min-w-0 flex-1 text-xs text-[var(--brand-muted)]">{address.phone} <span className="px-1">·</span> {address.email}</p>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => openEditAddressModal(address)}
                    aria-label={`Edit address for ${address.name}`}
                    title="Edit address"
                    className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--brand-primary)] text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)]"
                  >
                    <Pencil size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => setAddressToDelete(address)}
                    aria-label={`Delete address for ${address.name}`}
                    title="Delete address"
                    className="flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--brand-primary)]/20 bg-[var(--brand-primary)]/5 text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)]/10"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {addressModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form onSubmit={saveAddress} role="dialog" aria-modal="true" aria-labelledby="add-address-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#edcbb9] bg-[#fffdfb] shadow-2xl">
            <div className="flex items-start justify-between gap-4 border-b border-[#f0dfd4] px-5 py-4 sm:px-7">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Delivery details</p>
                <h2 id="add-address-title" className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">{editingAddressId ? "Edit Address" : "Add New Address"}</h2>
                <p className="mt-1 text-sm text-[var(--brand-muted)]">Enter the address for your orders.</p>
              </div>
              <button type="button" onClick={() => setAddressModalOpen(false)} aria-label="Close address form" className="rounded-full p-2 text-[var(--brand-muted)] transition hover:bg-[#f8e9df] hover:text-[var(--brand-primary)]">
                <X size={20} />
              </button>
            </div>
            <div className="grid gap-x-5 gap-y-4 p-5 sm:grid-cols-2 sm:p-7">
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Full name *
                <input className={profileInputClass} value={deliveryAddress.name} onChange={(event) => updateDeliveryAddress("name", event.target.value)} autoComplete="name" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Email address *
                <input className={profileInputClass} type="email" value={deliveryAddress.email} onChange={(event) => updateDeliveryAddress("email", event.target.value)} autoComplete="email" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Phone number *
                <input className={profileInputClass} type="tel" value={deliveryAddress.phone} onChange={(event) => updateDeliveryAddress("phone", event.target.value)} autoComplete="tel" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Street address *
                <input className={profileInputClass} value={deliveryAddress.street} onChange={(event) => updateDeliveryAddress("street", event.target.value)} autoComplete="street-address" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                City *
                <input className={profileInputClass} value={deliveryAddress.city} onChange={(event) => updateDeliveryAddress("city", event.target.value)} autoComplete="address-level2" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                State *
                <CustomSelect className={profileInputClass} value={deliveryAddress.state} onChange={(event) => updateDeliveryAddress("state", event.target.value)} autoComplete="address-level1" required>
                  <option value="">Select State</option>
                  {["Andhra Pradesh", "Karnataka", "Kerala", "Maharashtra", "Tamil Nadu", "Telangana", "Other"].map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </CustomSelect>
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Country *
                <CustomSelect className={profileInputClass} value={deliveryAddress.country} onChange={(event) => updateDeliveryAddress("country", event.target.value)} autoComplete="country-name" required>
                  <option value="India">India</option>
                </CustomSelect>
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                PIN code *
                <input className={profileInputClass} inputMode="numeric" autoComplete="postal-code" value={deliveryAddress.pinCode} onChange={(event) => updateDeliveryAddress("pinCode", event.target.value)} maxLength={6} pattern="[0-9]{6}" required />
              </label>
            </div>
            <div className="flex justify-end gap-3 border-t border-[#f0dfd4] px-5 py-4 sm:px-7">
              <button type="button" onClick={() => setAddressModalOpen(false)} disabled={saving} className="min-h-11 rounded-xl border border-[#e8cbbd] px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[#fff4ea] disabled:opacity-60">Cancel</button>
              <button type="submit" disabled={saving} className="min-h-11 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 text-sm font-bold text-white shadow-sm disabled:cursor-wait disabled:opacity-60">{saving ? "Saving…" : editingAddressId ? "Save Changes" : "Save Address"}</button>
            </div>
          </form>
        </div>
      )}

      {addressToDelete && (
        <div className="fixed inset-0 z-[130] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm">
          <section role="alertdialog" aria-modal="true" aria-labelledby="delete-address-title" aria-describedby="delete-address-description" className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--brand-primary)]/15 bg-white shadow-2xl">
            <div className="flex items-start gap-4 bg-gradient-to-br from-[var(--brand-primary)]/10 to-white px-6 py-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                <AlertTriangle size={23} />
              </span>
              <div>
                <h2 id="delete-address-title" className="text-lg font-extrabold text-[var(--brand-primary-dark)]">Delete this address?</h2>
                <p id="delete-address-description" className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
                  The saved address for <strong>{addressToDelete.name}</strong> will be permanently deleted. This can’t be undone.
                </p>
              </div>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-[var(--brand-primary)]/10 bg-white px-6 py-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setAddressToDelete(null)} disabled={deletingAddressId != null} className="min-h-11 rounded-xl border border-[var(--brand-primary)]/25 px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)]/5 disabled:opacity-60">
                Keep Address
              </button>
              <button type="button" onClick={deleteAddress} disabled={deletingAddressId != null} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-wait disabled:opacity-60">
                <Trash2 size={16} /> {deletingAddressId != null ? "Deleting…" : "Delete Address"}
              </button>
            </div>
          </section>
        </div>
      )}
    </>
  );
};

export default AddressesTab;
