import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, MapPin, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../../api";
import {
  profileGlassCardClass,
  profileInputClass,
  profileModalCloseBtnClass,
  profileModalShellClass,
  profileRoyalHeaderClass,
  profileSubHeaderClass,
} from "./profileStyles";
import { FiligreeDivider, RoyalHeaderBadge, RoyalHeaderSwoop } from "./ProfileThemeElements";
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

  useEffect(() => {
    if (!addressModalOpen && !addressToDelete) return undefined;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (addressToDelete && deletingAddressId == null) {
        setAddressToDelete(null);
      } else if (addressModalOpen && !saving) {
        setAddressModalOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [addressModalOpen, addressToDelete, deletingAddressId, saving]);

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
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="inline-flex items-center rounded-full border border-[#e3ba5a]/80 bg-gradient-to-r from-[#fef2c7] via-[#fae39a] to-[#f8db84] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.12em] text-[#470a30]">
              Delivery details
            </p>
            <h3 className="mt-1.5 font-serif text-2xl font-bold text-[#4a0b33]">Saved addresses</h3>
            <p className="mt-0.5 text-[13px] text-[#6f4f58]">Manage your delivery addresses.</p>
          </div>
          <button
            type="button"
            onClick={openAddressModal}
            className="luxury-card-btn-gold inline-flex min-h-11 items-center gap-2 rounded-full px-5 text-[13px] font-bold text-[#3d0728] transition hover:-translate-y-0.5"
          >
            <Plus size={17} strokeWidth={2.4} />
            Add Address
          </button>
        </div>

        <FiligreeDivider className="my-5" />

        <div className="grid gap-4 md:grid-cols-2">
          {loading && (
            <div className="grid gap-4 md:col-span-2 md:grid-cols-2" role="status" aria-label="Loading saved addresses">
              {[0, 1].map((item) => (
                <article key={item} aria-hidden="true" className={profileGlassCardClass}>
                  <div className="flex items-center gap-3 bg-[#f4e4cb]/70 px-4 py-3">
                    <SkeletonBlock className="h-7 w-7 rounded-full" />
                    <SkeletonBlock className="h-4 w-2/5" />
                  </div>
                  <div className="p-4">
                    <SkeletonBlock className="h-4 w-full" />
                    <SkeletonBlock className="mt-2 h-4 w-4/5" />
                    <div className="mt-4 flex justify-between">
                      <SkeletonBlock className="h-3 w-1/3" />
                      <SkeletonBlock className="h-8 w-20 rounded-full" />
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}

          {!loading && loadError && (
            <div className={`${profileGlassCardClass} px-5 py-8 text-center md:col-span-2`} role="alert">
              <p className="text-sm font-semibold text-[#9b2c2c]">{loadError}</p>
              <button
                type="button"
                onClick={retryAddresses}
                className="luxury-card-btn-light mt-4 inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-bold text-[#4a0b33]"
              >
                <RefreshCw size={14} aria-hidden="true" />
                Try again
              </button>
            </div>
          )}

          {!loading && !loadError && savedAddresses.length === 0 && (
            <div className="rounded-[18px] border-[1.5px] border-dashed border-[#d9ae57] bg-gradient-to-b from-[#fffdf9]/85 to-[#faefe0]/75 px-6 py-10 text-center backdrop-blur-md md:col-span-2">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border border-[#e2b85b] bg-gradient-to-b from-[#6e164c] to-[#460830] text-[#f7da8a] shadow-md">
                <MapPin size={20} aria-hidden="true" />
              </span>
              <p className="mt-3 font-serif text-[17px] font-bold text-[#4a0b33]">No saved addresses yet</p>
              <p className="mt-1 text-[13px] text-[#6f4f58]">Add an address to enjoy faster checkout.</p>
            </div>
          )}

          {!loading && !loadError && savedAddresses.map((address) => (
            <article
              key={address.id}
              className={`${profileGlassCardClass} flex flex-col transition duration-200 hover:-translate-y-0.5 hover:border-[#c99635] hover:shadow-[0_14px_28px_-12px_rgba(74,15,53,0.22)]`}
            >
              <div className={`${profileSubHeaderClass} justify-between`}>
                <div className="flex min-w-0 items-center gap-2.5">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[#f3d17a]/70 bg-[#fffaf0]/12 text-[#f7da8a]">
                    <MapPin size={13} strokeWidth={2.2} aria-hidden="true" />
                  </span>
                  <h4 className="truncate font-serif text-[15.5px] font-bold text-[#fff9f0]">{address.name}</h4>
                </div>
                {address.isDefault && (
                  <span className="shrink-0 rounded-full border border-[#f3d17a]/70 bg-gradient-to-r from-[#fef2c7] to-[#f8db84] px-2.5 py-0.5 text-[10px] font-bold text-[#470a30]">
                    Default
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
                <p className="text-[13.5px] leading-6 text-[#3d2532]">
                  {address.street}, {address.city}, {address.state}, {address.country} - {address.pinCode}
                </p>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e2c9a6]/80 pt-3">
                  <p className="min-w-0 flex-1 text-[12px] font-medium text-[#6f4f58]">
                    {address.phone} <span className="px-1 text-[#c99021]">·</span> {address.email}
                  </p>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => openEditAddressModal(address)}
                      aria-label={`Edit address for ${address.name}`}
                      title="Edit address"
                      className="luxury-card-btn flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:-translate-y-0.5"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setAddressToDelete(address)}
                      aria-label={`Delete address for ${address.name}`}
                      title="Delete address"
                      className="luxury-card-btn-light flex h-9 w-9 items-center justify-center rounded-full text-[#6b1048] transition hover:-translate-y-0.5"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>

      {addressModalOpen && createPortal(
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-[#2a061c]/55 p-3 backdrop-blur-[4px] sm:p-5"
          onClick={(event) => {
            if (event.target === event.currentTarget && !saving) setAddressModalOpen(false);
          }}
        >
          <form
            onSubmit={saveAddress}
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-address-title"
            className={`${profileModalShellClass} flex max-h-[92vh] w-full max-w-2xl flex-col`}
          >
            <header className={`${profileRoyalHeaderClass} flex shrink-0 items-center justify-between gap-4 px-5 py-3.5 sm:px-6`}>
              <RoyalHeaderSwoop />
              <div className="relative z-10 flex min-w-0 items-center gap-3">
                <RoyalHeaderBadge icon={MapPin} size={17} />
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#f5dfb2]">Delivery details</p>
                  <h2 id="add-address-title" className="font-serif text-[19px] font-bold leading-tight text-[#fff9f0] sm:text-[21px]">
                    {editingAddressId ? "Edit Address" : "Add New Address"}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAddressModalOpen(false)}
                disabled={saving}
                aria-label="Close address form"
                className={profileModalCloseBtnClass}
              >
                <X size={15} strokeWidth={2.5} />
              </button>
            </header>

            <div className="overflow-y-auto p-5 sm:p-7">
              <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                <label className="block text-[12.5px] font-bold text-[#3a0a29]">
                  Full name <span className="text-[#b91c1c]">*</span>
                  <input className={profileInputClass} value={deliveryAddress.name} onChange={(event) => updateDeliveryAddress("name", event.target.value)} autoComplete="name" required />
                </label>
                <label className="block text-[12.5px] font-bold text-[#3a0a29]">
                  Email address <span className="text-[#b91c1c]">*</span>
                  <input className={profileInputClass} type="email" value={deliveryAddress.email} onChange={(event) => updateDeliveryAddress("email", event.target.value)} autoComplete="email" required />
                </label>
                <label className="block text-[12.5px] font-bold text-[#3a0a29]">
                  Phone number <span className="text-[#b91c1c]">*</span>
                  <input className={profileInputClass} type="tel" value={deliveryAddress.phone} onChange={(event) => updateDeliveryAddress("phone", event.target.value)} autoComplete="tel" required />
                </label>
                <label className="block text-[12.5px] font-bold text-[#3a0a29]">
                  Street address <span className="text-[#b91c1c]">*</span>
                  <input className={profileInputClass} value={deliveryAddress.street} onChange={(event) => updateDeliveryAddress("street", event.target.value)} autoComplete="street-address" required />
                </label>
                <label className="block text-[12.5px] font-bold text-[#3a0a29]">
                  City <span className="text-[#b91c1c]">*</span>
                  <input className={profileInputClass} value={deliveryAddress.city} onChange={(event) => updateDeliveryAddress("city", event.target.value)} autoComplete="address-level2" required />
                </label>
                <label className="block text-[12.5px] font-bold text-[#3a0a29]">
                  State <span className="text-[#b91c1c]">*</span>
                  <CustomSelect className={profileInputClass} value={deliveryAddress.state} onChange={(event) => updateDeliveryAddress("state", event.target.value)} autoComplete="address-level1" required>
                    <option value="">Select State</option>
                    {["Andhra Pradesh", "Karnataka", "Kerala", "Maharashtra", "Tamil Nadu", "Telangana", "Other"].map((state) => (
                      <option key={state} value={state}>{state}</option>
                    ))}
                  </CustomSelect>
                </label>
                <label className="block text-[12.5px] font-bold text-[#3a0a29]">
                  Country <span className="text-[#b91c1c]">*</span>
                  <CustomSelect className={profileInputClass} value={deliveryAddress.country} onChange={(event) => updateDeliveryAddress("country", event.target.value)} autoComplete="country-name" required>
                    <option value="India">India</option>
                  </CustomSelect>
                </label>
                <label className="block text-[12.5px] font-bold text-[#3a0a29]">
                  PIN code <span className="text-[#b91c1c]">*</span>
                  <input className={profileInputClass} inputMode="numeric" autoComplete="postal-code" value={deliveryAddress.pinCode} onChange={(event) => updateDeliveryAddress("pinCode", event.target.value)} maxLength={6} pattern="[0-9]{6}" required />
                </label>
              </div>

              <FiligreeDivider className="my-5" />

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setAddressModalOpen(false)}
                  disabled={saving}
                  className="luxury-card-btn-light min-h-[44px] rounded-full px-6 text-[13px] font-bold text-[#4a0b33] transition hover:-translate-y-0.5 disabled:opacity-60"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="luxury-card-btn min-h-[44px] rounded-full px-7 text-[13px] font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
                >
                  {saving ? "Saving…" : editingAddressId ? "Save Changes" : "Save Address"}
                </button>
              </div>
            </div>
          </form>
        </div>,
        document.body,
      )}

      {addressToDelete && createPortal(
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-[#2a061c]/55 p-4 backdrop-blur-[4px]"
          onClick={(event) => {
            if (event.target === event.currentTarget && deletingAddressId == null) setAddressToDelete(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-address-title"
            aria-describedby="delete-address-description"
            className={`${profileModalShellClass} w-full max-w-md`}
          >
            <header className={`${profileRoyalHeaderClass} flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6`}>
              <RoyalHeaderSwoop />
              <div className="relative z-10 flex items-center gap-3">
                <RoyalHeaderBadge icon={AlertTriangle} size={17} />
                <h2 id="delete-address-title" className="font-serif text-[18px] font-bold text-[#fff9f0]">
                  Delete Address
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close delete confirmation"
                disabled={deletingAddressId != null}
                onClick={() => setAddressToDelete(null)}
                className={profileModalCloseBtnClass}
              >
                <X size={15} strokeWidth={2.5} />
              </button>
            </header>

            <div className="p-5 sm:p-6">
              <p className="font-serif text-[17px] font-bold text-[#4a0b33]">
                Delete this address?
              </p>
              <p id="delete-address-description" className="mt-2 text-[13.5px] leading-6 text-[#6f4f58]">
                The saved address for <strong className="text-[#3a0a29]">{addressToDelete.name}</strong> will be permanently deleted. This can’t be undone.
              </p>
              <FiligreeDivider className="my-5" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setAddressToDelete(null)}
                  disabled={deletingAddressId != null}
                  className="luxury-card-btn-light min-h-[44px] rounded-full px-5 text-[13px] font-bold text-[#4a0b33] transition hover:-translate-y-0.5 disabled:opacity-60"
                >
                  Keep Address
                </button>
                <button
                  type="button"
                  onClick={deleteAddress}
                  disabled={deletingAddressId != null}
                  className="luxury-card-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 text-[13px] font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
                >
                  <Trash2 size={15} />
                  {deletingAddressId != null ? "Deleting…" : "Delete Address"}
                </button>
              </div>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </>
  );
};

export default AddressesTab;
