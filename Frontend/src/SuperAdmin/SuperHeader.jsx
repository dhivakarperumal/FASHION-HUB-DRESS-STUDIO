import { useState, useRef, useEffect, useCallback } from "react";
import { useNavigate, Link, useLocation } from "react-router-dom";
import api from "../api";
import {
  Menu,
  Search,
  Bell,
  Settings,
  User,
  LogOut,
  ChevronDown,
  CreditCard,
  Package,
  Store,
  X,
  AlertTriangle,
  Maximize,
} from "lucide-react";

import { useAuth } from "../PrivateRouter/AuthContext";
import { formatCurrency } from "../utils/currency";

const backendUrl = (import.meta.env.VITE_BACKEND_URL || "http://localhost:5000").replace(/\/$/, "");

const getHeaderProductImage = (product) => {
  const getFirstImage = (value) => {
    if (!value) return "";
    if (Array.isArray(value)) return value[0] || "";
    if (typeof value !== "string") return "";

    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed[0] || "" : parsed || "";
    } catch {
      return value;
    }
  };

  let variants = product.variants;
  if (typeof variants === "string") {
    try {
      variants = JSON.parse(variants);
    } catch {
      variants = [];
    }
  }
  const image = getFirstImage(variants?.[0]?.images) || getFirstImage(product.images);
  const fallback = `https://ui-avatars.com/api/?name=${encodeURIComponent(product.name || "Product")}&background=EDE9FE&color=7C3AED`;

  if (!image || /^(https?:|data:|blob:)/i.test(image)) return image || fallback;
  return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
};

const pageTitles = {
  "/superadmin/goldshop": "Gold Shops Management",
  "/superadmin/users": "User Management",
  "/superadmin/subscription-plans": "Subscription Plan Management",
  "/superadmin/payments": "Payment Management",
  "/superadmin/revenue-reports": "Revenue Analytics",
  "/superadmin/profile": "My Profile",
  "/admin": "Dashboard",
  "/admin/products/all": "All Products",
  "/admin/products/add": "Add Product",
  "/admin/products/edit": "Edit Product",
  "/admin/metals": "Add Metal",
  "/admin/products/stock": "Stock Details",
  "/admin/products/stock/add": "Add Stock",
  "/admin/products": "Inventory",
  "/admin/billings": "Billing",
  "/admin/loans/customermanagement": "Customer Management",
  "/admin/loans/customers": "Customer Management",
  "/admin/loans/allloans": "All Loans",
  "/admin/loans/stickerprint": "Sticker Print",
  "/admin/loans/createloan": "All Loans",
  "/admin/loans/edit": "All Loans",
  "/admin/loans/details": "All Loans",
  "/admin/loans/interestmanagement": "All Loans",
  "/admin/loans/overdueloans": "Overdue Loans",
  "/admin/loans/loanreniwel": "Loan Renewal",
  "/admin/loans/goldrelease": "Gold Release",
  "/admin/loans/completeloan": "Complete Loan",
  "/admin/products/category": "Categories",
  "/admin/orders/billing": "Billing",
  "/admin/orders/shop-create": "Create Billing",
 
  "/admin/users/all": "Customers",
  "/admin/users/new": "New Users",
  
  "/admin/banners": "Banners",
  "/admin/videos": "Showcase Videos",
  "/admin/reviews": "Reviews",
  "/admin/enquiries": "Enquiries",
  "/admin/enquiries/new": "Add Enquiry",
  "/admin/enquiries/edit": "Edit Enquiry",
  "/admin/dealers": "Dealer Management",
  "/admin/dealers/purchases": "Dealer Purchases & Payables",
  "/admin/dealers/jobs": "Goldsmith Job Work",
  "/admin/dealers/refining": "Old Gold & Refining",
  "/admin/reports": "Reports",
  "/admin/settings": "Settings",
  "/admin/settings/daily-gold-rate": "Daily Gold Rate",
  "/admin/settings/receipt": "Receipt Settings",
  "/admin/profile": "Profile",
  "/admin/settings/profile": "Profile",
};

