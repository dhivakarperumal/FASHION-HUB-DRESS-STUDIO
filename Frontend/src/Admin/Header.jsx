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
  ShoppingBag,
  Package,
  X,
  AlertTriangle,
  TrendingDown,
  Maximize,
} from "lucide-react";

import { useAuth } from "../PrivateRouter/AuthContext";
import { formatCurrency } from "../utils/currency";
import { AdminSkeletonBlock } from "./Components/AdminSkeletons";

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
  "/admin": "Dashboard",
  "/admin/customer-view-products": "Customer View Dresses",
  "/admin/products/all": "All Dresses",
  "/admin/products/add": "Add Dress",
  "/admin/products/edit": "Edit Dress",
  "/admin/metals": "Fabrics & Materials",
  "/admin/products/stock": "Dress Stock",
  "/admin/products/stock/add": "Add Dress Stock",
  "/admin/products": "Dress Inventory",
  "/admin/billings": "Billing",
  "/admin/tack-orders": "New Orders",
  "/admin/tackAllOrders": "All Orders",
  "/admin/orders/new": "New Orders",
  "/admin/orders/all": "All Orders",
  "/admin/orders/delivered": "Delivered Orders",
  "/admin/orders/cancelled": "Cancelled Orders",
  "/admin/products/category": "Categories",
  "/admin/orders/billing": "Billing",
  "/admin/orders/shop-create": "Create Billing",
  "/admin/users/management": "User Management",
  "/admin/users/all": "Customers",
  "/admin/users/new": "New Users",
  "/admin/banners": "Offers & Banners",
  "/admin/videos": "Showcase Videos",
  "/admin/reviews": "Reviews",
  "/admin/enquiries": "Enquiries",
  "/admin/enquiries/new": "Add Enquiry",
  "/admin/enquiries/edit": "Edit Enquiry",
  "/admin/reports": "Reports",
  "/admin/settings": "Settings",
  "/admin/funds": "Fund Management",
  "/admin/settings/receipt": "Receipt Settings",
  "/admin/settings/codes": "Code Generation",
  "/admin/settings/tax": "Tax Settings",
  "/admin/settings/delivery": "Delivery Charges",
  "/admin/profile": "Profile",
  "/admin/settings/profile": "Profile",
};

