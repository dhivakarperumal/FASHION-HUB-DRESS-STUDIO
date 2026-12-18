import { useCallback, useContext, useEffect, useState } from "react";
import { KeyRound, LogOut, MapPin, PackageSearch, ShoppingBag, UserRound } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import { SkeletonBlock } from "../CommenComponents/Skeletons";
import AddressesTab from "./ProfileTabs/AddressesTab";
import ChangePasswordTab from "./ProfileTabs/ChangePasswordTab";
import OrdersTab from "./ProfileTabs/OrdersTab";
import ProfileInformationTab from "./ProfileTabs/ProfileInformationTab";
import TrackOrderTab from "./ProfileTabs/TrackOrderTab";

const EMPTY_PROFILE = {
  username: "",
  name: "",
  email: "",
  phone: "",
  address: "",
  profile_image: "",
};

const SIDE_NAV = [
  ["profile", UserRound, "My Profile"],
  ["orders", ShoppingBag, "My Orders"],
  ["track", PackageSearch, "Track Order"],
  ["address", MapPin, "My Addresses"],
  ["password", KeyRound, "Change Password"],
];

const TAB_TITLES = {
  profile: "Profile Information",
  orders: "My Orders",
  track: "Track Order",
  address: "My Addresses",
  password: "Change Password",
};

const TAB_ICONS = {
  profile: UserRound,
  orders: ShoppingBag,
  track: PackageSearch,
  address: MapPin,
  password: KeyRound,
};

const ProfileSkeleton = () => (
  <div role="status" aria-label="Loading account" aria-busy="true">
    <div className="grid items-start gap-6 lg:grid-cols-[270px_minmax(0,1fr)]">
      <aside className="overflow-hidden rounded-2xl border border-[#edcbb9] bg-[#fffaf6] p-4 shadow-sm">
        <div className="mb-5 flex flex-col items-center gap-2 rounded-xl bg-[var(--brand-primary-dark)] p-5">
          <SkeletonBlock className="h-5 w-2/3 bg-white/20" />
          <SkeletonBlock className="h-3 w-4/5 bg-white/20" />
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3, 4, 5].map((item) => <SkeletonBlock key={item} className="h-12 w-full rounded-xl" />)}
        </div>
      </aside>
      <section className="overflow-hidden rounded-2xl border border-[#edcbb9] bg-[#fffdfb] shadow-sm">
        <div className="bg-[var(--brand-primary-dark)] px-5 py-5 sm:px-7">
          <SkeletonBlock className="h-6 w-48 bg-white/20" />
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-12 rounded-xl sm:col-span-2" />
        </div>
      </section>
    </div>
  </div>
);

const ProfilePage = () => {
  const { logout } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();
  const requestedSection = ["orders", "track"].includes(location.state?.profileSection)
    ? location.state.profileSection
    : "profile";
  const [orderToOpen, setOrderToOpen] = useState(() => {
    if (location.state?.profileSection !== "orders") return null;
    const id = location.state.orderId == null ? "" : String(location.state.orderId);
    const orderNo = String(location.state.orderNo || "");
    return id || orderNo ? { id, orderNo } : null;
  });
  const [profile, setProfile] = useState(EMPTY_PROFILE);
  const [sectionSelection, setSectionSelection] = useState(() => ({
    locationKey: location.key,
    section: requestedSection,
  }));
  const activeSection = sectionSelection.locationKey === location.key
    ? sectionSelection.section
    : requestedSection;
  const setActiveSection = (section) => {
    setSectionSelection({ locationKey: location.key, section });
  };
  const handleTrackedOrder = (order) => {
    setOrderToOpen({
      id: String(order.id),
      orderNo: String(order.order_no || ""),
      requestId: Date.now(),
    });
    setActiveSection("orders");
  };
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const loadProfile = useCallback(async () => {
    try {
      const { data } = await api.get("/auth/me");
      setProfile({ ...EMPTY_PROFILE, ...data.user });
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

  const retryProfileLoad = () => {
    setLoading(true);
    setLoadError("");
    void loadProfile();
  };

  const handleLogout = () => {
    logout();
    navigate("/login", { replace: true });
  };

  const displayName = profile.name || profile.username || "My Account";
  const ActiveTabIcon = TAB_ICONS[activeSection];

  return (
    <main className="min-h-screen bg-[var(--brand-background)] pb-10">
      <PageHeader title="My Account" />
      <PageContainer className="py-6 sm:py-8">
        {loading ? (
          <ProfileSkeleton />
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
                {SIDE_NAV.map(([id, Icon, label]) => (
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
                <ActiveTabIcon size={22} />
                <h2 className="font-serif text-xl font-bold">{TAB_TITLES[activeSection]}</h2>
              </div>
              <div hidden={activeSection !== "profile"}>
                <ProfileInformationTab profile={profile} setProfile={setProfile} />
              </div>
              <div hidden={activeSection !== "orders"}>
                <OrdersTab orderToOpen={orderToOpen} />
              </div>
              <div hidden={activeSection !== "track"}>
                <TrackOrderTab onOrderFound={handleTrackedOrder} />
              </div>
              <div hidden={activeSection !== "address"}>
                <AddressesTab profile={profile} />
              </div>
              <div hidden={activeSection !== "password"}>
                <ChangePasswordTab />
              </div>
            </section>
          </div>
        )}
      </PageContainer>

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