const SuperHeader = ({ onMenuClick }) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [notifications, setNotifications] = useState({ today: [], earlier: [] });
  const [unreadCount, setUnreadCount] = useState(0);
  const [platformAlerts, setPlatformAlerts] = useState([]);
  const [desktopNotificationPermission, setDesktopNotificationPermission] = useState(() => (
    !window.isSecureContext
      ? "insecure"
      : "Notification" in window ? window.Notification.permission : "unsupported"
  ));
  const [showDesktopNotificationPrompt, setShowDesktopNotificationPrompt] = useState(() => (
    window.isSecureContext
    && "Notification" in window
    && window.Notification.permission === "default"
  ));
  const [desktopNotificationError, setDesktopNotificationError] = useState("");
  const seenPlatformEvents = useRef(new Set());
  const hasLoadedPlatformEvents = useRef(false);

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [showSearchResults, setShowSearchResults] = useState(false);
  const [allSearchItems, setAllSearchItems] = useState([]);
  const searchWrapperRef = useRef(null);

  // Low stock state
  const [lowStockItems, setLowStockItems] = useState([]);
  const [showLowStock, setShowLowStock] = useState(false);
  const lowStockRef = useRef(null);

  const searchInputRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // ✅ CORRECT AUTH VALUES
  const { profileName, role, email, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();
  const normalizedRole = String(role || "").toLowerCase().replace(/[\s_-]/g, "");
  const isSuperAdmin = normalizedRole === "superadmin";

  useEffect(() => {
    if (showSearch && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 350); // wait for animation
    }
  }, [showSearch]);

  const getPageTitle = () => {
    if (location.pathname === "/superadmin/profile") {
      const tab = new URLSearchParams(location.search).get("tab");
      if (tab === "notifications") return "Notifications";
      if (tab === "security") return "Settings";
    }
    if (pageTitles[location.pathname]) return pageTitles[location.pathname];
    if (location.pathname.startsWith("/admin/enquiries/edit/")) return pageTitles["/admin/enquiries/edit"];
    if (/^\/admin\/products\/[^/]+$/.test(location.pathname)
      && !["all", "add", "stock", "category"].includes(location.pathname.split("/").at(-1))) {
      return pageTitles["/admin/products/all"];
    }
    for (const [path, title] of Object.entries(pageTitles)) {
      if (location.pathname.startsWith(path + "/")) return title;
    }
    return "Dashboard";
  };

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout error:", error);
    }
  };

  const requestBrowserNotificationPermission = async () => {
    setDesktopNotificationError("");
    if (!window.isSecureContext) {
      setDesktopNotificationPermission("insecure");
      return;
    }
    if (!("Notification" in window)) {
      setDesktopNotificationPermission("unsupported");
      return;
    }
    if (window.Notification.permission === "default") {
      try {
        const permission = await window.Notification.requestPermission();
        setDesktopNotificationPermission(permission);
      } catch (error) {
        console.error("Failed to request browser notification permission:", error);
        setDesktopNotificationError("The browser could not show its permission prompt. Check the browser's site notification settings.");
      }
    } else {
      setDesktopNotificationPermission(window.Notification.permission);
    }
  };

  const fetchNotifications = useCallback(async () => {
    try {
      if (isSuperAdmin) {
        const response = await api.get("/super-admin/dashboard/analytics");
        const analytics = response.data?.data;
        if (!Array.isArray(analytics?.recentShops) || !Array.isArray(analytics?.recentPayments)) {
          throw new Error("Dashboard analytics response is missing recent platform activity");
        }

        const events = [
          ...analytics.recentShops.map((shop) => ({
            id: `shop-${shop.id}`,
            type: "shop",
            title: "Gold shop created",
            path: `/superadmin/goldshop/${shop.id}`,
            loan_number: shop.shop_name,
            jewellery_type: shop.owner_name || shop.email || "New shop registration",
            loan_status: shop.approval_status || "pending",
            message: `${shop.shop_name || "A gold shop"} · ${shop.owner_name || shop.email || "New registration"}`,
            date: shop.created_at,
          })),
          ...analytics.recentPayments.map((payment) => {
            const paymentStatus = String(payment.payment_status || "pending").toLowerCase();
            const paymentTitle = paymentStatus === "paid"
              ? "Subscription payment received"
              : `Subscription payment ${paymentStatus}`;
            return {
              id: `payment-${payment.id}-${paymentStatus}`,
              type: "payment",
              title: paymentTitle,
              path: "/superadmin/payments",
              loan_number: payment.paymentId,
              jewellery_type: `${payment.shop_name} · ${payment.plan_name}`,
              loan_status: paymentStatus,
              principal_amount: payment.amount,
              message: `${payment.shop_name || "Gold shop"} · ${payment.plan_name || "Subscription"} · ${payment.paymentId} · ${paymentStatus} · ${formatCurrency(payment.amount || 0)}`,
              date: payment.payment_date,
            };
          })
        ].sort((first, second) => new Date(second.date).getTime() - new Date(first.date).getTime());

        const eventIds = events.map((event) => event.id);
        if (hasLoadedPlatformEvents.current) {
          const newEvents = events.filter((event) => !seenPlatformEvents.current.has(event.id));
          if (newEvents.length) {
            setPlatformAlerts((current) => [...newEvents, ...current].slice(0, 4));
            newEvents.forEach((event) => {
              if ((document.visibilityState === "hidden" || !document.hasFocus())
                && "Notification" in window
                && window.Notification.permission === "granted") {
                const options = {
                  body: event.message,
                  tag: event.id,
                  data: { path: event.path },
                };
                const showDesktopNotification = async () => {
                  if ("serviceWorker" in navigator) {
                    try {
                      const registration = await navigator.serviceWorker.ready;
                      await registration.showNotification(event.title, options);
                      return;
                    } catch (error) {
                      console.error("Failed to show service-worker platform notification:", error);
                    }
                  }

                  try {
                    const browserNotification = new window.Notification(event.title, options);
                    browserNotification.onclick = () => {
                      window.focus();
                      navigate(event.path);
                      browserNotification.close();
                    };
                  } catch (error) {
                    console.error("Failed to show platform notification:", error);
                  }
                };
                void showDesktopNotification();
              }
            });
          }
        } else {
          hasLoadedPlatformEvents.current = true;
        }
        eventIds.forEach((id) => seenPlatformEvents.current.add(id));

        const now = new Date();
        const isToday = (value) => {
          const date = new Date(value);
          return !Number.isNaN(date.getTime())
            && date.getFullYear() === now.getFullYear()
            && date.getMonth() === now.getMonth()
            && date.getDate() === now.getDate();
        };
        setNotifications({
          today: events.filter((event) => isToday(event.date)),
          earlier: events.filter((event) => !isToday(event.date))
        });
        setUnreadCount(events.length);
        return;
      }

      const response = await api.get("/loans");
      const loans = Array.isArray(response.data) ? response.data : (response.data?.loans || []);

      const activeLoans = loans.filter(l => l.loan_status === "Active" || l.loan_status === "Processing" || l.loan_status === "Pending");

      const nowLocal = new Date();
      const todayY = nowLocal.getFullYear();
      const todayM = nowLocal.getMonth();
      const todayD = nowLocal.getDate();

      const isSameDay = (dateValue) => {
        if (!dateValue) return false;
        const d = new Date(dateValue);
        if (isNaN(d.getTime())) return false;
        return (
          d.getFullYear() === todayY &&
          d.getMonth() === todayM &&
          d.getDate() === todayD
        );
      };

      const categorized = activeLoans.reduce((acc, loan) => {
        const dateVal = loan.loan_date || loan.created_at || null;
        if (isSameDay(dateVal)) {
          acc.today.push(loan);
        } else {
          acc.earlier.push(loan);
        }
        return acc;
      }, { today: [], earlier: [] });

      setNotifications(categorized);
      setUnreadCount(activeLoans.length);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  }, [isSuperAdmin, navigate]);

  // Pre-fetch products & loans for search on mount
  useEffect(() => {
    const loadSearchItems = async () => {
      try {
        const [prodRes, loanRes] = await Promise.allSettled([
          api.get("/products"),
          api.get("/loans")
        ]);

        const items = [];
        if (prodRes.status === "fulfilled" && Array.isArray(prodRes.value.data)) {
          prodRes.value.data.forEach(p => items.push({
            type: "product",
            id: p.id,
            title: p.name,
            subtitle: p.category || "Jewellery",
            meta: formatCurrency(p.mrp || p.offer_price || 0),
            path: `/admin/products/${p.id}`
          }));
        }
        if (loanRes.status === "fulfilled") {
          const loans = Array.isArray(loanRes.value.data) ? loanRes.value.data : (loanRes.value.data?.loans || []);
          loans.forEach(l => items.push({
            type: "loan",
            id: l.id,
            title: l.loan_number || `Loan #${l.id}`,
            subtitle: l.jewellery_type || "Gold Loan",
            meta: formatCurrency(l.principal_amount || 0),
            path: `/admin/loans/details/${l.id}`
          }));
        }
        setAllSearchItems(items);
      } catch (e) {
        console.error("Failed to preload search items", e);
      }
    };
    loadSearchItems();
  }, []);

  // Live search filter
  const handleSearchInput = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    if (!q.trim()) {
      setSearchResults([]);
      setShowSearchResults(false);
      return;
    }
    setSearchLoading(true);
    const lower = q.toLowerCase().trim();
    const matched = allSearchItems.filter(item => {
      return (
        item.title?.toLowerCase().includes(lower) ||
        item.subtitle?.toLowerCase().includes(lower) ||
        String(item.id).includes(lower)
      );
    }).slice(0, 6);
    setSearchResults(matched);
    setShowSearchResults(true);
    setSearchLoading(false);
  };

  const handleSearchResultClick = (item) => {
    navigate(item.path);
    setSearchQuery("");
    setSearchResults([]);
    setShowSearchResults(false);
    setShowSearch(false);
  };

  const clearSearch = () => {
    setSearchQuery("");
    setSearchResults([]);
    setShowSearchResults(false);
  };

  // Close all dropdowns on outside click
  useEffect(() => {
    const handleClickOutside = (e) => {
      // Search
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target)) {
        setShowSearchResults(false);
        // If search is open but empty, close the search bar too
        if (showSearch && !searchQuery.trim()) {
          setShowSearch(false);
        }
      }
      
      // Low Stock
      if (lowStockRef.current && !lowStockRef.current.contains(e.target)) {
        setShowLowStock(false);
      }
      
      // Notifications
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setShowNotifications(false);
      }
      
      // Profile Dropdown
      if (profileRef.current && !profileRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showSearch, searchQuery]); // Dependencies to check search state

  // Fetch low stock products
  const fetchLowStockProducts = async () => {
    try {
      const res = await api.get("/products");
      const products = Array.isArray(res.data) ? res.data : [];
      const alerts = products.filter(p => {
        const stock = parseInt(p.total_stock ?? p.stock ?? 0);
        return stock <= 10; // low stock threshold
      }).sort((a, b) => {
        const sa = parseInt(a.total_stock ?? a.stock ?? 0);
        const sb = parseInt(b.total_stock ?? b.stock ?? 0);
        return sa - sb; // worst first
      });
      setLowStockItems(alerts);
    } catch (e) {
      console.error("Failed to fetch low stock", e);
    }
  };

  useEffect(() => {
    if (isSuperAdmin) return undefined;
    const initialFetch = window.setTimeout(() => void fetchLowStockProducts(), 0);
    const interval = setInterval(fetchLowStockProducts, 60000);
    return () => {
      window.clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [isSuperAdmin]);

  useEffect(() => {
    const initialFetch = window.setTimeout(() => void fetchNotifications(), 0);
    const interval = setInterval(fetchNotifications, 30000);
    return () => {
      window.clearTimeout(initialFetch);
      clearInterval(interval);
    };
  }, [fetchNotifications]);

  useEffect(() => {
    if (!platformAlerts.length) return undefined;
    const timers = platformAlerts.map((alert) => window.setTimeout(() => {
      setPlatformAlerts((current) => current.filter((item) => item.id !== alert.id));
    }, 7000));
    return () => timers.forEach((timer) => window.clearTimeout(timer));
  }, [platformAlerts]);

  // ✅ Safe values
  const userName = profileName || "Admin";

  const profilePath = isSuperAdmin ? "/superadmin/profile" : "/admin/profile";
  const userRole = isSuperAdmin
    ? "Super Admin"
    : role
      ? role.charAt(0).toUpperCase() + role.slice(1)
      : "Administrator";

  return (
    <>
    <header className="sticky top-0 z-30 
      bg-[var(--brand-surface)]
      border-b border-[var(--brand-border)]/60
      shadow-[0_4px_30px_rgba(var(--brand-text-rgb), 0.04)]">

      <div className="flex items-center justify-between px-4 py-3 sm:px-6">

        {/* LEFT */}
        <div className="flex items-center gap-4 min-w-0">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-xl 
            bg-[var(--brand-surface)] hover:bg-[var(--brand-surface)] 
            text-[var(--brand-text)] border border-[var(--brand-border)] shadow-sm transition-all active:scale-95"
          >
            <Menu className="w-6 h-6" />
          </button>

          <div className="hidden sm:flex flex-col">
            <h1 className="text-xl sm:text-2xl font-black 
              text-[var(--brand-text)] tracking-tight truncate leading-none">
              {getPageTitle()}
            </h1>
            <p className="hidden sm:block text-[10px] text-[var(--brand-info)] font-bold uppercase tracking-[0.2em] mt-1 opacity-70">
              Hi Welcome, {userName} ({userRole})
            </p>
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-3">

          {/* SEARCH */}
          <div className="relative flex items-center" ref={searchWrapperRef}>
            <div className={`flex items-center transition-all duration-300 overflow-visible ${showSearch ? 'w-56 sm:w-72 opacity-100 mr-2' : 'w-0 opacity-0 pointer-events-none'}`}>
              <div className="relative w-full">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--brand-muted)]" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onChange={handleSearchInput}
                  onFocus={() => searchQuery && setShowSearchResults(true)}
                  placeholder="Search products, loans, customers..."
                  className="w-full bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl pl-9 pr-8 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]/20 focus:border-[var(--brand-primary)] text-[var(--brand-text)] transition-all"
                />
                {searchQuery && (
                  <button onClick={clearSearch} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)] hover:text-[var(--brand-text)]">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}

                {/* Search Results Dropdown */}
                {showSearchResults && (
                  <div className="absolute top-full left-0 right-0 mt-2 bg-[var(--brand-surface)] border border-[var(--brand-surface)] rounded-2xl shadow-2xl z-[200] overflow-hidden">
                    {searchLoading ? (
                      <div className="px-4 py-3 text-xs text-[var(--brand-muted)] font-bold">Searching...</div>
                    ) : searchResults.length > 0 ? (
                      <div className="divide-y divide-[var(--brand-surface)] max-h-[320px] overflow-y-auto">
                        <div className="px-4 py-2 bg-[var(--brand-surface)]">
                          <p className="text-[9px] font-black text-[var(--brand-muted)] uppercase tracking-widest">{searchResults.length} Result{searchResults.length > 1 ? 's' : ''} found</p>
                        </div>
                        {searchResults.map(item => (
                          <button
                            key={`${item.type}-${item.id}`}
                            onClick={() => handleSearchResultClick(item)}
                            className="w-full px-4 py-3 flex items-center gap-3 hover:bg-[var(--brand-primary)]/50 transition-all text-left group"
                          >
                            <div className={`w-9 h-9 rounded-xl ${item.type === 'product' ? 'bg-[var(--brand-gold)] text-[var(--brand-gold)]' : 'bg-[var(--brand-primary)] text-[var(--brand-primary)]'} flex items-center justify-center text-xs font-black shrink-0 shadow-sm`}>
                              {item.type === 'product' ? 'PR' : 'LN'}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs font-black text-[var(--brand-text)] truncate">{item.title}</p>
                                <span className="text-[9px] font-black text-[var(--brand-primary)] bg-[var(--brand-primary)] px-1.5 py-0.5 rounded shrink-0 uppercase">{item.type}</span>
                              </div>
                              <div className="flex items-center gap-2 mt-0.5">
                                <span className="text-[10px] text-[var(--brand-muted)] font-bold truncate">{item.subtitle}</span>
                                <span className="text-[9px] text-[var(--brand-border)]">•</span>
                                <span className="text-[10px] font-black text-[var(--brand-primary)]">{item.meta}</span>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div className="px-4 py-6 text-center">
                        <Search className="w-6 h-6 text-[var(--brand-border)] mx-auto mb-2" />
                        <p className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-widest">No results found</p>
                        <p className="text-[9px] text-[var(--brand-border)] mt-1">Try product name or loan number</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
            <button
              onClick={() => { setShowSearch(p => !p); if (showSearch) clearSearch(); }}
              className={`p-2.5 rounded-xl transition-all active:scale-95
              ${showSearch
                ? 'bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-surface)] shadow-lg shadow-emerald-900/20'
                : 'bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-surface)] shadow-md shadow-emerald-900/20 hover:shadow-lg hover:scale-105'}`}
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
          </div>

          {!isSuperAdmin && (
            <div className="relative" ref={lowStockRef}>
            <button
              onClick={() => { setShowLowStock(p => !p); setShowNotifications(false); }}
              className={`relative p-2.5 rounded-xl transition-all active:scale-95
              ${showLowStock
                ? 'bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-gold)] text-[var(--brand-surface)] shadow-lg shadow-orange-500/30'
                : 'bg-gradient-to-br from-[var(--brand-gold)] to-[var(--brand-gold)] text-[var(--brand-surface)] shadow-md shadow-orange-500/20 hover:shadow-lg hover:scale-105'}`}
              title="Low Stock Alerts"
            >
              <AlertTriangle className="w-[18px] h-[18px]" />
              {lowStockItems.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--brand-surface)] text-[9px] font-black text-[var(--brand-gold)] ring-2 ring-[var(--brand-gold)]">
                  {lowStockItems.length > 9 ? '9+' : lowStockItems.length}
                </span>
              )}
            </button>

            {showLowStock && (
              <div className="fixed bottom-4 right-4 w-[calc(100vw-2rem)] max-w-80 bg-[var(--brand-surface)] border border-[var(--brand-surface)] rounded-2xl shadow-2xl z-[70] overflow-hidden">

                  {/* Header */}
                  <div className="px-5 py-4 border-b border-[var(--brand-surface)] flex items-center justify-between bg-[var(--brand-gold)]">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="w-4 h-4 text-[var(--brand-gold)]" />
                      <h3 className="text-sm font-black text-[var(--brand-text)] uppercase tracking-tight">Low Stock</h3>
                    </div>
                    <span className="text-[10px] font-black bg-[var(--brand-gold)] text-[var(--brand-gold)] px-2.5 py-1 rounded-lg uppercase">
                      {lowStockItems.length} Alert{lowStockItems.length !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div className="max-h-[400px] overflow-y-auto divide-y divide-[var(--brand-surface)]">
                    {lowStockItems.length > 0 ? lowStockItems.map(product => {
                      const stock = parseInt(product.total_stock ?? product.stock ?? 0);
                      const isOut = stock <= 0;
                      const img = getHeaderProductImage(product);
                      return (
                        <button
                          key={product.id}
                          onClick={() => { navigate('/admin/products/stock'); setShowLowStock(false); }}
                          className="w-full px-4 py-3 flex items-center gap-3 hover:bg-[var(--brand-gold)]/40 transition-all text-left group"
                        >
                          {/* Product image */}
                          <div className="w-10 h-10 rounded-xl overflow-hidden bg-[var(--brand-surface)] border border-[var(--brand-surface)] shrink-0">
                            <img
                              src={img}
                              alt={product.name}
                              className="w-full h-full object-cover"
                              onError={(event) => {
                                event.currentTarget.onerror = null;
                                event.currentTarget.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(product.name || "Product")}&background=EDE9FE&color=7C3AED`;
                              }}
                            />
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-xs font-black text-[var(--brand-text)] truncate">{product.name}</p>
                            <p className="text-[10px] text-[var(--brand-muted)] font-bold uppercase tracking-wider truncate mt-0.5">{product.category || product.product_code || '—'}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className={`text-sm font-black ${isOut ? 'text-[var(--brand-danger)]' : 'text-[var(--brand-gold)]'}`}>
                              {stock}
                            </p>
                            <span className={`text-[8px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded ${isOut ? 'bg-[var(--brand-danger)] text-[var(--brand-danger)]' : 'bg-[var(--brand-gold)] text-[var(--brand-gold)]'
                              }`}>
                              {isOut ? 'Out' : 'Low'}
                            </span>
                          </div>
                        </button>
                      );
                    }) : (
                      <div className="px-6 py-10 text-center">
                        <Package className="mx-auto w-10 h-10 opacity-10 mb-3" />
                        <p className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-widest">All stock healthy</p>
                      </div>
                    )}
                  </div>

                  <Link
                    to="/admin/products/stock"
                    onClick={() => setShowLowStock(false)}
                    className="block w-full py-3.5 text-center text-[10px] font-black text-[var(--brand-gold)] uppercase tracking-[0.2em] bg-[var(--brand-gold)]/60 hover:bg-[var(--brand-gold)] transition-colors border-t border-[var(--brand-surface)]"
                  >
                    View Full Stock Report →
                  </Link>
                </div>
            )}
          </div>
          )}

          {/* NOTIFICATION */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => {
                void requestBrowserNotificationPermission();
                setShowNotifications((previous) => !previous);
              }}
              className={`relative p-2.5 rounded-xl transition-all active:scale-95
              ${showNotifications
                ? 'bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-surface)] shadow-lg shadow-emerald-900/20'
                : 'bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[var(--brand-surface)] shadow-md shadow-emerald-900/20 hover:shadow-lg hover:scale-105'}`}
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[var(--brand-surface)] text-[9px] font-black text-[var(--brand-primary-dark)] ring-2 ring-[var(--brand-primary)]">
                  {unreadCount}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-4 w-80 
              bg-[var(--brand-surface)] 
              border border-[var(--brand-surface)]
              rounded-2xl shadow-2xl z-50 overflow-hidden">

                  <div className="px-5 py-4 border-b border-[var(--brand-surface)] flex items-center justify-between bg-[var(--brand-surface)] sticky top-0">
                    <h3 className="text-sm font-black text-[var(--brand-text)] uppercase tracking-tight">
                      {isSuperAdmin ? "Recent Platform Activity" : "Recent Activity"}
                    </h3>
                    <span className="text-[10px] font-black bg-[var(--brand-primary)] text-[var(--brand-primary)] px-2.5 py-1 rounded-lg uppercase">
                      {(notifications.today?.length || 0) + (notifications.earlier?.length || 0)} {isSuperAdmin ? "Items" : "Active"}
                    </span>
                  </div>

                  {desktopNotificationPermission !== "granted" && (
                    <div className="border-b border-[var(--brand-surface)] bg-[var(--brand-primary)]/60 px-5 py-3">
                      {desktopNotificationPermission === "default"
                        ? <button type="button" onClick={() => void requestBrowserNotificationPermission()} className="text-xs font-bold text-[var(--brand-primary-dark)] hover:underline">Enable desktop alerts</button>
                        : <p className="text-xs leading-5 text-[var(--brand-text)]">
                          {desktopNotificationPermission === "denied"
                            ? "Notifications are blocked for this site. Allow them in your browser's site settings, then reload."
                            : desktopNotificationPermission === "insecure"
                              ? "Browser alerts require HTTPS (or localhost). Open this site using a secure address."
                              : "This browser does not support desktop notifications."}
                        </p>}
                      {desktopNotificationError && <p role="alert" className="mt-1 text-xs text-[var(--brand-danger)]">{desktopNotificationError}</p>}
                    </div>
                  )}

                  <div className="max-h-[450px] overflow-y-auto custom-scrollbar">
                    {notifications.today?.length > 0 || notifications.earlier?.length > 0 ? (
                      <div className="divide-y divide-[var(--brand-surface)]">
                        {/* Today Section */}
                        {notifications.today?.length > 0 && (
                          <>
                            <div className="px-5 py-2 bg-[var(--brand-surface)]/50 sticky top-0 z-10 backdrop-blur-sm">
                              <p className="text-[9px] font-black text-[var(--brand-primary)] uppercase tracking-[0.2em]">
                                {isSuperAdmin ? "Today's activity" : "Today's Loans"}
                              </p>
                            </div>
                            {notifications.today.map((loan) => (
                              <button
                                key={loan.id}
                                onClick={() => {
                                  navigate(isSuperAdmin ? loan.path : `/admin/loans/details/${loan.id}`);
                                  setShowNotifications(false);
                                }}
                                className="w-full px-5 py-4 flex items-start gap-4 hover:bg-[var(--brand-primary)]/30 transition-all text-left group"
                              >
                                <div className="w-10 h-10 rounded-xl bg-[var(--brand-gold)]/60 flex items-center justify-center text-[var(--brand-gold)] shrink-0 group-hover:scale-110 transition-transform shadow-sm">
                                  {isSuperAdmin
                                    ? loan.type === "shop" ? <Store className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />
                                    : <Package className="w-5 h-5" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <p className="text-sm font-black text-[var(--brand-text)] tracking-tight">{loan.loan_number || `#GL-${loan.id}`}</p>
                                    {loan.principal_amount != null && (
                                      <p className="text-[12px] text-[var(--brand-primary)] font-black">{formatCurrency(loan.principal_amount)}</p>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <p className="text-[10px] text-[var(--brand-muted)] font-bold truncate">
                                      {loan.jewellery_type || "Gold Loan"}
                                    </p>
                                    <span className="text-[9px] bg-[var(--brand-primary)] text-[var(--brand-primary)] font-black px-1.5 py-0.5 rounded uppercase">
                                      {loan.loan_status || "Active"}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            ))}
                          </>
                        )}

                        {/* Earlier Section */}
                        {notifications.earlier?.length > 0 && (
                          <>
                            <div className="px-5 py-2 bg-[var(--brand-surface)]/50 sticky top-0 z-10 backdrop-blur-sm">
                              <p className="text-[9px] font-black text-[var(--brand-muted)] uppercase tracking-[0.2em]">
                                {isSuperAdmin ? "Earlier activity" : "Active Records"}
                              </p>
                            </div>
                            {notifications.earlier.map((loan) => (
                              <button
                                key={loan.id}
                                onClick={() => {
                                  navigate(isSuperAdmin ? loan.path : `/admin/loans/details/${loan.id}`);
                                  setShowNotifications(false);
                                }}
                                className="w-full px-5 py-4 flex items-start gap-4 hover:bg-[var(--brand-surface)] transition-all text-left group opacity-80 hover:opacity-100"
                              >
                                <div className="w-10 h-10 rounded-xl bg-[var(--brand-surface)] flex items-center justify-center text-[var(--brand-muted)] shrink-0 group-hover:scale-110 transition-transform">
                                  {isSuperAdmin
                                    ? loan.type === "shop" ? <Store className="w-5 h-5" /> : <CreditCard className="w-5 h-5" />
                                    : <Package className="w-5 h-5" />}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <p className="text-sm font-black text-[var(--brand-text)] tracking-tight">{loan.loan_number || `#GL-${loan.id}`}</p>
                                    {loan.principal_amount != null && (
                                      <p className="text-[12px] text-[var(--brand-text)] font-black">{formatCurrency(loan.principal_amount)}</p>
                                    )}
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <p className="text-[10px] text-[var(--brand-muted)] font-bold truncate">
                                      {loan.jewellery_type || "Gold Loan"}
                                    </p>
                                    <span className="text-[9px] bg-[var(--brand-surface)] text-[var(--brand-muted)] font-black px-1.5 py-0.5 rounded uppercase">
                                      {loan.loan_status || "Active"}
                                    </span>
                                  </div>
                                </div>
                              </button>
                            ))}
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="px-6 py-12 text-center text-[var(--brand-muted)]">
                        <Package className="mx-auto w-12 h-12 opacity-10 mb-3" />
                        <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-50">
                          {isSuperAdmin ? "No recent platform activity" : "No pending notifications"}
                        </p>
                      </div>
                    )}
                  </div>

                  <Link
                    to={isSuperAdmin ? "/superadmin/goldshop" : "/admin/loans/allloans"}
                    onClick={() => setShowNotifications(false)}
                    className="block w-full py-3.5 text-center text-[10px] font-black text-[var(--brand-primary-dark)] uppercase tracking-[0.2em] bg-[var(--brand-primary)]/60 hover:bg-[var(--brand-primary)] transition-colors border-t border-[var(--brand-surface)]"
                  >
                    {isSuperAdmin ? "Manage Gold Shops" : "View All Loans"} →
                  </Link>
                </div>
            )}
          </div>

          {/* FULLSCREEN TOGGLE */}
          <button
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
              } else {
                document.exitFullscreen().catch(() => {});
              }
            }}
            className="hidden sm:flex p-2.5 rounded-xl border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)] transition-all active:scale-95 items-center justify-center shadow-sm"
            title="Toggle Fullscreen"
          >
            <Maximize className="w-[18px] h-[18px]" />
          </button>

          {/* PROFILE */}
          <div className="relative" ref={profileRef}>
            <button
              onClick={() => setShowDropdown(p => !p)}
              className={`flex items-center gap-2.5 px-2.5 py-2 rounded-2xl transition-all active:scale-95
              ${showDropdown
                ? 'bg-[var(--brand-primary)] border border-[var(--brand-primary)] shadow-md'
                : 'bg-[var(--brand-surface)] border border-[var(--brand-border)] hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)]'}`}
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] flex items-center justify-center text-[var(--brand-surface)] text-xs font-black shadow-md shadow-emerald-900/20">
                {userName.charAt(0).toUpperCase()}
              </div>

              <div className="hidden md:block text-left leading-tight">
                <p className="text-xs font-black text-[var(--brand-text)]">
                  {userName}
                </p>
                <p className="text-[9px] text-[var(--brand-primary)] font-bold uppercase tracking-widest opacity-90">
                  {userRole}
                </p>
              </div>

              <ChevronDown
                className={`hidden sm:block w-3.5 h-3.5 text-[var(--brand-muted)] transition-transform duration-300
                ${showDropdown ? "rotate-180" : ""}`}
              />
            </button>

            {showDropdown && (
              <div className="absolute right-0 mt-4 w-52
                  bg-[var(--brand-surface)] 
                  border border-[var(--brand-surface)]
                  rounded-2xl shadow-2xl z-50 p-2 overflow-hidden">

                  <div className="px-3 py-2 border-b border-[var(--brand-surface)] mb-1">
                    <p className="text-sm font-semibold text-[var(--brand-text)]">
                      {userName}
                    </p>
                    <p className="text-xs text-[var(--brand-text)]/60">
                      {email}
                    </p>
                  </div>

                  <Link
                    to={profilePath}
                    onClick={() => setShowDropdown(false)}
                    className="flex items-center gap-3 px-3 py-2.5 
                    rounded-xl hover:bg-[var(--brand-primary)] hover:text-[var(--brand-primary-dark)]
                    text-sm text-[var(--brand-text)] transition font-bold"
                  >
                    <User className="w-4 h-4 opacity-50" /> Profile
                  </Link>

                  <Link
                    to={isSuperAdmin ? "/superadmin/profile?tab=security" : "/admin/settings"}
                    onClick={() => setShowDropdown(false)}
                    className="flex items-center gap-3 px-3 py-2.5 
                    rounded-xl hover:bg-[var(--brand-primary)] hover:text-[var(--brand-primary-dark)]
                    text-sm text-[var(--brand-text)] transition font-bold"
                  >
                    <Settings className="w-4 h-4 opacity-50" /> All Settings
                  </Link>

                  <button
                    onClick={handleLogout}
                    className="flex items-center gap-3 px-3 py-2 
                    rounded-xl hover:bg-[var(--brand-danger)]/20 
                    text-sm text-[var(--brand-danger)] w-full transition"
                  >
                    <LogOut className="w-4 h-4" /> Logout
                  </button>
                </div>
            )}
          </div>
        </div>
      </div>
      {isSuperAdmin && platformAlerts.length > 0 && (
        <div className="fixed bottom-5 right-5 z-[100] flex w-[min(24rem,calc(100vw-2.5rem))] flex-col gap-3">
          {platformAlerts.map((alert) => (
            <div
              key={alert.id}
              role="status"
              aria-live="polite"
              className="flex items-start gap-3 rounded-2xl border border-[var(--brand-primary)] bg-[var(--brand-surface)] p-4 shadow-[0_16px_50px_rgba(var(--brand-text-rgb), 0.2)]"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
                {alert.type === "shop"
                  ? <Store className="h-5 w-5" />
                  : <CreditCard className="h-5 w-5" />}
              </div>
              <button
                type="button"
                onClick={() => {
                  navigate(alert.path);
                  setPlatformAlerts((current) => current.filter((item) => item.id !== alert.id));
                }}
                className="min-w-0 flex-1 text-left"
              >
                <p className="text-sm font-extrabold text-[var(--brand-text)]">{alert.title}</p>
                <p className="mt-1 truncate text-xs font-medium text-[var(--brand-text)]">{alert.message}</p>
                <p className="mt-2 text-[10px] font-black uppercase tracking-wider text-[var(--brand-primary)]">Open activity</p>
              </button>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setPlatformAlerts((current) => current.filter((item) => item.id !== alert.id))}
                className="rounded-lg p-1 text-[var(--brand-muted)] transition hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      )}
      {showDesktopNotificationPrompt && isSuperAdmin && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-[var(--brand-text)]/50 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="superadmin-desktop-notification-title"
            className="w-full max-w-md rounded-2xl bg-[var(--brand-surface)] p-6 shadow-2xl"
          >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--brand-primary)] text-[var(--brand-primary)]">
              <Bell className="h-6 w-6" />
            </div>
            <h2 id="superadmin-desktop-notification-title" className="text-lg font-black text-[var(--brand-text)]">
              Enable superadmin desktop alerts?
            </h2>
            <p className="mt-2 text-sm leading-6 text-[var(--brand-text)]">
              Get notified when an admin creates a new loan, even while you are working in another app.
            </p>
            {desktopNotificationError && (
              <p role="alert" className="mt-3 text-sm text-[var(--brand-danger)]">{desktopNotificationError}</p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowDesktopNotificationPrompt(false)}
                className="rounded-xl px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] hover:bg-[var(--brand-surface)]"
              >
                Not now
              </button>
              <button
                type="button"
                onClick={() => {
                  void requestBrowserNotificationPermission();
                  setShowDesktopNotificationPrompt(false);
                }}
                className="rounded-xl bg-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] hover:bg-[var(--brand-primary-dark)]"
              >
                Enable notifications
              </button>
            </div>
          </section>
        </div>
      )}
    </header>
    </>
  );
};

export default SuperHeader;
