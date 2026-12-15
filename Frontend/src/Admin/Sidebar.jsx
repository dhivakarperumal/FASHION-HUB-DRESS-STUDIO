import { useState, useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  BarChart3,
  X,
  ArrowUpRight,
  Eye,
  ChevronDown,
  ChevronLeft,
  Home,
  Tag,
  PlusCircle,
  List,
  Layers,
  Archive,
  Handshake,
  Megaphone,
  Video,
  Star,
  Gem,
  FilePlus,
  Files,
  HandCoins,
  RefreshCw,
  Clock3,
  Coins,
  CheckCircle2,
  MessageCircle,
  ClipboardList,
  Printer,
  UsersRound,
  Shirt,
  Scissors,
  XCircle
} from "lucide-react";

/* ================= NAV ITEMS ================= */
const navItems = [
  { path: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },


  {
    label: "Dresses",
    icon: Shirt,
    children: [
      {
        path: "/admin/products/all",
        activePaths: ["/admin/products/:id"],
        label: "All Dresses",
        icon: List
      },
      {
        path: "/admin/products/add",
        activePaths: ["/admin/products/edit/:id"],
        label: "Add Dress",
        icon: PlusCircle
      },
      {
        path: "/admin/products/stock",
        activePaths: ["/admin/products/stock/add"],
        label: "Dress Stock",
        icon: Archive
      },
      { path: "/admin/products/category", label: "Categories", icon: Layers },
      // { path: "/admin/metals", label: "Fabrics & Materials", icon: Scissors },
    ],
  },

  {
    label: "Orders",
    icon: ClipboardList,
    children: [
      { path: "/admin/orders/new", label: "New Orders", icon: Clock3 },
      { path: "/admin/orders/all", label: "All Orders", icon: Files },
      { path: "/admin/orders/delivered", label: "Delivered Orders", icon: CheckCircle2 },
      { path: "/admin/orders/cancelled", label: "Cancelled Orders", icon: XCircle },
    ],
  },

  { path: "/admin/billings", label: "Billing", icon: Files },

  

  

  {
    label: "Marketings",
    icon: Megaphone,
    children: [
      { path: "/admin/banners", label: "Offers & Banners", icon: Tag },
      { path: "/admin/videos", label: "Showcase Videos", icon: Video },
      { path: "/admin/reviews", label: "Reviews", icon: Star },
      
    ],
  },


  // {
  //   label: "Dealers",
  //   icon: Handshake,
  //   children: [
  //     { path: "/admin/dealers", label: "Dealer", icon: List },
  //     { path: "/admin/dealers/purchases", label: "Purchases & Payables", icon: Files },
  //     // { path: "/admin/dealers/refining", label: "Old Gold & Refining", icon: Gem },
  //   ],
  // },

  { path: "/admin/users/management", label: "User Management", icon: UsersRound },

  { path: "/admin/reports", label: "Reports", icon: BarChart3 },
  
  
];

