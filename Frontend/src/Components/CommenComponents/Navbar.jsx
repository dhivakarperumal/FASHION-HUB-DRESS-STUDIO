
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Heart,
  Search,
  ShoppingBag,
  UserRound,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Menu,
  X,
  Shirt,
  LogOut,
  Mail,
  PackageSearch,
  ShieldCheck,
} from "lucide-react";
import {
  RiDiscountPercentFill,
  RiDiscountPercentLine,
  RiHomeHeartFill,
  RiHomeHeartLine,
  RiLayoutGridFill,
  RiLayoutGridLine,
  RiPagesFill,
  RiPagesLine,
  RiPhoneLine,
  RiShieldCheckLine,
  RiSparkling2Line,
  RiStore2Fill,
  RiStore2Line,
} from "react-icons/ri";
import PageContainer from "./PageContainer";
import CartDrawer from "./CartDrawer";
import WishlistDrawer from "./WishlistDrawer";
import { useAuth } from "../../PrivateRouter/AuthContext";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { categoriesWithProducts, getCategorySubcategories } from "../../utils/categoryFilters";
import api from "../../api";
import { getProductImageUrl } from "../Home/productDisplay";
import { SkeletonBlock } from "./Skeletons";

const INFO_PAGES = [
  { label: "About Us", to: "/about", Icon: RiSparkling2Line },
  { label: "Offers", to: "/offers", Icon: RiDiscountPercentLine, ActiveIcon: RiDiscountPercentFill },
  { label: "Contact Us", to: "/contactus", Icon: RiPhoneLine },
  { label: "Privacy Policy", to: "/privacy-policy", Icon: RiShieldCheckLine },
];

