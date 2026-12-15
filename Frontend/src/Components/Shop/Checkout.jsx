import { useContext, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-hot-toast";
import { CreditCard, LockKeyhole, MapPin, PackageCheck, ShoppingBag } from "lucide-react";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { useAuth } from "../../PrivateRouter/AuthContext";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import { formatCurrency } from "../../utils/currency";

const GST_RATE = 0.03;
const DELIVERY_CHARGE = 99;
const STATES = [
  "Andhra Pradesh",
  "Karnataka",
  "Kerala",
  "Maharashtra",
  "Tamil Nadu",
  "Telangana",
  "Other",
];

const inputClass = "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--brand-border)] bg-white px-3.5 text-sm text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10";

const Checkout = () => {
  const { cart, loadingCart } = useContext(StoreContext);
  const { user } = useAuth();
  const navigate = useNavigate();
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [address, setAddress] = useState({
    name: user?.name || user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
    street: "",
    city: "",
    state: "",
    country: "India",
    pinCode: "",
  });

  const itemCount = cart.reduce((total, item) => total + Number(item.quantity || 0), 0);
  const subtotal = cart.reduce(
    (total, item) => total + Number(item.price || 0) * Number(item.quantity || 0),
    0
  );
  const gst = Math.round(subtotal * GST_RATE * 100) / 100;
  const total = subtotal + gst + (cart.length ? DELIVERY_CHARGE : 0);

  const updateAddress = (field, value) => {
    setAddress((current) => ({ ...current, [field]: value }));
  };

  const handlePlaceOrder = (event) => {
    event.preventDefault();
    toast("Checkout preview only — order placement isn’t connected yet.", { icon: "ℹ️" });
  };

  return (
    <main className="min-h-screen bg-[var(--brand-background)] pb-12">
      <PageHeader title="Checkout" breadcrumbTitle="Checkout" />
      <PageContainer className="py-6 sm:py-8">
        {loadingCart ? (
          <div className="flex min-h-64 items-center justify-center gap-3 text-sm font-semibold text-[var(--brand-muted)]" role="status">
            <span className="h-6 w-6 animate-spin rounded-full border-2 border-[var(--brand-primary)] border-t-transparent" />
            Loading your cart…
          </div>
        ) : cart.length === 0 ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-[var(--brand-border)] bg-white px-6 py-12 text-center shadow-sm">
            <ShoppingBag size={36} className="mx-auto text-[var(--brand-primary)]" aria-hidden="true" />
            <h2 className="mt-4 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Your cart is empty</h2>
            <p className="mt-2 text-sm text-[var(--brand-muted)]">Add something you love before heading to checkout.</p>
            <button type="button" onClick={() => navigate("/explore")} className="mt-6 min-h-11 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-bold text-white transition hover:bg-[var(--brand-primary-dark)]">
              Continue Shopping
            </button>
          </section>
        ) : (
          <form onSubmit={handlePlaceOrder}>
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(330px,0.8fr)]">
              <div className="space-y-5">
                <section className="rounded-2xl border border-[var(--brand-border)] bg-white p-5 shadow-[0_8px_24px_rgba(74,15,53,0.05)] sm:p-7">
                  <div className="mb-5 flex items-start justify-between gap-4 border-b border-[var(--brand-border)]/70 pb-4">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[var(--brand-primary)]">Delivery details</p>
                      <h2 className="mt-1 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Where should we send it?</h2>
                      <p className="mt-1 text-sm text-[var(--brand-muted)]">Enter the address for this order.</p>
                    </div>
                    <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-primary)]/10 text-[var(--brand-primary)] sm:flex">
                      <MapPin size={19} />
                    </span>
                  </div>

                  <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Full name *
                      <input className={inputClass} value={address.name} onChange={(event) => updateAddress("name", event.target.value)} autoComplete="name" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Email address *
                      <input className={inputClass} type="email" value={address.email} onChange={(event) => updateAddress("email", event.target.value)} autoComplete="email" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Phone number *
                      <input className={inputClass} type="tel" value={address.phone} onChange={(event) => updateAddress("phone", event.target.value)} autoComplete="tel" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Street address *
                      <input className={inputClass} value={address.street} onChange={(event) => updateAddress("street", event.target.value)} autoComplete="street-address" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      City *
                      <input className={inputClass} value={address.city} onChange={(event) => updateAddress("city", event.target.value)} autoComplete="address-level2" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      State *
                      <select className={inputClass} value={address.state} onChange={(event) => updateAddress("state", event.target.value)} autoComplete="address-level1" required>
                        <option value="">Select State</option>
                        {STATES.map((state) => <option key={state} value={state}>{state}</option>)}
                      </select>
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Country *
                      <select className={inputClass} value={address.country} onChange={(event) => updateAddress("country", event.target.value)} autoComplete="country-name" required>
                        <option value="India">India</option>
                      </select>
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      PIN code *
                      <input className={inputClass} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={address.pinCode} onChange={(event) => updateAddress("pinCode", event.target.value)} autoComplete="postal-code" required />
                    </label>
                  </div>
                </section>

                <section className="rounded-2xl border border-[var(--brand-border)] bg-white p-5 shadow-[0_8px_24px_rgba(74,15,53,0.05)] sm:p-7">
                  <div className="mb-4">
                    <p className="text-[10px] font-extrabold uppercase tracking-[0.17em] text-[var(--brand-primary)]">Payment</p>
                    <h2 className="mt-1 font-serif text-xl font-bold text-[var(--brand-primary-dark)]">Choose payment method</h2>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    {[
                      ["online", "Online payment", "UPI, cards and net banking"],
                      ["cod", "Cash on delivery", "Pay when your order arrives"],
                    ].map(([value, title, description]) => (
                      <label key={value} className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${paymentMethod === value ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/5 ring-2 ring-[var(--brand-primary)]/10" : "border-[var(--brand-border)] hover:border-[var(--brand-primary)]/40"}`}>
                        <input type="radio" name="paymentMethod" value={value} checked={paymentMethod === value} onChange={() => setPaymentMethod(value)} className="mt-1 accent-[var(--brand-primary)]" />
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]"><CreditCard size={17} /></span>
                        <span><span className="block text-sm font-bold text-[var(--brand-primary-dark)]">{title}</span><span className="mt-1 block text-xs text-[var(--brand-muted)]">{description}</span></span>
                      </label>
                    ))}
                  </div>
                </section>
              </div>

              <aside className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-white shadow-[0_12px_32px_rgba(74,15,53,0.08)] lg:sticky lg:top-28">
                <div className="flex items-center justify-between bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-4 text-white">
                  <h2 className="font-serif text-xl font-bold">Order Summary</h2>
                  <span className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-bold">{itemCount} {itemCount === 1 ? "item" : "items"}</span>
                </div>
                <div className="max-h-[390px] space-y-4 overflow-y-auto p-4 sm:p-5">
                  {cart.map((item) => {
                    const quantity = Number(item.quantity || 0);
                    const price = Number(item.price || 0);
                    return (
                      <article key={item.id} className="flex gap-3 border-b border-[var(--brand-border)]/70 pb-4 last:border-0 last:pb-0">
                        <img src={item.image || "/Images/logo.png"} alt={item.name || "Product"} className="h-24 w-20 shrink-0 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] object-cover" />
                        <div className="min-w-0 flex-1">
                          <h3 className="line-clamp-2 text-sm font-bold text-[var(--brand-primary-dark)]">{item.name || "Fashion Hub style"}</h3>
                          {(item.variant_color || item.colorName || item.variant_size || item.size) && (
                            <p className="mt-1 truncate text-[11px] text-[var(--brand-muted)]">
                              {[item.variant_color || item.colorName, item.variant_size || item.size].filter(Boolean).join(" · ")}
                            </p>
                          )}
                          <p className="mt-2 text-xs text-[var(--brand-muted)]">Qty: {quantity}</p>
                          <p className="mt-1 text-sm font-extrabold text-[var(--brand-primary)]">{formatCurrency(price * quantity)}</p>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <div className="border-t border-[var(--brand-border)] bg-[#fffaf7] p-4 sm:p-5">
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex justify-between gap-4"><dt className="text-[var(--brand-muted)]">Subtotal</dt><dd className="font-semibold text-[var(--brand-text)]">{formatCurrency(subtotal)}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-[var(--brand-muted)]">GST (3% demo)</dt><dd className="font-semibold text-[var(--brand-text)]">{formatCurrency(gst)}</dd></div>
                    <div className="flex justify-between gap-4"><dt className="text-[var(--brand-muted)]">Delivery charges (demo)</dt><dd className="font-semibold text-[var(--brand-text)]">{formatCurrency(DELIVERY_CHARGE)}</dd></div>
                    <div className="flex justify-between gap-4 border-t border-[var(--brand-border)] pt-3 text-base"><dt className="font-extrabold text-[var(--brand-primary-dark)]">Order total</dt><dd className="font-black text-[var(--brand-primary-dark)]">{formatCurrency(total)}</dd></div>
                  </dl>
                  <p className="mt-3 text-[10px] leading-4 text-[var(--brand-muted)]">GST and delivery values are temporary checkout estimates.</p>
                  <button type="submit" className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 text-sm font-bold text-white shadow-md transition hover:shadow-lg">
                    <LockKeyhole size={16} /> Place Order
                  </button>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[var(--brand-muted)]"><PackageCheck size={13} /> Secure checkout preview</p>
                </div>
              </aside>
            </div>
          </form>
        )}
      </PageContainer>
    </main>
  );
};

export default Checkout;