/* ================= SIDEBAR ================= */
const Sidebar = ({ isOpen, onClose, collapsed, onToggleCollapse }) => {
  const location = useLocation();
  const visibleNavItems = navItems;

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

  const getActiveChildPath = (item) => {
    if (!item.children) return null;
    const matchingChildren = item.children
      .filter(child => [child.path, ...(child.activePaths || [])].some(matchesRoute))
      .sort((first, second) => {
        const firstDirectMatch = matchesRoute(first.path);
        const secondDirectMatch = matchesRoute(second.path);
        if (firstDirectMatch !== secondDirectMatch) {
          return Number(secondDirectMatch) - Number(firstDirectMatch);
        }
        const firstSpecificity = first.path.split("/").filter(segment => segment && !segment.startsWith(":")).length;
        const secondSpecificity = second.path.split("/").filter(segment => segment && !segment.startsWith(":")).length;
        return secondSpecificity - firstSpecificity || second.path.length - first.path.length;
      });
    return matchingChildren[0]?.path || null;
  };

  const isActiveRoute = (item) => {
    const currentPath = location.pathname;

    // 1. Strict exact match for root routes to prevent Dashboard/BackHome overlap
    if (item.path === "/" || item.path === "/admin" || item.exact) {
      return currentPath === item.path;
    }

    // 2. Dropdown parent check: check if any child is perfectly active or a sub-path
    if (item.children) {
      return getActiveChildPath(item) !== null;
    }

    // 3. Normal item check: match exact or match as a parent path (with boundary)
    if (item.path) {
      return matchesRoute(item.path);
    }

    return false;
  };

  const [openMenu, setOpenMenu] = useState(() => {
    const activeItem = navItems.find(item => item.children && isActiveRoute(item));
    return activeItem ? activeItem.label : null;
  });

  useEffect(() => {
    const activeItem = navItems.find(item => item.children && isActiveRoute(item));
    if (activeItem) {
      setOpenMenu(activeItem.label);
    }
  }, [location.pathname]);

  /* Dropdown logic - only one open at a time */
  const toggleMenu = (label) => {
    setOpenMenu(prev => prev === label ? null : label);
  };

  return (
    <>
      {/* ========== MOBILE OVERLAY ========== */}
      <div
        onClick={onClose}
        aria-hidden={!isOpen}
        className={`fixed inset-0 z-40 bg-[var(--brand-text)]/50 backdrop-blur-sm lg:hidden
        transition-opacity ${isOpen ? "opacity-100 visible" : "opacity-0 invisible"}`}
      />

      {/* ========== SIDEBAR ========== */}
      <aside
        className={`
        fixed top-0 left-0 z-50 h-full
        bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C]
        border-r border-[var(--brand-surface)]/10 shadow-[12px_0_40px_rgba(var(--brand-text-rgb),0.22)]
        bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C]
        border-r border-[var(--brand-surface)]/10 shadow-[12px_0_40px_rgba(var(--brand-text-rgb),0.22)]
        font-sans
        
        flex flex-col transition-all duration-300
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0
        ${collapsed ? "lg:w-20 w-full" : "w-full lg:w-[19rem]"}
      `}
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-24 h-72 w-72 rounded-full bg-[var(--brand-primary-light)]/15 blur-3xl" />
        <div aria-hidden="true" className="pointer-events-none absolute -left-24 bottom-32 h-64 w-64 rounded-full bg-[var(--brand-gold)]/10 blur-3xl" />

        {/* ========== LOGO ========== */}
        <div className="relative z-10 overflow-hidden border-b border-[var(--brand-surface)]/10 bg-[var(--brand-surface)]/[0.03] px-4 py-5">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-gradient-to-br from-[var(--brand-primary)]/15 via-transparent to-[var(--brand-gold)]/10" />
          <div className={`relative flex items-center ${collapsed ? "gap-3 lg:justify-center" : "gap-3"}`}>
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-gold-light)] shadow-lg shadow-black/20 ring-1 ring-[var(--brand-gold-light)]/75">
              <img
                src="/Images/logo.png"
                alt="Fashion Hub & Dress Studio"
                className="w-11 h-11 object-contain"
              />
            </div>
            <div className={`min-w-0 overflow-hidden ${collapsed ? "lg:hidden" : ""}`}>
              <p className="mb-1 truncate font-serif text-lg font-bold leading-none tracking-wide text-[var(--brand-gold-light)]">
                Fashion Hub
              </p>
              <span className="inline-flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.16em] text-[var(--brand-surface)]/75">
                <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-[var(--brand-gold-light)] shadow-[0_0_8px_rgba(var(--brand-gold-rgb),0.75)]" />
                Dress Studio
              </span>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close navigation menu"
            className="absolute right-4 top-4 rounded-xl border border-[var(--brand-surface)]/10 bg-[var(--brand-surface)]/[0.06] p-2 text-[var(--brand-surface)]/70 transition-all hover:bg-[var(--brand-surface)]/15 hover:text-[var(--brand-surface)] lg:hidden"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* ========== NAVIGATION ========== */}
        <nav aria-label="Admin navigation" className={`hide-scrollbar relative z-10 flex-1 space-y-1.5 overflow-y-auto py-4 ${collapsed ? "px-3 lg:px-2" : "px-3"}`}>
          <div className={`mb-2 flex items-center px-3 pb-2 ${collapsed ? "lg:justify-center lg:px-0" : "justify-between"}`}>
            <span className={`text-[9px] font-extrabold uppercase tracking-[0.2em] text-[var(--brand-surface)]/55 ${collapsed ? "lg:hidden" : ""}`}>
              Main menu
            </span>
            <span aria-hidden="true" className={`ml-3 h-px flex-1 bg-[var(--brand-surface)]/10 ${collapsed ? "lg:hidden" : ""}`} />
          </div>
          {visibleNavItems.map((item) => {
            const Icon = item.icon;

            /* ===== DROPDOWN ITEM ===== */
            if (item.children) {
              const isMenuOpen = openMenu === item.label;
              const isAnyChildActive = isActiveRoute(item);

              return (
                <div key={item.label} className="space-y-1">
                  <button
                    onClick={() => {
                      if (collapsed) {
                        setOpenMenu(item.label);
                        onToggleCollapse();
                        return;
                      }
                      toggleMenu(item.label);
                    }}
                    aria-expanded={isMenuOpen}
                    aria-label={collapsed ? item.label : undefined}
                    title={collapsed ? item.label : undefined}
                    className={`
                      group relative flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left transition-all duration-200
                      ${collapsed ? "lg:justify-center lg:px-0" : ""}
                      ${isAnyChildActive
                        ? "border-[var(--brand-gold-light)]/35 bg-gradient-to-r from-[var(--brand-primary)]/70 via-[var(--brand-primary-light)]/35 to-[var(--brand-gold)]/10 text-[var(--brand-surface)] shadow-[0_8px_22px_rgba(0,0,0,0.22)]"
                        : isMenuOpen
                          ? "border-[var(--brand-surface)]/12 bg-[var(--brand-surface)]/[0.08] text-[var(--brand-surface)]"
                          : "border-transparent text-[var(--brand-surface)]/80 hover:border-[var(--brand-surface)]/10 hover:bg-[var(--brand-surface)]/[0.07] hover:text-[var(--brand-surface)]"
                      }
                    `}
                  >
                    {isAnyChildActive && (
                      <span
                        aria-hidden="true"
                        className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-gradient-to-b from-[var(--brand-gold-light)] to-[var(--brand-gold)] shadow-[0_0_10px_rgba(var(--brand-gold-rgb),0.7)]"
                      />
                    )}
                    <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${isAnyChildActive ? "border-[var(--brand-gold-light)]/45 bg-gradient-to-br from-[var(--brand-gold-light)]/25 to-[var(--brand-gold)]/15 shadow-inner" : "border-[var(--brand-surface)]/[0.08] bg-[var(--brand-surface)]/[0.045] group-hover:border-[var(--brand-surface)]/20 group-hover:bg-[var(--brand-surface)]/[0.1]"}`}>
                      <Icon className={`h-[18px] w-[18px] transition-colors ${isAnyChildActive ? "text-[var(--brand-gold-light)]" : "text-[var(--brand-surface)]/75 group-hover:text-[var(--brand-surface)]"}`} />
                    </span>

                    <span className={`flex-1 text-sm font-semibold tracking-wide ${collapsed ? "lg:hidden" : ""} ${isAnyChildActive ? "text-[var(--brand-gold-light)]" : ""}`}>
                      {item.label}
                    </span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 transition-transform ${collapsed ? "lg:hidden" : ""} ${isMenuOpen ? "rotate-180" : ""} ${isAnyChildActive ? "text-[var(--brand-gold-light)]" : "text-[var(--brand-surface)]/70"}`}
                    />
                  </button>

                  {/* ===== SUB MENU ===== */}
                  <div
                    className={`hide-scrollbar ml-7 space-y-1.5 overflow-y-auto pl-3 transition-all duration-300 ${collapsed ? "lg:hidden" : ""}
                    ${isMenuOpen ? "max-h-[48rem] py-1.5 opacity-100" : "max-h-0 opacity-0"}`}
                  >
                    {item.children.map((sub) => {
                      const SubIcon = sub.icon;
                      const isActive = getActiveChildPath(item) === sub.path;

                      return (
                        <NavLink
                          key={sub.path}
                          to={sub.path}
                          onClick={() => isOpen && onClose()}
                          title={sub.label}
                          className={`
                            group relative flex items-center gap-3 rounded-lg border px-3 py-2.5 text-xs tracking-wide transition-all duration-200
                            ${isActive
                              ? "border-[var(--brand-gold-light)]/40 bg-gradient-to-r from-[var(--brand-gold)]/25 via-[var(--brand-primary-light)]/30 to-transparent font-semibold text-[var(--brand-surface)] shadow-[0_6px_16px_rgba(0,0,0,0.2)]"
                              : "border-transparent font-medium text-[var(--brand-surface)]/70 hover:border-[var(--brand-surface)]/10 hover:bg-[var(--brand-surface)]/[0.06] hover:text-[var(--brand-surface)]"
                            }
                          `}
                        >
                          <SubIcon className={`h-4 w-4 shrink-0 transition-colors ${isActive ? "text-[var(--brand-gold-light)]" : "text-[var(--brand-surface)]/65 group-hover:text-[var(--brand-surface)]"}`} />
                          <span className="flex-1 truncate">{sub.label}</span>
                          {isActive && (
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 shrink-0 rounded-full bg-[var(--brand-gold-light)] shadow-[0_0_8px_rgba(var(--brand-gold-rgb),0.85)]"
                            />
                          )}
                        </NavLink>
                      );
                    })}
                  </div>
                </div>
              );
            }

            /* ===== NORMAL ITEM ===== */
            const isActive = isActiveRoute(item);

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.exact}
                title={collapsed ? item.label : undefined}
                aria-label={collapsed ? item.label : undefined}
                onClick={() => {
                  setOpenMenu(null);
                  if (isOpen) onClose();
                }}
                className={`
                  group relative flex items-center gap-3 rounded-xl border px-3 py-2.5 transition-all duration-200
                  ${collapsed ? "lg:justify-center lg:px-0" : ""}
                  ${isActive
                    ? "border-[var(--brand-gold-light)]/45 bg-gradient-to-r from-[var(--brand-primary-light)]/55 via-[var(--brand-primary)]/60 to-[var(--brand-gold)]/15 text-[var(--brand-surface)] shadow-[0_10px_24px_-4px_rgba(0,0,0,0.32),inset_0_1px_0_rgba(255,255,255,0.16)]"
                    : "border-transparent text-[var(--brand-surface)]/80 hover:translate-x-0.5 hover:border-[var(--brand-surface)]/10 hover:bg-[var(--brand-surface)]/[0.07] hover:text-[var(--brand-surface)]"
                  }
                `}
              >
                {isActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-2 left-0 top-2 w-1 rounded-r-full bg-gradient-to-b from-[var(--brand-gold-light)] to-[var(--brand-gold)] shadow-[0_0_10px_rgba(var(--brand-gold-rgb),0.8)]"
                  />
                )}
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-all ${isActive ? "border-[var(--brand-gold-light)]/60 bg-gradient-to-br from-[var(--brand-gold-light)] to-[var(--brand-gold)] shadow-[0_4px_14px_rgba(var(--brand-gold-rgb),0.4)]" : "border-[var(--brand-surface)]/[0.08] bg-[var(--brand-surface)]/[0.045] group-hover:border-[var(--brand-surface)]/20 group-hover:bg-[var(--brand-surface)]/[0.1]"}`}>
                  <Icon className={`h-[18px] w-[18px] transition-colors ${isActive ? "text-[var(--brand-primary-dark)]" : "text-[var(--brand-surface)]/75 group-hover:text-[var(--brand-surface)]"}`} />
                </span>
                <span className={`flex-1 text-sm font-semibold tracking-wide ${collapsed ? "lg:hidden" : ""}`}>{item.label}</span>
                {isActive && (
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 shrink-0 rounded-full bg-[var(--brand-gold-light)] shadow-[0_0_8px_rgba(var(--brand-gold-rgb),0.85)] ${collapsed ? "lg:hidden" : ""}`}
                  />
                )}
              </NavLink>
            );
          })}
        </nav>

        {/* ========== STORE PROMOTION ========== */}
        <div className={`relative z-10 ${collapsed ? "lg:hidden" : ""}`}>
          <Link to="/" className="group relative mx-3 mb-4 block h-36 overflow-hidden rounded-2xl border border-[var(--brand-surface)]/15 shadow-lg shadow-black/15 transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--brand-gold)]/50 hover:shadow-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold-light)]">
            <img src="/Images/logo.png" alt="" className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-105" />
            <div className="absolute inset-0 bg-gradient-to-br from-[var(--brand-primary-dark)]/95 via-[var(--brand-primary-dark)]/75 to-[var(--brand-primary-dark)]/20" />
            <div className="relative flex h-full flex-col items-start justify-center p-3.5">
              <span className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-[var(--brand-gold)]/25 bg-[var(--brand-text)]/20 px-2 py-1 text-[8px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-gold-light)] backdrop-blur-sm">
                <Shirt size={10} />
                Storefront
              </span>
              <span className="whitespace-nowrap font-serif text-sm font-bold leading-snug text-[var(--brand-surface)]">Latest Dress Collection</span>
              <span className="mt-2 inline-flex items-center gap-1 rounded-lg bg-[var(--brand-gold-light)] px-2.5 py-1.5 text-[10px] font-extrabold text-[var(--brand-primary-dark)] shadow-sm transition-all group-hover:gap-2 group-hover:bg-[var(--brand-surface)]">
                Visit store <ArrowUpRight size={12} />
              </span>
            </div>
          </Link>
        </div>

        {/* ========== COLLAPSE BUTTON ========== */}
        <button
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="
            hidden lg:flex absolute -right-3 top-1/2 -translate-y-1/2
            w-6 h-6 rounded-full
            bg-[var(--brand-surface)] border border-[var(--brand-primary)]
            shadow-[0_4px_12px_rgba(var(--brand-text-rgb),0.14)]
            items-center justify-center
            text-[var(--brand-primary)] transition-all hover:scale-110 hover:border-[var(--brand-gold)] hover:bg-[var(--brand-gold-light)] hover:text-[var(--brand-primary-dark)] z-50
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

export default Sidebar;