const PAGE_MENU_ITEMS = INFO_PAGES.filter(({ to }) =>
  ["/about", "/contactus", "/privacy-policy"].includes(to)
);
const DIRECT_INFO_PAGE = INFO_PAGES.find(({ to }) => to === "/offers");

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, profileName } = useAuth();
  const { cartCount, cartOpen, setCartOpen, wishlist } = useContext(StoreContext);

  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [navbarProducts, setNavbarProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchProductsLoading, setSearchProductsLoading] = useState(true);
  const [searchProductsError, setSearchProductsError] = useState("");
  const [orderCountState, setOrderCountState] = useState({ userKey: null, count: 0 });
  const searchInputRef = useRef(null);
  const orderUserKey = user?.id ?? user?.user_id ?? user?.email ?? user?.username ?? null;

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const role = String(user?.role || "").trim().toLowerCase();
    if (!orderUserKey || role === "admin" || role === "superadmin") return undefined;

    const controller = new AbortController();
    const loadOrderCount = async () => {
      try {
        const { data } = await api.get("/orders/my", { signal: controller.signal });
        if (!Array.isArray(data)) {
          throw new TypeError("The customer orders response must be a list.");
        }
        if (!controller.signal.aborted) {
          setOrderCountState({ userKey: orderUserKey, count: data.length });
        }
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load navbar order count:", error);
        }
      }
    };

    void loadOrderCount();
    return () => controller.abort();
  }, [orderUserKey, user?.role]);

  useEffect(() => {
    if (!accountOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!(event.target instanceof Element)) return;
      if (accountOpen && !event.target.closest("[data-navbar-account]")) {
        setAccountOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setAccountOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [accountOpen]);

  useEffect(() => {
    if (!searchOpen) return undefined;

    searchInputRef.current?.focus();
    const handlePointerDown = (event) => {
      if (!(event.target instanceof Element)) return;
      if (!event.target.closest("[data-navbar-search]")) {
        setSearchOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSearchOpen(false);
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen]);

  useEffect(() => {
    if (!logoutConfirmOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setLogoutConfirmOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [logoutConfirmOpen]);

  const isHomePage = location.pathname === "/";
  const userRole = String(user?.role || "").trim().toLowerCase();
  const isAdmin = userRole === "admin";
  const isSuperAdmin = userRole === "superadmin";
  const wishlistCount = wishlist.length;
  const orderCount = !isAdmin && !isSuperAdmin && orderCountState.userKey === orderUserKey
    ? orderCountState.count
    : 0;
  const accountDisplayName = String(user?.name || user?.username || profileName || "My Account").trim();
  const accountEmail = String(user?.email || "").trim();
  const currentParams = new URLSearchParams(location.search);
  const selectedCategories = currentParams.getAll("category");
  const isCategoryActive = (name) =>
    selectedCategories.some((category) => category.toLowerCase() === name.toLowerCase());
  const hasCategoryFilter = selectedCategories.length > 0;
  const hasCollectionFilter = hasCategoryFilter;
  const isShopPageActive =
    location.pathname === "/explore"
    && !hasCollectionFilter
    && currentParams.get("offer") !== "true"
    && currentParams.get("tab") !== "reviews";
  const isInfoPageActive = (page) => {
    const [pathname, query = ""] = page.to.split("?");
    if (location.pathname !== pathname) return false;
    if (!query) return true;

    return [...new URLSearchParams(query)].every(
      ([key, value]) => currentParams.get(key) === value
    );
  };

  const searchResults = useMemo(() => {
    const term = searchQuery.trim().toLowerCase();
    if (!term) return [];

    return navbarProducts
      .filter((product) => {
        const searchableText = [
          product.name,
          product.category,
          product.subcategory,
        ].filter(Boolean).join(" ").toLowerCase();
        return searchableText.includes(term);
      })
      .slice(0, 6);
  }, [navbarProducts, searchQuery]);

  useEffect(() => {
    const controller = new AbortController();

    const loadNavigationOptions = async () => {
      try {
        const [categoryResponse, productResponse] = await Promise.all([
          api.get("/categories", { signal: controller.signal }),
          api.get("/products/public", { signal: controller.signal }),
        ]);
        if (controller.signal.aborted) return;
        if (!Array.isArray(categoryResponse.data) || !Array.isArray(productResponse.data?.products)) {
          throw new TypeError("Navbar category and product responses are invalid.");
        }

        setNavbarProducts(productResponse.data.products);
        const activeCategories = categoriesWithProducts(
          categoryResponse.data.filter((category) => (category.status || "Active") === "Active"),
          productResponse.data.products,
        ).sort((first, second) => first.name.localeCompare(second.name));
        setCategories(activeCategories);
        setSelectedCategory(activeCategories[0] || null);
      } catch (error) {
        if (!controller.signal.aborted) {
          setSearchProductsError(error.response?.data?.message || "Could not load products for search.");
          console.error("Failed to load navbar categories:", error);
        }
      } finally {
        if (!controller.signal.aborted) setSearchProductsLoading(false);
      }
    };

    loadNavigationOptions();
    return () => controller.abort();
  }, []);

  const getDesktopNavItemClass = (isActive) =>
    `relative flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-[12.5px] font-semibold tracking-[0.005em] transition-all duration-200 2xl:px-4 2xl:text-[13.5px] ${
      isActive
        ? "liquid-glass-active-pill text-white"
        : "border border-transparent text-[#351329] hover:bg-white/45 hover:text-[#6a1f50]"
    }`;

  const navLinkClass = ({ isActive }) => getDesktopNavItemClass(isActive);

  const iconCircleClass = isScrolled
    ? "flex h-10 w-10 items-center justify-center rounded-full border border-[var(--brand-border)] bg-[#fcf7f2] text-[#4a1638] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[var(--brand-gold)]/70 group-hover:bg-[#f6ebdf] group-hover:text-[#6a1f50]"
    : "liquid-glass-orb flex h-10 w-10 items-center justify-center rounded-full text-[#4a1638] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:text-[#6a1f50]";

  const iconButtonClass = isScrolled
    ? "relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[var(--brand-border)] bg-[#fcf7f2] text-[#4a1638] transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand-gold)]/70 hover:bg-[#f6ebdf] hover:text-[#6a1f50]"
    : "liquid-glass-orb relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#4a1638] transition-all duration-200 hover:-translate-y-0.5 hover:text-[#6a1f50]";

  const glassDropdownClass =
    "border border-white/85 bg-[#fffaf6]/92 backdrop-blur-xl shadow-[0_20px_48px_-12px_rgba(74,15,53,0.22)]";

  const closeMenus = () => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    setAccountOpen(false);
    setSearchOpen(false);
    setSearchQuery("");
  };

  const handleLogout = async () => {
    try {
      await logout();
      setLogoutConfirmOpen(false);
      closeMenus();
      navigate("/login", { replace: true });
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const handleCategoryClick = (category, subcategory) => {
    closeMenus();
    const params = new URLSearchParams({ category: category.name });
    if (subcategory) params.set("subcategory", subcategory);
    navigate(`/explore?${params.toString()}`);
  };

  const handleOrdersClick = () => {
    closeMenus();
    navigate("/profile", { state: { profileSection: "orders" } });
  };

  const toggleSearch = () => {
    const nextOpen = !searchOpen;
    closeMenus();
    setSearchOpen(nextOpen);
    if (!nextOpen) setSearchQuery("");
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const term = searchQuery.trim();
    if (!term) return;

    const params = new URLSearchParams({ search: term });
    closeMenus();
    setSearchOpen(false);
    setSearchQuery("");
    navigate(`/explore?${params.toString()}`);
  };

  const handleSearchProductClick = (product) => {
    const productId = product.id ?? product.product_id ?? product.productId;
    if (productId == null) return;

    closeMenus();
    setSearchOpen(false);
    setSearchQuery("");
    navigate(`/product/${encodeURIComponent(productId)}`);
  };

  const getImageUrl = (image) => {
    if (!image || /^(https?:|data:|blob:)/i.test(image)) return image || "";
    const backendUrl = (
      import.meta.env.VITE_BACKEND_URL ||
      import.meta.env.VITE_API_URL?.replace(/\/api\/?$/, "") ||
      "http://localhost:5000"
    ).replace(/\/$/, "");
    return `${backendUrl}${image.startsWith("/") ? image : `/${image}`}`;
  };

  const getCategoryImage = (category) => {
    const images = Array.isArray(category.images) ? category.images : [];
    return getImageUrl(images[0]);
  };

  const accountDropdown = (
    <div className={`absolute right-0 top-full z-50 mt-3 w-64 overflow-hidden rounded-2xl p-2 text-[var(--brand-primary-dark)] ${glassDropdownClass}`}>
      <div className="flex items-center gap-3 rounded-xl bg-gradient-to-br from-[var(--brand-primary)]/10 to-[var(--brand-gold)]/15 p-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--brand-gold)]/60 bg-white text-base font-black uppercase text-[var(--brand-primary)] shadow-sm">
          {accountDisplayName.charAt(0) || "U"}
        </span>
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[var(--brand-primary-dark)]" title={accountDisplayName}>
            {accountDisplayName}
          </p>
          <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-[var(--brand-muted)]">
            <Mail size={13} className="shrink-0" aria-hidden="true" />
            <span className="truncate" title={accountEmail || undefined}>
              {accountEmail || "Email not provided"}
            </span>
          </p>
        </div>
      </div>

      <div className="my-2 h-px bg-[var(--brand-border)]" />
      <div className="space-y-1">
        <button
          type="button"
          onClick={() => {
            setAccountOpen(false);
            navigate("/profile");
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[var(--brand-primary)]/8"
        >
          <UserRound size={17} className="shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
          <span className="flex-1">My Profile</span>
          <ChevronRight size={15} className="text-[var(--brand-muted)]" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => {
            setAccountOpen(false);
            navigate("/profile", { state: { profileSection: "track" } });
          }}
          className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[var(--brand-primary)]/8"
        >
          <PackageSearch size={17} className="shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
          <span className="flex-1">Track Order</span>
          <ChevronRight size={15} className="text-[var(--brand-muted)]" aria-hidden="true" />
        </button>

        {isSuperAdmin && (
          <button
            type="button"
            onClick={() => {
              setAccountOpen(false);
              navigate("/superadmin");
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[var(--brand-primary)]/8"
          >
            <ShieldCheck size={17} className="shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
            <span className="flex-1">Super Admin Panel</span>
            <ChevronRight size={15} className="text-[var(--brand-muted)]" aria-hidden="true" />
          </button>
        )}
        {isAdmin && (
          <button
            type="button"
            onClick={() => {
              setAccountOpen(false);
              navigate("/admin");
            }}
            className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold transition hover:bg-[var(--brand-primary)]/8"
          >
            <ShieldCheck size={17} className="shrink-0 text-[var(--brand-primary)]" aria-hidden="true" />
            <span className="flex-1">Admin Panel</span>
            <ChevronRight size={15} className="text-[var(--brand-muted)]" aria-hidden="true" />
          </button>
        )}
      </div>

      <div className="my-2 h-px bg-[var(--brand-border)]" />
      <button
        type="button"
        onClick={() => {
          setAccountOpen(false);
          setLogoutConfirmOpen(true);
        }}
        className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)]/10"
      >
        <LogOut size={17} aria-hidden="true" />
        Logout
      </button>
    </div>
  );

  return (
    <>
    <header
      className={`sticky top-0 z-50 w-full pt-0 transition-all duration-300 [&_a]:cursor-pointer [&_button]:cursor-pointer ${
        isScrolled
          ? "px-0"
          : "px-2.5 sm:px-4 lg:px-[2.5%]"
      } ${
        isHomePage
          ? "pointer-events-none pb-2 md:-mb-[63px] md:pb-0 xl:-mb-[67px]"
          : isScrolled
            ? "bg-white pb-0"
            : "bg-[var(--brand-background)] pb-2"
      }`}
    >
      {/* Main navbar: liquid glass pill at top, solid full-width bar when scrolled */}
      <nav
        className={`pointer-events-auto relative mx-auto text-[#351329] transition-all duration-300 ${
          isScrolled
            ? "liquid-glass-nav--scrolled w-full max-w-none rounded-none"
            : "liquid-glass-nav max-w-[1680px] rounded-full"
        }`}
      >
        {/* Top curved specular sheen (only in glass mode) */}
        {!isScrolled && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-[1px] h-[44%] rounded-full bg-gradient-to-b from-white/55 via-white/15 to-transparent"
          />
        )}

        <div
          className={`relative flex min-h-[56px] items-center justify-between gap-2 py-0 sm:min-h-[60px] xl:h-[64px] xl:gap-3 ${
            isScrolled
              ? "mx-auto w-full max-w-[1700px] px-3 sm:px-5 lg:px-[3%]"
              : "pl-0 pr-2.5 sm:pr-3 xl:pr-3"
          }`}
        >

            {/* Logo */}
            <Link
              to="/"
              onClick={closeMenus}
              className={`flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.01] ${
                isScrolled
                  ? "py-1 pr-2"
                  : "liquid-glass-logo self-stretch rounded-l-full rounded-r-[32px] px-4 py-1 sm:px-5 xl:px-6"
              }`}
              aria-label="Fashion Hub & Dress Studio home"
            >
              {/* Frame crops logo.png's transparent canvas padding so the artwork fills the navbar cleanly */}
              <span className="relative block h-[42px] w-[64px] shrink-0 overflow-hidden sm:h-[46px] sm:w-[70px] xl:h-[52px] xl:w-[79px]">
                <img
                  src="/Images/logo.png"
                  alt="Fashion Hub & Dress Studio"
                  className="pointer-events-none absolute max-w-none select-none"
                  style={{
                    width: "187.5%",
                    height: "141.7%",
                    left: "-46.1%",
                    top: "-19.2%",
                  }}
                />
              </span>
            </Link>

            {/* Desktop navigation */}
            <div className="hidden min-w-0 flex-1 items-center justify-center xl:flex">
              <div className="flex items-center gap-0.5 2xl:gap-1.5">

                <NavLink to="/" end className={navLinkClass}>
                  {({ isActive }) => {
                    const NavHomeIcon = isActive ? RiHomeHeartFill : RiHomeHeartLine;
                    return (
                      <>
                        <NavHomeIcon
                          size={16}
                          aria-hidden="true"
                          className={isActive ? "text-[#f7d889]" : "text-[#6e2155]/80"}
                        />
                        <span>Home</span>
                      </>
                    );
                  }}
                </NavLink>

                <NavLink
                  to="/explore"
                  className={(navState) => navLinkClass({
                    ...navState,
                    isActive: navState.isActive && isShopPageActive,
                  })}
                >
                  {({ isActive }) => {
                    const active = isActive && isShopPageActive;
                    const NavShopIcon = active ? RiStore2Fill : RiStore2Line;
                    return (
                      <>
                        <NavShopIcon
                          size={15.5}
                          aria-hidden="true"
                          className={active ? "text-[#f7d889]" : "text-[#6e2155]/80"}
                        />
                        <span>Shop</span>
                      </>
                    );
                  }}
                </NavLink>

                {/* Category dropdown */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenDropdown("categories")}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    onClick={() => {
                      const next = openDropdown === "categories" ? null : "categories";
                      setOpenDropdown(next);
                      if (next) setSelectedCategory(categories[0] || null);
                    }}
                    aria-expanded={openDropdown === "categories"}
                    className={getDesktopNavItemClass(openDropdown === "categories" || hasCategoryFilter)}
                  >
                    {openDropdown === "categories" || hasCategoryFilter ? (
                      <RiLayoutGridFill size={15.5} aria-hidden="true" className="text-[#f7d889]" />
                    ) : (
                      <RiLayoutGridLine size={15.5} aria-hidden="true" className="text-[#6e2155]/80" />
                    )}
                    <span>Categories</span>
                    <ChevronDown
                      size={14}
                      className={`transition-transform duration-300 ${
                        openDropdown === "categories" ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {openDropdown === "categories" && (
                    <div className="absolute left-0 top-full z-50 pt-3">
                      <div className={`flex min-w-[300px] rounded-2xl p-2 ${glassDropdownClass}`}>
                      <div className="max-h-[min(70vh,520px)] w-[275px] overflow-y-auto">
                        {categories.map((category) => {
                          const categoryId = category.id || category.catId;
                          const selectedId = selectedCategory?.id || selectedCategory?.catId;
                          const image = getCategoryImage(category);

                          return (
                            <div
                              key={categoryId}
                              onMouseEnter={() => setSelectedCategory(category)}
                              onFocus={() => setSelectedCategory(category)}
                              className={`group relative flex items-center overflow-hidden rounded-xl border border-transparent pr-2 transition-all duration-200 before:absolute before:left-0 before:top-2 before:bottom-2 before:w-1 before:origin-center before:rounded-r-full before:bg-[var(--brand-gold)] before:transition-all before:duration-200 ${
                                selectedId === categoryId || isCategoryActive(category.name)
                                  ? "border-[var(--brand-gold)]/35 bg-[#fff9ed] before:scale-y-100"
                                  : "before:scale-y-0 hover:-translate-y-px hover:border-[var(--brand-gold)]/55 hover:bg-[#fff9ed] hover:shadow-[0_6px_16px_-10px_rgba(var(--brand-primary-rgb),0.5)] hover:before:scale-y-100"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleCategoryClick(category)}
                                aria-current={isCategoryActive(category.name) ? "page" : undefined}
                                className="flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5 text-left text-sm font-medium text-[var(--brand-gold-dark)] transition-all duration-200 group-hover:translate-x-1 group-hover:text-[var(--brand-primary)]"
                              >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full border border-[var(--brand-gold-light)]/60 bg-[var(--brand-surface)] shadow-sm transition-all duration-200 group-hover:rotate-3 group-hover:border-[var(--brand-gold)] group-hover:shadow-[0_5px_12px_-8px_rgba(var(--brand-primary-rgb),0.55)]">
                                  {image ? (
                                    <img src={image} alt="" className="h-8 w-8 object-contain" loading="lazy" />
                                  ) : (
                                    <Shirt size={17} className="text-primary" aria-hidden="true" />
                                  )}
                                </span>
                                <span className="truncate">{category.name}</span>
                              </button>
                              <button
                                type="button"
                                aria-label={`Show ${category.name} subcategories`}
                                onClick={() => setSelectedCategory(category)}
                                className="rounded-full border border-transparent p-2 text-[var(--brand-gold)] transition-all duration-200 group-hover:translate-x-0.5 group-hover:border-[var(--brand-gold)]/40 group-hover:bg-[var(--brand-gold-light)]/20 group-hover:text-[var(--brand-primary)]"
                              >
                                <ChevronRight size={16} />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {selectedCategory && (
                        <div className="ml-2 w-[230px] border-l border-[var(--brand-border)] py-1 pl-2">
                          <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-gold)]">
                            {selectedCategory.name}
                          </p>
                          {getCategorySubcategories(selectedCategory).length ? (
                            getCategorySubcategories(selectedCategory).map((subcategory) => (
                              <button
                                key={subcategory.value}
                                type="button"
                                onClick={() => handleCategoryClick(selectedCategory, subcategory.value)}
                                className="relative block w-full overflow-hidden rounded-xl px-3 py-2.5 text-left text-sm text-[var(--brand-gold-dark)] transition-all duration-200 before:absolute before:left-0 before:top-1/2 before:h-0 before:w-1 before:-translate-y-1/2 before:rounded-full before:bg-[var(--brand-gold-light)] before:transition-all before:duration-200 hover:translate-x-1 hover:bg-gradient-to-r hover:from-[var(--brand-primary)] hover:to-[var(--brand-primary-dark)] hover:px-4 hover:text-[var(--brand-surface)] hover:shadow-[0_6px_16px_-10px_rgba(var(--brand-primary-rgb),0.55)] hover:before:h-7"
                              >
                                {subcategory.label}
                              </button>
                            ))
                          ) : (
                            <p className="px-3 py-2 text-sm text-[var(--brand-muted)]">No subcategories</p>
                          )}
                        </div>
                      )}
                      </div>
                    </div>
                  )}
                </div>

                {DIRECT_INFO_PAGE && (
                  <NavLink
                    to={DIRECT_INFO_PAGE.to}
                    onClick={closeMenus}
                    className={(navState) => navLinkClass({
                      ...navState,
                      isActive: isInfoPageActive(DIRECT_INFO_PAGE),
                    })}
                  >
                    {() => {
                      const active = isInfoPageActive(DIRECT_INFO_PAGE);
                      const NavOffersIcon = active ? RiDiscountPercentFill : RiDiscountPercentLine;
                      return (
                        <>
                          <NavOffersIcon
                            size={16}
                            aria-hidden="true"
                            className={active ? "text-[#f7d889]" : "text-[#6e2155]/80"}
                          />
                          <span>{DIRECT_INFO_PAGE.label}</span>
                        </>
                      );
                    }}
                  </NavLink>
                )}

                {/* Pages dropdown */}
                <div
                  className="relative"
                  onMouseEnter={() => setOpenDropdown("pages")}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === "pages" ? null : "pages")}
                    aria-expanded={openDropdown === "pages"}
                    className={getDesktopNavItemClass(
                      openDropdown === "pages" || PAGE_MENU_ITEMS.some((page) => isInfoPageActive(page))
                    )}
                  >
                    {openDropdown === "pages" || PAGE_MENU_ITEMS.some((page) => isInfoPageActive(page)) ? (
                      <RiPagesFill size={15.5} aria-hidden="true" className="text-[#f7d889]" />
                    ) : (
                      <RiPagesLine size={15.5} aria-hidden="true" className="text-[#6e2155]/80" />
                    )}
                    <span>Pages</span>
                    <ChevronDown
                      size={14}
                      className={`transition-transform duration-300 ${
                        openDropdown === "pages" ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {openDropdown === "pages" && (
                    <div className="absolute left-0 top-full z-50 pt-3">
                      <div className={`min-w-[205px] rounded-2xl p-2 ${glassDropdownClass}`}>
                        {PAGE_MENU_ITEMS.map(({ label, to, Icon: PageIcon }) => (
                          <NavLink
                            key={to}
                            to={to}
                            onClick={closeMenus}
                            className={({ isActive }) =>
                              `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition ${
                                isActive && isInfoPageActive({ to })
                                  ? "bg-[#6e2155]/10 text-[#6e2155]"
                                  : "text-[#351329] hover:bg-[#f4c553]/15 hover:text-[#6e2155]"
                              }`
                            }
                          >
                            <PageIcon size={16} aria-hidden="true" className="shrink-0 text-[#6e2155]/80" />
                            <span>{label}</span>
                          </NavLink>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* Desktop actions */}
            <div className="hidden shrink-0 items-center justify-end gap-1.5 xl:flex 2xl:gap-2">

              {/* Product search */}
              <button
                type="button"
                data-navbar-search
                onClick={toggleSearch}
                aria-label="Search products"
                aria-expanded={searchOpen}
                className="group flex flex-col items-center"
              >
                <span className={iconCircleClass}>
                  <Search size={15} strokeWidth={1.9} />
                </span>
                <span className="sr-only">Search products</span>
              </button>

              {/* Orders */}
              <button
                type="button"
                onClick={handleOrdersClick}
                aria-label={orderCount > 0 ? `My orders, ${orderCount} orders` : "My orders"}
                className="group relative flex flex-col items-center"
              >
                <span className={iconCircleClass}>
                  <ClipboardList size={15} strokeWidth={1.9} />
                </span>
                {orderCount > 0 && (
                  <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f4c553] px-1 text-[9px] font-bold text-[#351027] shadow-sm ring-2 ring-white/95">
                    {orderCount > 99 ? "99+" : orderCount}
                  </span>
                )}
                <span className="sr-only">My orders</span>
              </button>

              {/* Cart */}
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="group relative flex flex-col items-center"
                aria-label={`Shopping cart, ${cartCount} items`}
              >
                <span className={iconCircleClass}>
                  <ShoppingBag size={15} strokeWidth={1.9} />
                </span>
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f4c553] px-1 text-[9px] font-bold text-[#351027] shadow-sm ring-2 ring-white/95">
                    {cartCount}
                  </span>
                )}
                <span className="sr-only">Cart</span>
              </button>

              {/* Wishlist */}
              <button
                type="button"
                onClick={() => setWishlistOpen(true)}
                className="group relative flex flex-col items-center"
                aria-label={`Wishlist, ${wishlistCount} items`}
              >
                <span className={iconCircleClass}>
                  <Heart size={15} strokeWidth={1.9} />
                </span>
                {wishlistCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f4c553] px-1 text-[9px] font-bold text-[#351027] shadow-sm ring-2 ring-white/95">
                    {wishlistCount}
                  </span>
                )}
                <span className="sr-only">Wishlist</span>
              </button>

              {/* Account */}
              <div className="relative" data-navbar-account>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      closeMenus();
                      navigate("/login");
                      return;
                    }
                    setAccountOpen(!accountOpen);
                  }}
                  aria-expanded={accountOpen}
                  className="group flex flex-col items-center"
                >
                  <span className={iconCircleClass}>
                    {user ? (
                      <span className="text-[13px] font-bold uppercase text-[#3c162e]">
                        {profileName.trim().charAt(0) || "U"}
                      </span>
                    ) : (
                      <UserRound size={16} strokeWidth={1.9} />
                    )}
                  </span>
                  <span className="sr-only">
                    {user ? profileName : "Account"}
                  </span>
                </button>

                {accountOpen && user && accountDropdown}
              </div>

            </div>

            {/* Mobile actions */}
            <div className="flex items-center gap-1.5 xl:hidden">
              <button
                type="button"
                onClick={handleOrdersClick}
                aria-label={orderCount > 0 ? `My orders, ${orderCount} orders` : "My orders"}
                className={iconButtonClass}
              >
                <ClipboardList size={14} />
                {orderCount > 0 && (
                  <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#f4c553] px-1 text-[8px] font-bold text-[#351027] ring-2 ring-white">
                    {orderCount > 99 ? "99+" : orderCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  setCartOpen(true);
                }}
                aria-label={`Shopping cart, ${cartCount} items`}
                className={iconButtonClass}
              >
                <ShoppingBag size={14} />
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#f4c553] px-1 text-[8px] font-bold text-[#351027] ring-2 ring-white">
                    {cartCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  setWishlistOpen(true);
                }}
                aria-label={`Wishlist, ${wishlistCount} items`}
                className={iconButtonClass}
              >
                <Heart size={14} />
                {wishlistCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#f4c553] px-1 text-[8px] font-bold text-[#351027] ring-2 ring-white">
                    {wishlistCount}
                  </span>
                )}
              </button>

              <div className="relative" data-navbar-account>
                <button
                  type="button"
                  onClick={() => {
                    if (!user) {
                      closeMenus();
                      navigate("/login");
                      return;
                    }
                    setMobileMenuOpen(false);
                    setOpenDropdown(null);
                    setAccountOpen((isOpen) => !isOpen);
                  }}
                  aria-label={user ? `My account, ${profileName}` : "Login or create an account"}
                  aria-expanded={Boolean(user && accountOpen)}
                  className={iconButtonClass}
                >
                  {user ? (
                    <span className="text-xs font-bold uppercase">
                      {accountDisplayName.charAt(0) || "U"}
                    </span>
                  ) : (
                    <UserRound size={14} />
                  )}
                </button>
                {accountOpen && user && accountDropdown}
              </div>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
                className={iconButtonClass}
              >
                {mobileMenuOpen ? <X size={14} /> : <Menu size={14} />}
              </button>
            </div>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className={`absolute inset-x-0 top-full z-40 mt-2 rounded-3xl px-2.5 pb-4 pt-2.5 xl:hidden ${glassDropdownClass}`}>

              <NavLink
                to="/"
                end
                onClick={closeMenus}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-[var(--brand-surface)] text-primary ring-1 ring-[var(--brand-gold)]/45"
                      : "text-primary hover:bg-[var(--brand-surface)]"
                  }`
                }
              >
                {({ isActive }) => {
                  const NavHomeIcon = isActive ? RiHomeHeartFill : RiHomeHeartLine;
                  return (
                    <>
                      <NavHomeIcon size={17} aria-hidden="true" />
                      <span>Home</span>
                    </>
                  );
                }}
              </NavLink>

              <NavLink
                to="/explore"
                onClick={closeMenus}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                  isActive && isShopPageActive
                      ? "bg-[var(--brand-surface)] text-primary ring-1 ring-[var(--brand-gold)]/45"
                      : "text-primary hover:bg-[var(--brand-surface)]"
                  }`
                }
              >
                {({ isActive }) => {
                  const NavShopIcon = isActive && isShopPageActive ? RiStore2Fill : RiStore2Line;
                  return (
                    <>
                      <NavShopIcon size={17} aria-hidden="true" />
                      <span>Shop</span>
                    </>
                  );
                }}
              </NavLink>

              <button
                type="button"
                onClick={toggleSearch}
                aria-expanded={searchOpen}
                className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold transition ${
                  searchOpen
                    ? "bg-[var(--brand-surface)] text-primary ring-1 ring-[var(--brand-gold)]/45"
                    : "text-primary hover:bg-[var(--brand-surface)]"
                }`}
              >
                <Search size={17} aria-hidden="true" />
                Search Products
              </button>

              <button
                type="button"
                onClick={() =>
                  setOpenDropdown(
                    openDropdown === "categories" ? null : "categories"
                  )
                }
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition hover:bg-[var(--brand-surface)] ${
                  hasCategoryFilter ? "bg-[var(--brand-surface)] text-primary ring-1 ring-[var(--brand-gold)]/45" : "text-primary"
                }`}
              >
                <span className="flex items-center gap-3">
                  {hasCategoryFilter ? (
                    <RiLayoutGridFill size={17} aria-hidden="true" />
                  ) : (
                    <RiLayoutGridLine size={17} aria-hidden="true" />
                  )}
                  <span>Categories</span>
                </span>
                <ChevronDown
                  size={17}
                  className={`transition ${
                    openDropdown === "categories" ? "rotate-180" : ""
                  }`}
                />
              </button>

              {openDropdown === "categories" && (
                <div className="ml-4 border-l-2 border-[var(--brand-gold)] pl-3">
                  {categories.map((category) => (
                    <button
                      key={category.id || category.catId}
                      type="button"
                      onClick={() => handleCategoryClick(category)}
                      aria-current={isCategoryActive(category.name) ? "page" : undefined}
                      className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm transition hover:bg-[var(--brand-surface)] ${
                        isCategoryActive(category.name) ? "bg-[var(--brand-surface)] font-semibold text-primary" : "text-primary"
                      }`}
                    >
                      {category.name}
                    </button>
                  ))}
                </div>
              )}

              {INFO_PAGES.map((page) => {
                const PageIcon = page.Icon;
                const ActivePageIcon = page.ActiveIcon || page.Icon;
                return (
                  <NavLink
                    key={page.to}
                    to={page.to}
                    onClick={closeMenus}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition ${
                        isActive && isInfoPageActive(page)
                          ? "bg-[var(--brand-surface)] text-primary ring-1 ring-[var(--brand-gold)]/45"
                          : "text-primary hover:bg-[var(--brand-surface)]"
                      }`
                    }
                  >
                    {({ isActive }) => {
                      const RenderedIcon = isActive && isInfoPageActive(page) ? ActivePageIcon : PageIcon;
                      return (
                        <>
                          <RenderedIcon size={17} aria-hidden="true" />
                          <span>{page.label}</span>
                        </>
                      );
                    }}
                  </NavLink>
                );
              })}

            </div>
          )}

        {searchOpen && (
          <div
            data-navbar-search
            className="absolute inset-x-0 top-full z-40 mt-2"
          >
            <PageContainer className="pb-3 pt-0 sm:pb-4">
              <form
                onSubmit={handleSearchSubmit}
                className="ml-auto flex w-full gap-2 rounded-xl border border-[var(--brand-gold-light)]/90 bg-white/95 p-2 shadow-[0_18px_36px_-16px_rgba(53,16,39,0.28)] backdrop-blur-xl lg:w-[40%]"
              >
                <label htmlFor="navbar-product-search" className="sr-only">
                  Search products
                </label>
                <div className="relative min-w-0 flex-1">
                  <Search
                    size={17}
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]"
                  />
                  <input
                    ref={searchInputRef}
                    id="navbar-product-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="Search dresses, categories..."
                    autoComplete="off"
                    role="combobox"
                    aria-autocomplete="list"
                    aria-expanded={Boolean(searchQuery.trim())}
                    aria-controls="navbar-product-search-results"
                    className="h-11 w-full rounded-xl border border-[var(--brand-gold-light)] bg-white pl-10 pr-3 text-sm text-[var(--brand-primary-dark)] outline-none transition placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-gold)] focus:ring-2 focus:ring-[var(--brand-gold)]/20"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!searchQuery.trim()}
                  className="inline-flex h-11 shrink-0 items-center gap-2 rounded-xl bg-[var(--brand-primary)] px-4 text-sm font-bold text-white transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Search size={15} aria-hidden="true" />
                  <span className="hidden sm:inline">Search</span>
                </button>
              </form>

              {searchQuery.trim() && (
                <div
                  id="navbar-product-search-results"
                  role="listbox"
                  aria-label="Product search results"
                  aria-busy={searchProductsLoading}
                  className="ml-auto mt-2 w-full overflow-hidden rounded-xl border border-[var(--brand-gold-light)]/70 bg-white shadow-sm lg:w-[40%]"
                >
                  {searchProductsLoading ? (
                    <div className="space-y-3 px-3 py-3" aria-hidden="true">
                      {[0, 1, 2].map((item) => (
                        <div key={item} aria-hidden="true" className="flex items-center gap-3">
                          <SkeletonBlock className="h-11 w-11 shrink-0 rounded-lg" />
                          <div className="flex-1 space-y-2">
                            <SkeletonBlock className="h-3 w-3/4" />
                            <SkeletonBlock className="h-3 w-1/3" />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : searchProductsError ? (
                    <p role="alert" className="px-4 py-3 text-sm text-[var(--brand-danger)]">
                      {searchProductsError}
                    </p>
                  ) : searchResults.length ? (
                    <>
                      {searchResults.map((product) => {
                        const productId = product.id ?? product.product_id ?? product.productId;
                        if (productId == null) return null;

                        return (
                          <button
                            key={productId}
                            type="button"
                            role="option"
                            aria-selected="false"
                            onClick={() => handleSearchProductClick(product)}
                            className="flex w-full items-center gap-3 border-b border-[var(--brand-gold-light)]/40 px-3 py-2.5 text-left transition last:border-b-0 hover:bg-[var(--brand-surface)] focus-visible:bg-[var(--brand-surface)] focus-visible:outline-none"
                          >
                            <img
                              src={getProductImageUrl(product, "/Images/logo.png")}
                              alt=""
                              className="h-11 w-11 shrink-0 rounded-lg bg-[var(--brand-surface)] object-cover"
                              loading="lazy"
                            />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-sm font-semibold text-[var(--brand-primary-dark)]">
                                {product.name || "Untitled Style"}
                              </span>
                              <span className="mt-0.5 block truncate text-xs text-[var(--brand-muted)]">
                                {product.category || product.subcategory || "Collection"}
                              </span>
                            </span>
                            <ChevronRight size={16} className="shrink-0 text-[var(--brand-muted)]" aria-hidden="true" />
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={handleSearchSubmit}
                        className="w-full px-4 py-2.5 text-left text-xs font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-surface)]"
                      >
                        See all results for “{searchQuery.trim()}”
                      </button>
                    </>
                  ) : (
                    <p className="px-4 py-3 text-sm text-[var(--brand-muted)]">
                      No products found for “{searchQuery.trim()}”.
                    </p>
                  )}
                </div>
              )}
            </PageContainer>
          </div>
        )}

      </nav>
    </header>
    <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    <WishlistDrawer isOpen={wishlistOpen} onClose={() => setWishlistOpen(false)} />
    {logoutConfirmOpen && (
      <div className="fixed inset-0 z-[140] flex items-center justify-center bg-[var(--brand-primary-dark)]/55 p-4 backdrop-blur-sm">
        <section
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="navbar-logout-confirm-title"
          aria-describedby="navbar-logout-confirm-description"
          className="w-full max-w-md overflow-hidden rounded-2xl border border-[var(--brand-primary)]/15 bg-white shadow-2xl"
        >
          <div className="bg-gradient-to-br from-[var(--brand-primary)]/10 to-white px-6 py-6">
            <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)]">
              <LogOut size={22} aria-hidden="true" />
            </span>
            <h2 id="navbar-logout-confirm-title" className="text-lg font-extrabold text-[var(--brand-primary-dark)]">
              Log out of your account?
            </h2>
            <p id="navbar-logout-confirm-description" className="mt-2 text-sm leading-6 text-[var(--brand-muted)]">
              You’ll be signed out of Fashion Hub on this device.
            </p>
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-[var(--brand-primary)]/10 px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={() => setLogoutConfirmOpen(false)}
              className="min-h-11 rounded-xl border border-[var(--brand-primary)]/25 px-5 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)]/5"
            >
              Stay Signed In
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary)] px-5 text-sm font-bold text-white shadow-sm transition hover:bg-[var(--brand-primary-dark)]"
            >
              <LogOut size={16} aria-hidden="true" />
              Log Out
            </button>
          </div>
        </section>
      </div>
    )}
    </>
  );
};

export default Navbar;