const Header = ({
  onMenuClick,
  showMenuButton = true,
  productSearch,
  onProductSearchChange
}) => {
  const [showDropdown, setShowDropdown] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showSearch, setShowSearch] = useState(false);
  const [notifications, setNotifications] = useState({ today: [], earlier: [] });
  const [unreadCount, setUnreadCount] = useState(0);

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
  const notifiedLowStockProductIds = useRef(new Set());
  const currentLowStockItems = useRef([]);
  const [desktopNotificationPermission, setDesktopNotificationPermission] = useState(() => (
    !window.isSecureContext
      ? "insecure"
      : "Notification" in window ? window.Notification.permission : "unsupported"
  ));
  const [desktopNotificationError, setDesktopNotificationError] = useState("");

  const searchInputRef = useRef(null);
  const notifRef = useRef(null);
  const profileRef = useRef(null);

  // ✅ CORRECT AUTH VALUES
  const { profileName, role, email, logout } = useAuth();

  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (showSearch && searchInputRef.current) {
      setTimeout(() => searchInputRef.current?.focus(), 350); // wait for animation
    }
  }, [showSearch]);

  const getPageTitle = () => {
    if (pageTitles[location.pathname]) return pageTitles[location.pathname];
    if (location.pathname.startsWith("/admin/customer-view-products/")) return "Product Details";
    if (location.pathname.startsWith("/admin/enquiries/edit/")) return pageTitles["/admin/enquiries/edit"];
    if (/^\/admin\/products\/[^/]+$/.test(location.pathname)
      && !["all", "add", "stock", "category"].includes(location.pathname.split("/").at(-1))) {
      return "Product Details";
    }
    if (/^\/admin\/orders\/[^/]+$/.test(location.pathname)
      && !["new", "all", "delivered", "cancelled", "shop-create", "billing"].includes(location.pathname.split("/").at(-1))) {
      return "Order Details";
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

  const showLowStockDesktopNotification = useCallback(async (products) => {
    if (!products.length
      || !window.isSecureContext
      || !("Notification" in window)
      || window.Notification.permission !== "granted") return;

    const productsToNotify = products.filter(product => (
      !notifiedLowStockProductIds.current.has(String(product.id))
    ));
    if (!productsToNotify.length) return;

    const productIds = productsToNotify.map(product => String(product.id));
    productIds.forEach(id => notifiedLowStockProductIds.current.add(id));

    const productNames = productsToNotify.slice(0, 3).map(product => {
      const stock = parseInt(product.total_stock ?? product.stock ?? 0);
      return `${product.name || "Product"} (${stock})`;
    });
    const additionalCount = productsToNotify.length - productNames.length;
    const productSummary = additionalCount > 0
      ? `${productNames.join(", ")}, and ${additionalCount} more`
      : productNames.join(", ");
    const options = {
      body: `${productsToNotify.length} product${productsToNotify.length === 1 ? "" : "s"} need attention: ${productSummary}`,
      tag: "admin-low-stock-alert",
      data: { path: "/admin/products/stock" }
    };

    let delivered = false;
    if ("serviceWorker" in navigator) {
      try {
        const registration = await navigator.serviceWorker.ready;
        await registration.showNotification("Low stock alert", options);
        delivered = true;
      } catch (error) {
        console.error("Failed to show service-worker low-stock notification:", error);
      }
    }

    if (!delivered) {
      try {
        const browserNotification = new window.Notification("Low stock alert", options);
        browserNotification.onclick = () => {
          window.focus();
          navigate("/admin/products/stock");
          browserNotification.close();
        };
        delivered = true;
      } catch (error) {
        console.error("Failed to show low-stock notification:", error);
      }
    }

    if (!delivered) {
      productIds.forEach(id => notifiedLowStockProductIds.current.delete(id));
    }
  }, [navigate]);

  const requestDesktopNotificationPermission = async () => {
    setDesktopNotificationError("");
    if (!window.isSecureContext) {
      setDesktopNotificationPermission("insecure");
      return;
    }
    if (!("Notification" in window)) {
      setDesktopNotificationPermission("unsupported");
      return;
    }
    let permission = window.Notification.permission;
    if (permission === "default") {
      try {
        permission = await window.Notification.requestPermission();
        setDesktopNotificationPermission(permission);
      } catch (error) {
        console.error("Failed to request browser notification permission:", error);
        setDesktopNotificationError("The browser could not show its permission prompt. Check the browser's site notification settings.");
      }
    } else {
      setDesktopNotificationPermission(window.Notification.permission);
    }
    if (permission === "granted") {
      void showLowStockDesktopNotification(lowStockItems);
    }
  };

  const fetchNotifications = useCallback(async () => {
    try {
      const response = await api.get("/dashboard");
      const orders = Array.isArray(response.data?.recentOrders) ? response.data.recentOrders : [];
      const activeOrders = orders.filter((order) => ["Pending", "Processing", "Shipped"].includes(order.status));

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

      const categorized = activeOrders.reduce((acc, order) => {
        if (isSameDay(order.date)) {
          acc.today.push(order);
        } else {
          acc.earlier.push(order);
        }
        return acc;
      }, { today: [], earlier: [] });

      setNotifications(categorized);
      setUnreadCount(activeOrders.length);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  }, []);

  // Pre-fetch dresses & categories for search on mount
  useEffect(() => {
    if (location.pathname === "/admin/tack-orders") return;

    const loadSearchItems = async () => {
      try {
        const [prodRes, catRes] = await Promise.allSettled([
          api.get("/products/mine"),
          api.get("/categories/manage")
        ]);

        const items = [];
        if (prodRes.status === "fulfilled" && Array.isArray(prodRes.value.data?.products)) {
          prodRes.value.data.products.forEach((p) => items.push({
            type: "dress",
            id: p.id,
            title: p.name,
            subtitle: [p.category, p.gender].filter(Boolean).join(" · ") || "Dress",
            meta: formatCurrency(p.sellingPrice || p.mrp || 0),
            path: `/admin/products/${p.id}`
          }));
        }
        if (catRes.status === "fulfilled" && Array.isArray(catRes.value.data)) {
          catRes.value.data.forEach((c) => items.push({
            type: "category",
            id: c.id,
            title: c.name,
            subtitle: "Dress Category",
            meta: `${c.totalProducts ?? 0} dresses`,
            path: "/admin/products/category"
          }));
        }
        setAllSearchItems(items);
      } catch (e) {
        console.error("Failed to preload search items", e);
      }
    };
    loadSearchItems();
  }, [location.pathname]);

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
  const fetchLowStockProducts = useCallback(async () => {
    try {
      const res = await api.get("/products/mine");
      const products = Array.isArray(res.data?.products) ? res.data.products : [];
      const alerts = products.filter(p => {
        const stock = parseInt(p.total_stock ?? p.stock ?? 0);
        return stock <= 10; // low stock threshold
      }).sort((a, b) => {
        const sa = parseInt(a.total_stock ?? a.stock ?? 0);
        const sb = parseInt(b.total_stock ?? b.stock ?? 0);
        return sa - sb; // worst first
      });
      currentLowStockItems.current = alerts;
      const currentLowStockIds = new Set(alerts.map(product => String(product.id)));
      notifiedLowStockProductIds.current.forEach(id => {
        if (!currentLowStockIds.has(id)) notifiedLowStockProductIds.current.delete(id);
      });
      setLowStockItems(alerts);
      void showLowStockDesktopNotification(alerts);
    } catch (e) {
      console.error("Failed to fetch low stock", e);
    }
  }, [showLowStockDesktopNotification]);

  useEffect(() => {
    fetchLowStockProducts();
    const interval = setInterval(fetchLowStockProducts, 60000); // refresh every 1 min
    return () => clearInterval(interval);
  }, [fetchLowStockProducts]);

  useEffect(() => {
    const refreshNotificationPermission = () => {
      const permission = !window.isSecureContext
        ? "insecure"
        : "Notification" in window ? window.Notification.permission : "unsupported";
      setDesktopNotificationPermission(permission);
      if (permission === "granted") {
        void showLowStockDesktopNotification(currentLowStockItems.current);
      }
    };

    window.addEventListener("focus", refreshNotificationPermission);
    document.addEventListener("visibilitychange", refreshNotificationPermission);
    return () => {
      window.removeEventListener("focus", refreshNotificationPermission);
      document.removeEventListener("visibilitychange", refreshNotificationPermission);
    };
  }, [showLowStockDesktopNotification]);

  useEffect(() => {
    fetchNotifications();
    const interval = window.setInterval(fetchNotifications, 30000);
    const refreshWhenActive = () => {
      if (document.visibilityState === "visible") fetchNotifications();
    };
    window.addEventListener("focus", refreshWhenActive);
    document.addEventListener("visibilitychange", refreshWhenActive);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshWhenActive);
      document.removeEventListener("visibilitychange", refreshWhenActive);
    };
  }, [fetchNotifications]);

  const handleNotificationClick = (orderId) => {
    navigate(`/admin/orders/${orderId}`);
    setShowNotifications(false);
  };

  // ✅ Safe values
  const userName = profileName || "Admin";

  const userRole =
    role
      ? role.charAt(0).toUpperCase() + role.slice(1)
      : "Administrator";

  return (
    <header className="sticky top-0 z-30 
      bg-[var(--brand-surface)]
      border-b border-[var(--brand-border)]/60
      shadow-[0_4px_30px_rgba(var(--brand-text-rgb), 0.04)]">

      <div className="flex items-center justify-between px-4 py-3 sm:px-6">

        {/* LEFT */}
        <div className="flex items-center gap-4 min-w-0">
          {showMenuButton && (
            <button
              onClick={onMenuClick}
              className="lg:hidden p-2 rounded-xl
              bg-[var(--brand-surface)] hover:bg-[var(--brand-surface)]
              text-[var(--brand-text)] border border-[var(--brand-border)] shadow-sm transition-all active:scale-95"
            >
              <Menu className="w-6 h-6" />
            </button>
          )}
          <div className="hidden sm:flex flex-col">
            <h1 className="text-xl sm:text-2xl font-black 
              text-[var(--brand-text)] tracking-tight truncate leading-none">
              {getPageTitle()}
            </h1>
            <p className="hidden sm:block text-[10px] text-[var(--brand-muted)] font-bold uppercase tracking-[0.2em] mt-1">
              Hi Welcome, {userName} ({userRole})
            </p>
          </div>
        </div>

        {/* RIGHT */}
        <div className="flex items-center gap-3">

          {/* SEARCH */}
          {productSearch !== undefined && (
            <div className="relative w-36 sm:w-56 lg:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--brand-muted)]" />
              <input
                type="search"
                value={productSearch}
                onChange={(event) => onProductSearchChange(event.target.value)}
                placeholder="Search products..."
                aria-label="Search products"
                className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] py-2.5 pl-9 pr-3 text-sm text-[var(--brand-text)] outline-none transition focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]/20"
              />
            </div>
          )}
          {productSearch === undefined && (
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
                  placeholder="Search dresses, categories..."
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
                      <div className="space-y-3 px-4 py-3" role="status" aria-label="Searching admin catalog">
                        {[0, 1, 2].map((item) => (
                          <div key={item} aria-hidden="true" className="flex items-center gap-3">
                            <AdminSkeletonBlock className="h-9 w-9 shrink-0 rounded-xl" />
                            <div className="flex-1 space-y-2">
                              <AdminSkeletonBlock className="h-3 w-3/4" />
                              <AdminSkeletonBlock className="h-3 w-1/3" />
                            </div>
                          </div>
                        ))}
                      </div>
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
                            <div className={`w-9 h-9 rounded-xl ${item.type === 'dress' ? 'bg-[var(--brand-gold)] text-[var(--brand-gold)]' : 'bg-[var(--brand-primary)] text-[var(--brand-primary)]'} flex items-center justify-center text-xs font-black shrink-0 shadow-sm`}>
                              {item.type === 'dress' ? 'DR' : 'CT'}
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
                        <p className="text-[9px] text-[var(--brand-border)] mt-1">Try dress name or category</p>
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
          )}

          {/* LOW STOCK ALERT */}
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

                  {desktopNotificationPermission !== "granted" && (
                    <div className="border-b border-[var(--brand-gold)] bg-[var(--brand-gold)]/60 px-5 py-3">
                      {desktopNotificationPermission === "default"
                        ? <button type="button" onClick={() => void requestDesktopNotificationPermission()} className="text-xs font-bold text-[var(--brand-gold)] hover:underline">Enable desktop low-stock alerts</button>
                        : <p className="text-xs leading-5 text-[var(--brand-text)]">
                          {desktopNotificationPermission === "denied"
                            ? "Desktop alerts are blocked. Allow notifications in your browser's site settings."
                            : desktopNotificationPermission === "insecure"
                              ? "Desktop alerts require HTTPS (or localhost)."
                              : "This browser does not support desktop notifications."}
                        </p>}
                      {desktopNotificationError && <p role="alert" className="mt-1 text-xs text-[var(--brand-danger)]">{desktopNotificationError}</p>}
                    </div>
                  )}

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

          {/* NOTIFICATION */}
          <div className="relative" ref={notifRef}>
            <button
              type="button"
              onClick={() => setShowNotifications(p => !p)}
              aria-label="Notifications"
              aria-expanded={showNotifications}
              aria-controls="admin-notifications-panel"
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
              <div id="admin-notifications-panel" className="fixed left-2 right-2 top-20 z-[70] flex max-h-[calc(100dvh-6rem)] flex-col
              bg-[var(--brand-surface)] 
              border border-[var(--brand-surface)]
              rounded-2xl shadow-2xl overflow-hidden sm:absolute sm:left-auto sm:right-0 sm:top-full sm:mt-4 sm:max-h-[calc(100dvh-7rem)] sm:w-80">

                  <div className="shrink-0 px-5 py-4 border-b border-[var(--brand-surface)] flex items-center justify-between bg-[var(--brand-surface)]">
                    <h3 className="text-base font-black text-[var(--brand-text)] uppercase tracking-tight sm:text-sm">
                      Recent Activity
                    </h3>
                    <span className="text-[11px] font-black bg-[var(--brand-primary)] text-[var(--brand-surface)] px-2.5 py-1 rounded-lg uppercase">
                      {(notifications.today?.length || 0) + (notifications.earlier?.length || 0)} Active
                    </span>
                  </div>

                  <div className="min-h-0 max-h-[450px] flex-1 overflow-y-auto custom-scrollbar">
                    {notifications.today?.length > 0 || notifications.earlier?.length > 0 ? (
                      <div className="divide-y divide-[var(--brand-surface)]">
                        {/* Today Section */}
                        {notifications.today?.length > 0 && (
                          <>
                            <div className="px-5 py-2 bg-[var(--brand-surface)]/50 sticky top-0 z-10 backdrop-blur-sm">
                              <p className="text-[10px] font-black text-[var(--brand-primary)] uppercase tracking-[0.2em]">Today&apos;s Orders</p>
                            </div>
                            {notifications.today.map((order) => (
                              <button
                                key={order.id}
                                onClick={() => { navigate("/admin/orders/all"); setShowNotifications(false); }}
                                className="w-full px-5 py-4 flex items-start gap-4 hover:bg-emerald-50/30 transition-all text-left group"
                              >
                                <div className="w-10 h-10 rounded-xl bg-[var(--brand-gold)]/60 flex items-center justify-center text-[var(--brand-gold)] shrink-0 group-hover:scale-110 transition-transform shadow-sm">
                                  <ShoppingBag className="w-5 h-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <p className="text-base font-black text-[var(--brand-text)] tracking-tight sm:text-sm">{order.id}</p>
                                    <p className="text-sm text-[var(--brand-primary)] font-black">{formatCurrency(order.amount || 0)}</p>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <p className="text-xs text-[var(--brand-text)] font-bold truncate">
                                      {order.customer || "Dress Order"}
                                    </p>
                                    <span className="text-[10px] bg-[var(--brand-primary)] text-[var(--brand-surface)] font-black px-1.5 py-0.5 rounded uppercase">
                                      {order.status || "Pending"}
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
                              <p className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-[0.2em]">Active Orders</p>
                            </div>
                            {notifications.earlier.map((order) => (
                              <button
                                key={order.id}
                                onClick={() => { navigate("/admin/orders/all"); setShowNotifications(false); }}
                                className="w-full px-5 py-4 flex items-start gap-4 hover:bg-[var(--brand-surface)] transition-all text-left group opacity-80 hover:opacity-100"
                              >
                                <div className="w-10 h-10 rounded-xl bg-[var(--brand-surface)] flex items-center justify-center text-[var(--brand-muted)] shrink-0 group-hover:scale-110 transition-transform">
                                  <ShoppingBag className="w-5 h-5" />
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center justify-between mb-0.5">
                                    <p className="text-base font-black text-[var(--brand-text)] tracking-tight sm:text-sm">{order.id}</p>
                                    <p className="text-sm text-[var(--brand-text)] font-black">{formatCurrency(order.amount || 0)}</p>
                                  </div>
                                  <div className="flex items-center justify-between">
                                    <p className="text-xs text-[var(--brand-text)] font-bold truncate">
                                      {order.customer || "Dress Order"}
                                    </p>
                                    <span className="text-[10px] bg-[var(--brand-surface)] text-[var(--brand-muted)] font-black px-1.5 py-0.5 rounded uppercase">
                                      {order.status || "Pending"}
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
                        <ShoppingBag className="mx-auto w-12 h-12 opacity-10 mb-3" />
                        <p className="text-[11px] font-black uppercase tracking-[0.2em] opacity-70">
                          No pending dress orders
                        </p>
                      </div>
                    )}
                  </div>

                  <Link
                    to="/admin/orders/all"
                    onClick={() => setShowNotifications(false)}
                    className="block w-full shrink-0 py-3.5 text-center text-[11px] font-black text-[var(--brand-primary-dark)] uppercase tracking-[0.2em] bg-[var(--brand-primary)]/60 hover:bg-[var(--brand-primary)] transition-colors border-t border-[var(--brand-surface)]"
                  >
                    View All Orders →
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
              className={`group flex items-center gap-2.5 px-2.5 py-2 rounded-2xl transition-all active:scale-95
              ${showDropdown
                ? 'bg-[var(--brand-primary)] border border-[var(--brand-primary)] shadow-md'
                : 'bg-[var(--brand-surface)] border border-[var(--brand-border)] hover:bg-[var(--brand-primary)] hover:border-[var(--brand-primary)]'}`}
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] flex items-center justify-center text-[var(--brand-surface)] text-xs font-black shadow-md shadow-emerald-900/20">
                {userName.charAt(0).toUpperCase()}
              </div>

              <div className="hidden md:block text-left leading-tight">
                <p className={`text-xs font-black transition-colors ${showDropdown ? "text-[var(--brand-surface)]" : "text-[var(--brand-text)] group-hover:text-[var(--brand-surface)]"}`}>
                  {userName}
                </p>
                <p className={`text-[9px] font-bold uppercase tracking-widest transition-colors ${showDropdown ? "text-[var(--brand-gold-light)]" : "text-[var(--brand-primary)] group-hover:text-[var(--brand-gold-light)]"}`}>
                  {userRole}
                </p>
              </div>

              <ChevronDown
                className={`hidden sm:block w-3.5 h-3.5 transition-all duration-300
                ${showDropdown ? "rotate-180 text-[var(--brand-surface)]" : "text-[var(--brand-muted)] group-hover:text-[var(--brand-surface)]"}`}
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
                    to="/admin/profile"
                    className="flex items-center gap-3 px-3 py-2.5 
                    group rounded-xl hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]
                    text-sm text-[var(--brand-text)] transition font-bold"
                  >
                    <User className="w-4 h-4 text-[var(--brand-muted)] transition-colors group-hover:text-[var(--brand-gold-light)]" /> Profile
                  </Link>

                  <Link
                    to="/admin/settings"
                    onClick={() => setShowDropdown(false)}
                    className="flex items-center gap-3 px-3 py-2.5 
                    group rounded-xl hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]
                    text-sm text-[var(--brand-text)] transition font-bold"
                  >
                    <Settings className="w-4 h-4 text-[var(--brand-muted)] transition-colors group-hover:text-[var(--brand-gold-light)]" /> All Settings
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
    </header>
  );
};

export default Header;
