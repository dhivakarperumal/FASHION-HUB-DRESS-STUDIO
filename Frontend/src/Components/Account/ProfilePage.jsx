import { useCallback, useContext, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { KeyRound, LogOut, MapPin, PackageSearch, RefreshCw, ShoppingBag, UserRound, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { AuthContext } from "../../PrivateRouter/AuthContext";
import api from "../../api";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import { SkeletonBlock } from "../CommenComponents/Skeletons";
import { resolveBackendImageUrl } from "../Home/productDisplay";
import AddressesTab from "./ProfileTabs/AddressesTab";
import ChangePasswordTab from "./ProfileTabs/ChangePasswordTab";
import OrdersTab from "./ProfileTabs/OrdersTab";
import ProfileInformationTab from "./ProfileTabs/ProfileInformationTab";
import TrackOrderTab from "./ProfileTabs/TrackOrderTab";
import {
  profileGlassPanelClass,
  profileModalCloseBtnClass,
  profileModalShellClass,
  profileRoyalHeaderClass,
} from "./ProfileTabs/profileStyles";
import {
  FiligreeDivider,
  RoyalHeaderBadge,
  RoyalHeaderSwoop,
} from "./ProfileTabs/ProfileThemeElements";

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
    <div className="grid items-start gap-6 lg:grid-cols-[285px_minmax(0,1fr)]">
      <aside className={profileGlassPanelClass}>
        <div className={`${profileRoyalHeaderClass} flex flex-col items-center gap-2.5 px-5 py-6`}>
          <RoyalHeaderSwoop />
          <SkeletonBlock className="h-14 w-14 rounded-full bg-white/20" />
          <SkeletonBlock className="h-5 w-2/3 bg-white/20" />
          <SkeletonBlock className="h-3 w-4/5 bg-white/20" />
        </div>
        <div className="space-y-2.5 p-3.5">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <SkeletonBlock key={item} className="h-12 w-full rounded-full" />
          ))}
        </div>
      </aside>
      <section className={profileGlassPanelClass}>
        <div className={`${profileRoyalHeaderClass} flex items-center gap-3 px-5 py-4 sm:px-7`}>
          <RoyalHeaderSwoop />
          <SkeletonBlock className="h-9 w-9 rounded-full bg-white/20" />
          <SkeletonBlock className="h-6 w-48 bg-white/20" />
        </div>
        <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-16 rounded-xl" />
          <SkeletonBlock className="h-12 rounded-full sm:col-span-2" />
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

  useEffect(() => {
    if (!logoutConfirmOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setLogoutConfirmOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [logoutConfirmOpen]);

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
  const initials = displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const ActiveTabIcon = TAB_ICONS[activeSection];

  return (
    <main className="relative min-h-screen overflow-x-clip bg-gradient-to-b from-[#fffaf5] via-[#fdf3e7] to-[#fffaf4] pb-12">
      {/* Warm golden & plum ambient orbs behind glass surfaces */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <div className="absolute -left-24 top-[220px] h-80 w-80 rounded-full bg-[#e6b855]/25 blur-[90px]" />
        <div className="absolute -right-20 top-[300px] h-96 w-96 rounded-full bg-[#7a1f5c]/14 blur-[110px]" />
        <div className="absolute bottom-10 left-1/3 h-72 w-96 rounded-full bg-[#f5c45e]/22 blur-[100px]" />
      </div>

      <div className="relative z-10">
        <PageHeader title="My Account" />
        <PageContainer className="py-6 sm:py-8">
          {loading ? (
            <ProfileSkeleton />
          ) : loadError ? (
            <section
              className="mx-auto max-w-xl rounded-[24px] border-[2px] border-[#d9ae57] bg-gradient-to-br from-[#fffdf8]/90 via-[#fff7ec]/85 to-[#f8ead7]/90 p-8 text-center backdrop-blur-xl shadow-[0_18px_44px_-12px_rgba(74,15,53,0.18)]"
              role="alert"
            >
              <p className="font-serif text-xl font-bold text-[#4a0b33]">Account unavailable</p>
              <p className="mt-2 text-sm text-[#755e59]">{loadError}</p>
              <button
                type="button"
                onClick={retryProfileLoad}
                className="luxury-card-btn-gold mt-6 inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-bold text-[#3d0728] transition hover:-translate-y-0.5"
              >
                <RefreshCw size={15} aria-hidden="true" />
                Try again
              </button>
            </section>
          ) : (
            <div className="grid items-start gap-6 lg:grid-cols-[285px_minmax(0,1fr)]">
              <aside className={`${profileGlassPanelClass} lg:sticky lg:top-28 lg:self-start`}>
                <div className={`${profileRoyalHeaderClass} px-5 py-6 text-center`}>
                  <RoyalHeaderSwoop />
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="flex h-16 w-16 items-center justify-center overflow-hidden rounded-full border-[2px] border-[#f3d17a] bg-gradient-to-b from-[#fce6a4] via-[#e2b34c] to-[#c48d24] text-lg font-extrabold uppercase text-[#460830] shadow-[0_6px_16px_rgba(20,2,14,0.35),inset_0_1px_2px_rgba(255,250,224,0.7)]">
                      {profile.profile_image ? (
                        <img
                          src={resolveBackendImageUrl(profile.profile_image)}
                          alt={`${displayName}'s avatar`}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        initials || "FH"
                      )}
                    </div>
                    <h2 className="mt-3 max-w-full truncate font-serif text-[20px] font-bold leading-snug text-[#fff9f0]">
                      {displayName}
                    </h2>
                    {profile.email && (
                      <p className="mt-0.5 max-w-full truncate text-xs font-medium text-[#f5dfb2]">
                        {profile.email}
                      </p>
                    )}
                  </div>
                </div>

                <nav aria-label="Account sections" className="space-y-2 p-3.5">
                  {SIDE_NAV.map(([id, Icon, label]) => {
                    const isActive = activeSection === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setActiveSection(id)}
                        aria-current={isActive ? "page" : undefined}
                        className={`flex min-h-12 w-full items-center gap-3 rounded-full border px-4 text-left text-[13.5px] font-bold tracking-[0.01em] transition ${
                          isActive
                            ? "border-[#ecc25e] bg-gradient-to-b from-[#7e1957] via-[#5c0d3e] to-[#41072b] text-[#fff9f0] shadow-[0_8px_20px_-6px_rgba(74,15,53,0.45),inset_0_1px_2px_rgba(255,232,190,0.34)]"
                            : "border-transparent bg-white/40 text-[#450a2f] hover:border-[#d9ae57]/75 hover:bg-[#fdf2e2]/85 hover:shadow-[0_4px_12px_-6px_rgba(74,15,53,0.18)]"
                        }`}
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition ${
                            isActive
                              ? "border border-[#f3d17a]/70 bg-[#fffaf0]/14 text-[#f7da8a]"
                              : "bg-[#f6e8d4]/80 text-[#6e164c]"
                          }`}
                        >
                          <Icon size={15} strokeWidth={2.1} aria-hidden="true" />
                        </span>
                        {label}
                      </button>
                    );
                  })}

                  <FiligreeDivider className="my-2 px-2" />

                  <button
                    type="button"
                    onClick={() => setLogoutConfirmOpen(true)}
                    className="luxury-card-btn-light flex min-h-11 w-full items-center justify-center gap-2 rounded-full px-4 text-[13px] font-bold text-[#6b1048] transition hover:-translate-y-0.5"
                  >
                    <LogOut size={16} strokeWidth={2.1} aria-hidden="true" />
                    Logout
                  </button>
                </nav>
              </aside>

              <section className={`${profileGlassPanelClass} w-full ${activeSection === "password" ? "max-w-xl" : ""}`}>
                <header className={`${profileRoyalHeaderClass} flex items-center gap-3 px-5 py-4 sm:px-7`}>
                  <RoyalHeaderSwoop />
                  <div className="relative z-10 flex items-center gap-3">
                    <RoyalHeaderBadge icon={ActiveTabIcon} size={18} />
                    <h2 className="font-serif text-[20px] font-bold leading-tight text-[#fff9f0] sm:text-[23px]">
                      {TAB_TITLES[activeSection]}
                    </h2>
                  </div>
                </header>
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
      </div>

      {logoutConfirmOpen && createPortal(
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center bg-[#2a061c]/55 p-4 backdrop-blur-[4px]"
          onClick={(event) => {
            if (event.target === event.currentTarget) setLogoutConfirmOpen(false);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="logout-confirm-title"
            aria-describedby="logout-confirm-description"
            className={`${profileModalShellClass} w-full max-w-md`}
          >
            <header className={`${profileRoyalHeaderClass} flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6`}>
              <RoyalHeaderSwoop />
              <div className="relative z-10 flex items-center gap-3">
                <RoyalHeaderBadge icon={LogOut} size={17} />
                <h2 id="logout-confirm-title" className="font-serif text-[18px] font-bold text-[#fff9f0]">
                  Sign Out
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close sign out confirmation"
                onClick={() => setLogoutConfirmOpen(false)}
                className={profileModalCloseBtnClass}
              >
                <X size={15} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </header>
            <div className="p-5 sm:p-6">
              <p className="font-serif text-[18px] font-bold text-[#4a0b33]">
                Log out of your account?
              </p>
              <p id="logout-confirm-description" className="mt-2 text-[13.5px] leading-6 text-[#6f4f58]">
                You’ll be signed out of Fashion Hub on this device.
              </p>
              <FiligreeDivider className="my-5" />
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setLogoutConfirmOpen(false)}
                  className="luxury-card-btn-light inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-[13px] font-bold text-[#4a0b33] transition hover:-translate-y-0.5"
                >
                  Stay Signed In
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="luxury-card-btn inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 text-[13px] font-bold text-white transition hover:-translate-y-0.5"
                >
                  <LogOut size={15} aria-hidden="true" />
                  Log Out
                </button>
              </div>
            </div>
          </section>
        </div>,
        document.body,
      )}
    </main>
  );
};

export default ProfilePage;
