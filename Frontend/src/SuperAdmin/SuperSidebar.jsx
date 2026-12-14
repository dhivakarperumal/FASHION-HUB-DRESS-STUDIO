import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  CalendarDays,
  CreditCard,
  ChevronDown,
  CircleX,
  Clock3,
  LayoutDashboard,
  Package,
  Store,
  UserRound,
  X,
  ChevronLeft,
  Users,
  Wallet,
} from "lucide-react";
import { useAuth } from "../PrivateRouter/AuthContext";

const navItems = [
  { path: "/superadmin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { path: "/superadmin/goldshop", label: "Gold Shop Management", icon: Package },
  
  { path: "/superadmin/subscription-plans", label: "Subscription Plans", icon: CreditCard, exact: true },
  
  {
    label: "Payment Management",
    icon: Wallet,
    children: [
      { path: "/superadmin/payments", label: "All Shops", icon: Store, exact: true },
      { path: "/superadmin/payments/trial-shops", label: "Trial Shops", icon: Clock3, exact: true },
      { path: "/superadmin/payments/expired-shops", label: "Expired Shops", icon: CircleX, exact: true },
      { path: "/superadmin/payments/today-expired", label: "Today Expired Shops", icon: CalendarDays, exact: true },
    ],
  },
  { path: "/superadmin/revenue-reports", label: "Revenue", icon: BarChart3 },
  { path: "/superadmin/users", label: "User Management", icon: Users },
  
  { path: "/superadmin/profile", label: "My Profile", icon: UserRound, exact: true }
];

/* ================= SIDEBAR ================= */
const SuperSidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const isPaymentsRouteActive = location.pathname.startsWith("/superadmin/payments");
  const [paymentsMenuState, setPaymentsMenuState] = useState({
    pathname: location.pathname,
    open: isPaymentsRouteActive,
  });
  const paymentsMenuOpen = paymentsMenuState.pathname === location.pathname
    ? paymentsMenuState.open
    : isPaymentsRouteActive;
  const displayName = user?.name?.trim() || user?.username || "Super Admin";
  const normalizedRole = String(user?.role || "superadmin").toLowerCase().replace(/[\s_-]/g, "");
  const roleLabel = normalizedRole === "superadmin"
    ? "Super Admin"
    : String(user?.role || "Admin").replace(/^\w/, (letter) => letter.toUpperCase());
  const avatarInitial = displayName.trim().charAt(0).toUpperCase() || "S";

  /* ================= HELPERS & LOGIC ================= */
  const matchesRoute = (routePath) => {
    const currentSegments = location.pathname.split("/").filter(Boolean);
    const routeSegments = routePath.split("/").filter(Boolean);
    const hasDynamicSegment = routeSegments.some(segment => segment.startsWith(":"));

    return (hasDynamicSegment
      ? currentSegments.length === routeSegments.length
      : currentSegments.length >= routeSegments.length) &&
      routeSegments.every((segment, index) =>
        segment.startsWith(":") || segment === currentSegments[index]
      );
  };

  const isActiveRoute = (item) => {
    if (item.children) return item.children.some(isActiveRoute);
    if (!item.path) return false;
    if (item.search) return location.pathname === item.path && location.search === item.search;
    if (item.path === "/superadmin/profile" && location.pathname === item.path) {
      return !location.search || location.search === "?tab=personal";
    }
    return item.exact
      ? location.pathname === item.path
      : matchesRoute(item.path);
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Super Admin logout failed:", error);
    }
  };

  return (
    <>
      {/* ========== MOBILE OVERLAY ========== */}
      <div
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-[var(--brand-text)]/50 backdrop-blur-sm lg:hidden
        transition-opacity ${isOpen ? "opacity-100 visible" : "opacity-0 invisible"}`}
      />

      {/* ========== SIDEBAR ========== */}
      <aside
        className={`
        fixed top-0 left-0 z-50 h-full
        bg-gradient-to-b from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)]
        border-r border-[var(--brand-surface)]/10 shadow-[12px_0_40px_rgba(var(--brand-text-rgb), 0.18)]
        font-sans
        
        flex flex-col transition-all duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0
        ${collapsed ? "lg:w-20 w-full" : "w-full lg:w-80"}
      `}
      >
        {/* ========== LOGO ========== */}
        <div className={`relative flex h-24 shrink-0 items-center border-b border-[var(--brand-surface)]/10 bg-[var(--brand-surface)]/[0.025] ${collapsed ? "lg:justify-center px-5 lg:px-3" : "px-5"}`}>
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-br from-[var(--brand-primary)]/10 via-transparent to-[var(--brand-gold)]/10" />
          <div className={`relative flex min-w-0 items-center ${collapsed ? "lg:justify-center gap-3 lg:gap-0" : "gap-3"}`}>
            <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[var(--brand-surface)] shadow-lg shadow-black/15 ring-1 ring-[var(--brand-surface)]/30 transition-transform duration-200 hover:scale-[1.03]">
              <img
                src="/Images/logo.png"
                alt="Fashion Hub"
                className="h-12 w-12 object-contain"
              />
            </div>
            <div className={`min-w-0 overflow-hidden ${collapsed ? "lg:hidden" : ""}`}>
              <p className="mb-1 truncate font-serif text-xl font-bold leading-none tracking-wide text-[var(--brand-gold-light)]">
                Fashion Hub
              </p>
              <p className="truncate text-sm font-medium tracking-wide text-[var(--brand-primary)]/75">
                Super Admin Panel
              </p>
              <div className="mt-1.5 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-[var(--brand-primary)] shadow-[0_0_8px_rgba(var(--brand-primary-rgb), 0.8)]" />
                <span className="text-[9px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)]/55">Control Center</span>
              </div>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close navigation menu"
            className="absolute right-3 rounded-xl border border-transparent p-2 text-[var(--brand-surface)]/60 transition-all hover:border-[var(--brand-surface)]/10 hover:bg-[var(--brand-surface)]/10 hover:text-[var(--brand-surface)] lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========== NAVIGATION ========== */}
        <nav aria-label="Super Admin navigation" className="hide-scrollbar flex-1 space-y-2 overflow-y-auto px-4 py-5">
          <p className={`mb-3 px-3 text-[10px] font-bold uppercase tracking-[0.2em] text-[var(--brand-primary)]/45 ${collapsed ? "lg:hidden" : ""}`}>
            Navigation
          </p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = isActiveRoute(item);

            if (item.children) {
              return (
                <div key={item.label}>
                  <button
                    type="button"
                    aria-expanded={paymentsMenuOpen}
                    onClick={() => setPaymentsMenuState({
                      pathname: location.pathname,
                      open: !paymentsMenuOpen,
                    })}
                    title={collapsed ? item.label : undefined}
                    className={`group relative flex min-h-14 w-full items-center gap-3 rounded-2xl border px-4 text-left transition-all duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold)]/90 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary-dark)] ${collapsed ? "lg:justify-center lg:px-1" : ""} ${isActive ? "border-[var(--brand-gold)]/80 bg-gradient-to-r from-[var(--brand-gold)] via-[var(--brand-gold)] to-[var(--brand-gold-dark)] text-[var(--brand-primary-dark)] shadow-[0_10px_26px_rgba(var(--brand-gold-rgb), 0.32)] ring-1 ring-inset ring-[var(--brand-surface)]/20" : "border-transparent text-[var(--brand-primary)]/75 hover:translate-x-0.5 hover:border-[var(--brand-surface)]/[0.08] hover:bg-[var(--brand-surface)]/[0.07] hover:text-[var(--brand-surface)]"}`}
                  >
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isActive ? "bg-[var(--brand-surface)]/30 text-[var(--brand-primary-dark)]" : "bg-[var(--brand-surface)]/[0.045] text-[var(--brand-primary)]/75 group-hover:bg-[var(--brand-surface)]/[0.09] group-hover:text-[var(--brand-surface)]"}`}>
                      <Icon className="h-5 w-5 shrink-0" />
                    </span>
                    <span className={`min-w-0 flex-1 text-sm leading-snug tracking-wide ${isActive ? "font-bold" : "font-semibold"} ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                    <ChevronDown className={`h-4 w-4 shrink-0 transition-transform ${paymentsMenuOpen ? "rotate-180" : ""} ${collapsed ? "lg:hidden" : ""}`} />
                  </button>
                  {paymentsMenuOpen && (
                    <div className={`ml-5 mt-1 space-y-1 pl-3 ${collapsed ? "lg:hidden" : ""}`}>
                      {item.children.map((child) => {
                        const ChildIcon = child.icon;
                        const childActive = isActiveRoute(child);
                        return (
                          <NavLink
                            key={`${child.path}${child.search || ""}`}
                            to={child.search ? { pathname: child.path, search: child.search } : child.path}
                            end
                            aria-current={childActive ? "page" : undefined}
                            onClick={() => {
                              if (isOpen) onClose();
                            }}
                            className={`flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-xs transition ${childActive ? "bg-[var(--brand-surface)]/15 font-bold text-[var(--brand-gold)]" : "font-medium text-[var(--brand-primary)]/70 hover:bg-[var(--brand-surface)]/[0.07] hover:text-[var(--brand-surface)]"}`}
                          >
                            <ChildIcon className="h-4 w-4 shrink-0" />
                            <span>{child.label}</span>
                          </NavLink>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            }

            return (
              <NavLink
                key={`${item.path}${item.search || ""}`}
                to={item.search ? { pathname: item.path, search: item.search } : item.path}
                end={item.exact}
                aria-current={isActive ? "page" : undefined}
                title={collapsed ? item.label : undefined}
                onClick={() => {
                  if (isOpen) onClose();
                }}
                className={`
                  group relative flex min-h-14 items-center gap-3 rounded-2xl border transition-all duration-300
                  focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold)]/90 focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--brand-primary-dark)]
                  ${collapsed ? "lg:justify-center lg:px-1 px-4" : "px-4"}
                  ${isActive
                    ? "border-[var(--brand-gold)]/80 bg-gradient-to-r from-[var(--brand-gold)] via-[var(--brand-gold)] to-[var(--brand-gold-dark)] text-[var(--brand-primary-dark)] shadow-[0_10px_26px_rgba(var(--brand-gold-rgb), 0.32)] ring-1 ring-inset ring-[var(--brand-surface)]/20"
                    : "border-transparent text-[var(--brand-primary)]/75 hover:translate-x-0.5 hover:border-[var(--brand-surface)]/[0.08] hover:bg-[var(--brand-surface)]/[0.07] hover:text-[var(--brand-surface)]"
                  }
                `}
              >
                <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-all duration-300 ${isActive ? "scale-[1.03] bg-[var(--brand-surface)]/30 shadow-[inset_0_1px_2px_rgba(var(--brand-surface-rgb), 0.32)] ring-1 ring-inset ring-[var(--brand-surface)]/25" : "bg-[var(--brand-surface)]/[0.045] group-hover:bg-[var(--brand-surface)]/[0.09]"}`}>
                  <Icon className={`h-5 w-5 shrink-0 transition-colors ${isActive ? "text-[var(--brand-primary-dark)]" : "text-[var(--brand-primary)]/75 group-hover:text-[var(--brand-surface)]"}`} />
                </span>
                <span className={`min-w-0 flex-1 text-sm leading-snug tracking-wide ${isActive ? "font-bold" : "font-semibold"} ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                {isActive && (
                  <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full bg-[var(--brand-surface)] shadow-[0_0_10px_rgba(var(--brand-gold-rgb), 0.95)] ring-4 ring-[var(--brand-gold-light)]/20 ${collapsed ? "lg:hidden" : ""}`} />
                )}
              </NavLink>
            );
          })}
        </nav>

        <div className={`shrink-0 border-t border-[var(--brand-surface)]/10 ${collapsed ? "px-3 py-4 lg:px-2" : "px-4 py-4"}`}>
          <div
            title={collapsed ? `${displayName} - ${roleLabel}` : undefined}
            className={`flex h-20 items-center rounded-2xl border border-[var(--brand-surface)]/[0.09] bg-gradient-to-br from-[var(--brand-surface)]/[0.07] to-[var(--brand-surface)]/[0.025] px-3 shadow-inner shadow-white/[0.02] ${collapsed ? "lg:justify-center lg:px-0 gap-3 lg:gap-0" : "gap-3"}`}
          >
            <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand-gold)] via-[var(--brand-gold)] to-[var(--brand-gold)] text-base font-black text-[var(--brand-primary-dark)] shadow-md shadow-black/15 ring-1 ring-[var(--brand-surface)]/30">
              <span>{avatarInitial}</span>
              <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-[var(--brand-primary-dark)] bg-[var(--brand-primary)]" />
            </span>
            <span className={`min-w-0 flex-1 ${collapsed ? "lg:hidden" : ""}`}>
                <span className="block truncate text-sm font-bold text-[var(--brand-surface)]">{displayName}</span>
                <span className="mt-1 inline-flex max-w-full items-center truncate rounded-full border border-[var(--brand-gold)]/15 bg-[var(--brand-gold)]/[0.08] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand-gold)]/80">{roleLabel}</span>
            </span>
          </div>
         
        </div>

        {/* ========== COLLAPSE BUTTON ========== */}
        <button
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="
            hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2
            h-7 w-7 rounded-full
            border border-[var(--brand-primary)]/70 bg-[var(--brand-surface)]
            shadow-[0_4px_12px_rgba(var(--brand-text-rgb), 0.16)]
            items-center justify-center
            text-[var(--brand-primary)] transition-all hover:scale-110 hover:bg-[var(--brand-gold)] hover:text-[var(--brand-primary)] z-50
          "
        >
          <ChevronLeft
            className={`w-4 h-4 transition-transform ${collapsed ? "rotate-180" : ""
              }`}
          />
        </button>
      </aside>
    </>
  );
};

export default SuperSidebar;
