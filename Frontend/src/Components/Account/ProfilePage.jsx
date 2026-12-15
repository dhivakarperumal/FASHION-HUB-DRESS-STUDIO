import { useCallback, useContext, useEffect, useRef, useState } from "react";
import { AlertTriangle, ArrowRight, Box, CalendarDays, Camera, Check, Clock3, CircleX, CreditCard, Eye, EyeOff, KeyRound, LogOut, Mail, MapPin, Pencil, Phone, Plus, ShoppingBag, Trash2, Truck, UserRound, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import { resolveBackendImageUrl } from "../Home/productDisplay";

const EMPTY_PROFILE = {
  username: "",
  name: "",
  email: "",
  phone: "",
  address: "",
  profile_image: "",
};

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

const MOCK_ORDERS = [
  {
    id: "ORD12345",
    date: "14 Apr 2025",
    status: "Delivered",
    itemName: "Royal Rose Lehenga",
    itemCount: 1,
    total: 12999,
    image: "/uploads/products/37307045-131b-417c-9d1b-ded576c0452e.png",
  },
  {
    id: "ORD12346",
    date: "10 Apr 2025",
    status: "Shipped",
    itemName: "Midnight Silk Saree",
    itemCount: 1,
    total: 8499,
    image: "/uploads/products/385fb199-1c8f-4507-9500-66fc23804d67.png",
  },
  {
    id: "ORD12347",
    date: "05 Apr 2025",
    status: "Processing",
    itemName: "Champagne Party Gown",
    itemCount: 1,
    total: 10499,
    image: "/uploads/products/45dc729d-43ad-4551-b09e-8b794ec68584.png",
  },
  {
    id: "ORD12348",
    date: "28 Mar 2025",
    status: "Cancelled",
    itemName: "Ivory Embroidered Kurti",
    itemCount: 1,
    total: 7999,
    image: "/uploads/products/5d352480-ce93-4410-9d5b-ec71c6fef928.png",
  },
];

const ORDER_STATUS_STYLES = {
  Delivered: { Icon: Box, className: "bg-emerald-50 text-emerald-700" },
  Shipped: { Icon: Truck, className: "bg-blue-50 text-blue-700" },
  Processing: { Icon: Clock3, className: "bg-amber-50 text-amber-700" },
  Cancelled: { Icon: CircleX, className: "bg-rose-50 text-rose-700" },
};

const ProfilePage = () => {
  const { user, login, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const photoInput = useRef(null);
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [deliveryAddress, setDeliveryAddress] = useState(EMPTY_DELIVERY_ADDRESS);
  const [savedAddresses, setSavedAddresses] = useState([
    {
      id: "mock-address-1",
      name: "Thenuga R",
      email: "thenuga.r@gmail.com",
      phone: "9876543210",
      street: "12, Park Road",
      city: "Erode",
      state: "Tamil Nadu",
      country: "India",
      pinCode: "638003",
      isDefault: true,
    },
  ]);
  const [addressModalOpen, setAddressModalOpen] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState(null);
  const [addressToDelete, setAddressToDelete] = useState(null);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("profile");
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [passwords, setPasswords] = useState({ current: "", next: "", confirm: "" });
  const [visiblePasswords, setVisiblePasswords] = useState({ current: false, next: false, confirm: false });
  const [changingPassword, setChangingPassword] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setProfile({ ...EMPTY_PROFILE, ...data.user });
      setDeliveryAddress((current) => ({
        ...current,
        name: data.user?.name || "",
        email: data.user?.email || "",
        phone: data.user?.phone || "",
      }));
      setLoadError("");
    } catch (error) {
      setLoadError(error.response?.data?.message || "Unable to load your profile.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProfile();
  }, [loadProfile]);

  const updateField = (field, value) => {
    setProfile((current) => ({ ...current, [field]: value }));
  };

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

  const saveMockAddress = (event) => {
    event.preventDefault();
    if (editingAddressId) {
      setSavedAddresses((current) => current.map((address) => (
        address.id === editingAddressId
          ? { ...address, ...deliveryAddress }
          : address
      )));
      toast.success("Address updated for this session.");
    } else {
      setSavedAddresses((current) => [
        ...current,
        { ...deliveryAddress, id: `mock-address-${Date.now()}`, isDefault: false },
      ]);
      toast.success("Address added for this session.");
    }
    setAddressModalOpen(false);
    setEditingAddressId(null);
  };

  const deleteMockAddress = () => {
    if (!addressToDelete) return;
    setSavedAddresses((current) => {
      const remaining = current.filter((address) => address.id !== addressToDelete.id);
      if (remaining.length && !remaining.some((address) => address.isDefault)) {
        remaining[0] = { ...remaining[0], isDefault: true };
      }
      return remaining;
    });
    setAddressToDelete(null);
    toast.success("Address removed from this session.");
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const { data } = await api.put("/auth/me", {
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        address: profile.address,
      });
      setProfile((current) => ({ ...current, ...data.user }));
      const token = localStorage.getItem("token");
      if (token) login({ ...user, ...data.user }, token);
      toast.success("Profile saved.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to save your profile.");
    } finally {
      setSaving(false);
    }
  };

  const uploadPhoto = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      toast.error("Choose a JPG, PNG, or WEBP image.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Profile photos must be 2 MB or smaller.");
      return;
    }

    const formData = new FormData();
    formData.append("image", file);
    setUploadingPhoto(true);
    try {
      const { data } = await api.post("/auth/me/photo", formData);
      setProfile((current) => ({ ...current, ...data.user }));
      const token = localStorage.getItem("token");
      if (token) login({ ...user, ...data.user }, token);
      toast.success("Profile photo updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to upload your photo.");
    } finally {
      setUploadingPhoto(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    if (passwords.next.length < 8) {
      toast.error("New password must be at least 8 characters.");
      return;
    }
    if (passwords.next !== passwords.confirm) {
      toast.error("The new passwords do not match.");
      return;
    }

    setChangingPassword(true);
    try {
      await api.put("/auth/me/password", {
        currentPassword: passwords.current,
        newPassword: passwords.next,
      });
      setPasswords({ current: "", next: "", confirm: "" });
      toast.success("Password updated.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to update your password.");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const retryProfileLoad = () => {
    setLoading(true);
    setLoadError("");
    void loadProfile();
  };

  const displayName = profile.name || profile.username || "My Account";
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const inputClass = "mt-2 min-h-12 w-full rounded-xl border border-[#e8cbbd] bg-white/70 px-4 text-sm text-[var(--brand-text)] outline-none transition focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10";
  const sideNav = [
    ["profile", UserRound, "My Profile"],
    ["orders", ShoppingBag, "My Orders"],
    ["address", MapPin, "My Addresses"],
    ["password", KeyRound, "Change Password"],
  ];
  const selectedOrderStatus = selectedOrder ? ORDER_STATUS_STYLES[selectedOrder.status] : null;
  const SelectedOrderStatusIcon = selectedOrderStatus?.Icon;
  const selectedDeliveryAddress = savedAddresses.find((address) => address.isDefault) || savedAddresses[0];
  const trackingSteps = ["Order Placed", "Packing", "Shipping", "Out for Delivery", "Delivered"];
  const selectedTrackingStep = selectedOrder
    ? ({ Delivered: 5, Shipped: 3, Processing: 2, Cancelled: 1 }[selectedOrder.status] || 1)
    : 0;
  const orderSubtotal = selectedOrder ? Math.round((selectedOrder.total / 1.03) * 100) / 100 : 0;
  const orderTax = selectedOrder ? Math.round((selectedOrder.total - orderSubtotal) * 100) / 100 : 0;

  return (
    <main className="min-h-screen bg-[var(--brand-background)] pb-10">
      <PageHeader title="My Account" />
      <PageContainer className="py-6 sm:py-8">
        {loading ? (
          <div className="flex min-h-72 items-center justify-center gap-3 text-sm font-semibold text-[var(--brand-muted)]" role="status">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--brand-primary)] border-t-transparent" />
            Loading your account…
          </div>
        ) : loadError ? (
          <section className="rounded-2xl border border-[var(--brand-danger)] bg-white p-6 text-center shadow-sm" role="alert">
            <p className="font-semibold text-[var(--brand-danger)]">{loadError}</p>
            <button type="button" onClick={retryProfileLoad} className="mt-4 rounded-lg bg-[var(--brand-primary)] px-4 py-2 text-sm font-bold text-white">
              Try again
            </button>
          </section>
        ) : (
          <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
            <aside className="overflow-hidden rounded-2xl border border-[#edcbb9] bg-[#fffaf6] shadow-[0_8px_24px_rgba(74,15,53,0.08)] lg:sticky lg:top-28 lg:self-start">
              <div className="bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-4 text-center text-white">
                <h2 className="truncate font-serif text-xl font-bold">{displayName}</h2>
                <p className="mt-1 truncate text-sm text-white/80">{profile.email}</p>
              </div>
              <nav aria-label="Account sections" className="space-y-2 p-3">
                {sideNav.map(([id, Icon, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setActiveSection(id)}
                    aria-current={activeSection === id ? "page" : undefined}
                    className={`flex min-h-12 w-full items-center gap-3 rounded-xl px-4 text-left text-sm font-semibold transition ${
                      activeSection === id
                        ? "bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-white shadow-sm"
                        : "text-[var(--brand-primary-dark)] hover:bg-[#f8e9df]"
                    }`}
                  >
                    <Icon size={18} />
                    {label}
                  </button>
                ))}
                <button type="button" onClick={() => setLogoutConfirmOpen(true)} className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-pink-200 bg-pink-50 px-4 text-sm font-semibold text-[var(--brand-primary)] transition hover:bg-pink-100">
                  <LogOut size={18} /> Logout
                </button>
              </nav>
            </aside>

            <section className={`w-full overflow-hidden rounded-2xl border border-[#edcbb9] bg-[#fffdfb] shadow-[0_8px_24px_rgba(74,15,53,0.08)] ${activeSection === "password" ? "max-w-xl" : ""}`}>
              <div className="flex items-center gap-3 bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-4 text-white sm:px-7">
                {activeSection === "password" ? <KeyRound size={22} /> : activeSection === "address" ? <MapPin size={22} /> : activeSection === "orders" ? <ShoppingBag size={22} /> : <UserRound size={22} />}
                <h2 className="font-serif text-xl font-bold">
                  {activeSection === "password" ? "Change Password" : activeSection === "address" ? "My Addresses" : activeSection === "orders" ? "My Orders" : "Profile Information"}
                </h2>
              </div>

              {activeSection === "password" ? (
                <form onSubmit={changePassword} className="space-y-5 p-5 sm:p-8">
                  {[
                    ["current", "Current Password", "current-password"],
                    ["next", "New Password", "new-password"],
                    ["confirm", "Confirm New Password", "new-password"],
                  ].map(([field, label, autoComplete]) => (
                    <label key={field} className="block text-sm font-bold text-[var(--brand-primary-dark)]">
                      {label}
                      <span className="relative block">
                        <input
                          className={`${inputClass} pr-12`}
                          type={visiblePasswords[field] ? "text" : "password"}
                          autoComplete={autoComplete}
                          value={passwords[field]}
                          onChange={(event) => setPasswords((current) => ({ ...current, [field]: event.target.value }))}
                          required
                        />
                        <button
                          type="button"
                          aria-label={`${visiblePasswords[field] ? "Hide" : "Show"} ${label.toLowerCase()}`}
                          onClick={() => setVisiblePasswords((current) => ({ ...current, [field]: !current[field] }))}
                          className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[var(--brand-muted)] transition hover:bg-[var(--brand-primary)]/10 hover:text-[var(--brand-primary)]"
                        >
                          {visiblePasswords[field] ? <EyeOff size={17} /> : <Eye size={17} />}
                        </button>
                      </span>
                    </label>
                  ))}
                  <div className="flex justify-end border-t border-[#f0dfd4] pt-5">
                    <button type="submit" disabled={changingPassword} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 text-sm font-bold text-white shadow-md disabled:opacity-60">
                      <Check size={17} /> {changingPassword ? "Saving…" : "Update Password"}
                    </button>
                  </div>
                </form>
              ) : activeSection === "orders" ? (
                <div className="p-5 sm:p-7">
                  <div className="mb-5 border-b border-[#f0dfd4] pb-5">
                    <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-primary)]">Order history</p>
                    <h3 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Track and manage your orders</h3>
                  </div>
                  <div className="grid gap-4 xl:grid-cols-2">
                    {MOCK_ORDERS.map((order) => {
                      const status = ORDER_STATUS_STYLES[order.status];
                      const StatusIcon = status.Icon;
                      return (
                        <article key={order.id} className="flex min-w-0 flex-col gap-4 rounded-2xl border border-[#f0dfd4] bg-white p-3.5 shadow-[0_5px_16px_rgba(74,15,53,0.06)] sm:flex-row sm:items-center sm:p-4">
                          <img
                            src={resolveBackendImageUrl(order.image)}
                            alt={order.itemName}
                            className="h-36 w-full shrink-0 rounded-xl bg-[#f9eee5] object-cover sm:h-32 sm:w-28"
                          />
                          <div className="min-w-0 flex-1">
                            <h3 className="truncate font-serif text-lg font-bold text-[var(--brand-primary-dark)]">Order #{order.id}</h3>
                            <p className="mt-1 text-sm text-[var(--brand-muted)]">Placed on: {order.date}</p>
                            <span className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold ${status.className}`}>
                              <StatusIcon size={14} /> {order.status}
                            </span>
                            <p className="mt-3 truncate text-sm font-bold text-[var(--brand-primary-dark)]">
                              {order.itemCount} {order.itemCount === 1 ? "Item" : "Items"} <span className="px-1">·</span> ₹{order.total.toLocaleString("en-IN")}
                            </p>
                            <p className="mt-1 truncate text-xs text-[var(--brand-muted)]">{order.itemName}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(order)}
                            className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 rounded-full border border-[var(--brand-primary)]/50 px-4 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)] hover:text-white"
                          >
                            View Details <ArrowRight size={15} />
                          </button>
                        </article>
                      );
                    })}
                  </div>
                  <p className="mt-5 text-sm font-medium text-[var(--brand-muted)]">
                    Showing 1–{MOCK_ORDERS.length} of {MOCK_ORDERS.length} orders
                  </p>
                </div>
              ) : activeSection === "address" ? (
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
                    {savedAddresses.length === 0 && (
                      <p className="rounded-xl border border-dashed border-[#edcbb9] bg-white px-5 py-8 text-center text-sm text-[var(--brand-muted)] md:col-span-2">
                        No saved addresses yet. Add an address to see it here.
                      </p>
                    )}
                    {savedAddresses.map((address) => (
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
              ) : (
                <form onSubmit={saveProfile} className="p-5 sm:p-7">
                  <div className="grid gap-6 lg:grid-cols-[170px_minmax(0,1fr)]">
                    <div className="flex flex-col items-center gap-3">
                      <div className="flex h-40 w-40 items-center justify-center overflow-hidden rounded-2xl border border-[#e8cbbd] bg-[#f9eee5] text-4xl font-bold text-[var(--brand-primary)]">
                        {profile.profile_image
                          ? <img src={resolveBackendImageUrl(profile.profile_image)} alt={`${displayName}'s profile`} className="h-full w-full object-cover" />
                          : initials}
                      </div>
                      <input ref={photoInput} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={uploadPhoto} />
                      <button type="button" disabled={uploadingPhoto} onClick={() => photoInput.current?.click()} className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#e8cbbd] bg-[#fff4ea] px-4 text-xs font-bold text-[var(--brand-primary-dark)] transition hover:bg-[#f8e5d7] disabled:opacity-60">
                        <Camera size={15} /> {uploadingPhoto ? "Uploading…" : "Change Photo"}
                      </button>
                    </div>
                    <div className="grid content-start gap-x-6 gap-y-5 sm:grid-cols-2">
                      <label className="block text-sm font-bold text-[var(--brand-primary-dark)]">
                        Full Name <span className="text-red-600">*</span>
                        <input className={`${inputClass} pl-4`} value={profile.name || ""} onChange={(event) => updateField("name", event.target.value)} autoComplete="name" required minLength={2} />
                      </label>
                      <label className="block text-sm font-bold text-[var(--brand-primary-dark)]">
                        Email Address <span className="text-red-600">*</span>
                        <span className="relative block">
                          <Mail size={17} className="absolute left-4 top-[27px] text-[var(--brand-primary-dark)]" aria-hidden="true" />
                          <input className={`${inputClass} pl-11`} type="email" value={profile.email || ""} onChange={(event) => updateField("email", event.target.value)} autoComplete="email" required />
                        </span>
                      </label>
                      <label className="block text-sm font-bold text-[var(--brand-primary-dark)]">
                        Phone Number
                        <span className="relative block">
                          <Phone size={17} className="absolute left-4 top-[27px] text-[var(--brand-primary-dark)]" aria-hidden="true" />
                          <input className={`${inputClass} pl-11`} type="tel" value={profile.phone || ""} onChange={(event) => updateField("phone", event.target.value)} autoComplete="tel" />
                        </span>
                      </label>
                      <label className="block text-sm font-bold text-[var(--brand-primary-dark)]">
                        Username
                        <span className="relative block">
                          <UserRound size={17} className="absolute left-4 top-[27px] text-[var(--brand-primary-dark)]" aria-hidden="true" />
                          <input className={`${inputClass} bg-[#faf2ec] pl-11 text-[var(--brand-muted)]`} value={profile.username || ""} readOnly />
                        </span>
                      </label>
                    </div>
                  </div>
                  <div className="mt-6 flex justify-end border-t border-[#f0dfd4] pt-5">
                    <button type="submit" disabled={saving} className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 text-sm font-bold text-white shadow-md transition hover:shadow-lg disabled:opacity-60">
                      <Check size={17} /> {saving ? "Saving…" : "Save Changes"}
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}
      </PageContainer>
      {selectedOrder && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[var(--brand-primary-dark)]/55 p-3 backdrop-blur-sm sm:p-5">
          <section role="dialog" aria-modal="true" aria-labelledby="order-details-title" className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[var(--brand-gold)]/60 bg-[#fffaf7] shadow-[0_30px_90px_rgba(53,16,39,0.38)]">
            <header className="sticky top-0 z-10 flex items-center justify-between gap-4 bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[#8f176b] px-5 py-4 text-white sm:px-7">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/30 bg-white/15 text-white"><ShoppingBag size={21} /></span>
                <div className="min-w-0 border-l border-white/30 pl-4">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-white/75">Order #{selectedOrder.id}</p>
                  <h2 id="order-details-title" className="font-serif text-xl font-bold sm:text-2xl">Order Details</h2>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-2 sm:gap-4">
                <span className={`hidden items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-bold sm:inline-flex ${selectedOrderStatus.className}`}>
                  {SelectedOrderStatusIcon && <SelectedOrderStatusIcon size={14} />}
                  {selectedOrder.status}
                </span>
                <button type="button" onClick={() => setSelectedOrder(null)} aria-label="Close order details" className="rounded-full p-2 text-white/85 transition hover:bg-white/10 hover:text-white">
                  <X size={21} />
                </button>
              </div>
            </header>

            <div className="space-y-3 p-4 sm:space-y-4 sm:p-6">
              <section className="grid gap-3 rounded-xl border border-[#f2d9d4] bg-gradient-to-r from-[#fff1ed] to-[#fffaf7] p-4 sm:grid-cols-2">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[var(--brand-primary)] shadow-sm"><CalendarDays size={18} /></span>
                  <div><p className="text-xs text-[var(--brand-muted)]">Placed On</p><p className="text-sm font-bold text-[var(--brand-primary-dark)]">{selectedOrder.date}</p></div>
                </div>
                <div className="flex items-center gap-3 border-t border-[#edcbb9] pt-3 sm:border-l sm:border-t-0 sm:pl-5 sm:pt-0">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[var(--brand-primary)] shadow-sm"><CreditCard size={18} /></span>
                  <div><p className="text-xs text-[var(--brand-muted)]">Payment Method</p><p className="text-sm font-bold text-[var(--brand-primary-dark)]">Cash - Pending</p></div>
                </div>
              </section>

              <section className="rounded-xl border border-[#f2d9d4] bg-gradient-to-r from-[#fff5f2] to-[#fffaf7] p-4">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-serif text-base font-bold text-[var(--brand-primary-dark)]"><Truck size={19} /> Order Tracking</h3>
                  <span className="rounded-full bg-[var(--brand-primary)]/10 px-3 py-1 text-[10px] font-bold text-[var(--brand-primary-dark)]">Current: {selectedOrder.status}</span>
                </div>
                <div className="relative grid grid-cols-5">
                  <div className="absolute left-[10%] right-[10%] top-3.5 h-px bg-[var(--brand-primary)]/25" />
                  <div className="absolute left-[10%] top-3.5 h-px bg-[var(--brand-primary)]" style={{ width: `${(selectedTrackingStep - 1) * 20}%` }} />
                  {trackingSteps.map((step, index) => {
                    const complete = index < selectedTrackingStep;
                    const current = index === selectedTrackingStep - 1;
                    return (
                      <div key={step} className="relative z-[1] flex min-w-0 flex-col items-center text-center">
                        <span className={`flex h-7 w-7 items-center justify-center rounded-full border text-[11px] font-bold ${complete || current ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-white" : "border-[var(--brand-primary)]/45 bg-white text-[var(--brand-primary)]"}`}>
                          {index + 1}
                        </span>
                        <span className={`mt-2 px-0.5 text-[9px] font-semibold leading-3 sm:text-[11px] ${current ? "text-[var(--brand-primary-dark)]" : "text-[var(--brand-muted)]"}`}>{step}</span>
                        {current && <span className="mt-0.5 text-[9px] font-bold text-[var(--brand-primary)]">Current</span>}
                      </div>
                    );
                  })}
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><UserRound size={18} /> Customer Details</h3>
                  <dl className="space-y-1.5 text-xs">
                    <div className="grid grid-cols-[7rem_1fr] gap-2"><dt className="text-[var(--brand-muted)]">Full Name</dt><dd className="break-words font-medium text-[var(--brand-text)]">{profile.name || displayName}</dd></div>
                    <div className="grid grid-cols-[7rem_1fr] gap-2"><dt className="text-[var(--brand-muted)]">Email Address</dt><dd className="break-all font-medium text-[var(--brand-text)]">{profile.email || "Not provided"}</dd></div>
                    <div className="grid grid-cols-[7rem_1fr] gap-2"><dt className="text-[var(--brand-muted)]">Phone Number</dt><dd className="font-medium text-[var(--brand-text)]">{profile.phone || "Not provided"}</dd></div>
                  </dl>
                </section>
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><MapPin size={18} /> Delivery Address</h3>
                  {selectedDeliveryAddress ? (
                    <p className="text-xs leading-5 text-[var(--brand-text)]">
                      {selectedDeliveryAddress.street}, {selectedDeliveryAddress.city}, {selectedDeliveryAddress.state}, {selectedDeliveryAddress.pinCode}, {selectedDeliveryAddress.country}
                    </p>
                  ) : <p className="text-xs text-[var(--brand-muted)]">No delivery address is available.</p>}
                </section>
              </div>

              <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                <h3 className="mb-3 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><ShoppingBag size={18} /> Items ({selectedOrder.itemCount})</h3>
                <div className="flex items-center gap-3">
                  <img src={resolveBackendImageUrl(selectedOrder.image)} alt={selectedOrder.itemName} className="h-16 w-16 shrink-0 rounded-lg bg-[#f9eee5] object-cover" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--brand-primary-dark)]">{selectedOrder.itemName}</p>
                    <p className="mt-1 text-xs text-[var(--brand-primary)]">Qty: {selectedOrder.itemCount} <span className="px-1">·</span> ₹{orderSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })} each <span className="px-1">·</span> Standard</p>
                  </div>
                  <p className="shrink-0 text-sm font-extrabold text-[var(--brand-primary-dark)]">₹{orderSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</p>
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-2">
                <section className="min-h-24 rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-2 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><Truck size={18} /> Shipment Details</h3>
                  <p className="text-xs text-[var(--brand-primary)]">Tracking details will appear here when available.</p>
                </section>
                <section className="rounded-xl border border-[#f2d9d4] bg-white p-4">
                  <h3 className="mb-2 flex items-center gap-2 font-serif font-bold text-[var(--brand-primary-dark)]"><CreditCard size={18} /> Payment Summary</h3>
                  <dl className="space-y-1.5 text-xs">
                    <div className="flex justify-between gap-3"><dt className="text-[var(--brand-muted)]">Subtotal</dt><dd className="font-medium text-[var(--brand-text)]">₹{orderSubtotal.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-[var(--brand-muted)]">GST (3%)</dt><dd className="font-medium text-[var(--brand-text)]">₹{orderTax.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</dd></div>
                    <div className="flex justify-between gap-3 rounded-lg bg-[var(--brand-primary)]/10 px-2.5 py-2 font-bold text-[var(--brand-primary-dark)]"><dt>Order Total</dt><dd>₹{selectedOrder.total.toLocaleString("en-IN", { minimumFractionDigits: 2 })}</dd></div>
                  </dl>
                </section>
              </div>
            </div>
            <div className="flex justify-center border-t border-[#f0dfd4] px-5 py-4">
              <button type="button" onClick={() => setSelectedOrder(null)} className="min-h-11 rounded-xl bg-[var(--brand-primary)] px-8 font-serif text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)]">Close</button>
            </div>
          </section>
        </div>
      )}
      {addressModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
          <form onSubmit={saveMockAddress} role="dialog" aria-modal="true" aria-labelledby="add-address-title" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#edcbb9] bg-[#fffdfb] shadow-2xl">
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
                <input className={inputClass} value={deliveryAddress.name} onChange={(event) => updateDeliveryAddress("name", event.target.value)} autoComplete="name" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Email address *
                <input className={inputClass} type="email" value={deliveryAddress.email} onChange={(event) => updateDeliveryAddress("email", event.target.value)} autoComplete="email" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Phone number *
                <input className={inputClass} type="tel" value={deliveryAddress.phone} onChange={(event) => updateDeliveryAddress("phone", event.target.value)} autoComplete="tel" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Street address *
                <input className={inputClass} value={deliveryAddress.street} onChange={(event) => updateDeliveryAddress("street", event.target.value)} autoComplete="street-address" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                City *
                <input className={inputClass} value={deliveryAddress.city} onChange={(event) => updateDeliveryAddress("city", event.target.value)} autoComplete="address-level2" required />
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                State *
                <select className={inputClass} value={deliveryAddress.state} onChange={(event) => updateDeliveryAddress("state", event.target.value)} autoComplete="address-level1" required>
                  <option value="">Select State</option>
                  {["Andhra Pradesh", "Karnataka", "Kerala", "Maharashtra", "Tamil Nadu", "Telangana", "Other"].map((state) => (
                    <option key={state} value={state}>{state}</option>
                  ))}
                </select>
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Country *
                <select className={inputClass} value={deliveryAddress.country} onChange={(event) => updateDeliveryAddress("country", event.target.value)} autoComplete="country-name" required>
                  <option value="India">India</option>
                </select>
              </label>
              <label className="block text-xs font-bold text-[var(--brand-text)]">
                PIN code *
                <input className={inputClass} inputMode="numeric" autoComplete="postal-code" value={deliveryAddress.pinCode} onChange={(event) => updateDeliveryAddress("pinCode", event.target.value)} required />
              </label>
            </div>
            <div className="flex justify-end gap-3 border-t border-[#f0dfd4] px-5 py-4 sm:px-7">
              <button type="button" onClick={() => setAddressModalOpen(false)} className="min-h-11 rounded-xl border border-[#e8cbbd] px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[#fff4ea]">Cancel</button>
              <button type="submit" className="min-h-11 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 text-sm font-bold text-white shadow-sm">{editingAddressId ? "Save Changes" : "Save Address"}</button>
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
                  The address for <strong>{addressToDelete.name}</strong> will be removed from this session. This can’t be undone.
                </p>
              </div>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-[var(--brand-primary)]/10 bg-white px-6 py-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setAddressToDelete(null)} className="min-h-11 rounded-xl border border-[var(--brand-primary)]/25 px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)]/5">
                Keep Address
              </button>
              <button type="button" onClick={deleteMockAddress} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)]">
                <Trash2 size={16} /> Delete Address
              </button>
            </div>
          </section>
        </div>
      )}
      {logoutConfirmOpen && (
        <div className="fixed inset-0 z-[140] flex items-center justify-center bg-[var(--brand-primary-dark)]/55 p-4 backdrop-blur-sm">
          <section role="alertdialog" aria-modal="true" aria-labelledby="logout-confirm-title" aria-describedby="logout-confirm-description" className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--brand-primary)]/15 bg-white shadow-2xl">
            <div className="bg-gradient-to-br from-[var(--brand-primary)]/10 to-white px-6 py-6">
              <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
                <LogOut size={22} />
              </span>
              <h2 id="logout-confirm-title" className="text-lg font-extrabold text-[var(--brand-primary-dark)]">Log out of your account?</h2>
              <p id="logout-confirm-description" className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
                You’ll be signed out of Fashion Hub on this device.
              </p>
            </div>
            <div className="flex flex-col-reverse gap-3 border-t border-[var(--brand-primary)]/10 px-6 py-4 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setLogoutConfirmOpen(false)} className="min-h-11 rounded-xl border border-[var(--brand-primary)]/25 px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)]/5">
                Stay Signed In
              </button>
              <button type="button" onClick={handleLogout} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)]">
                <LogOut size={16} /> Log Out
              </button>
            </div>
          </section>
        </div>
      )}
    </main>
  );
};

export default ProfilePage;
