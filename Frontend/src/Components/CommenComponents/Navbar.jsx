
import { useContext, useEffect, useState } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  Search,
  Heart,
  ShoppingBag,
  UserRound,
  ChevronDown,
  ChevronRight,
  Menu,
  X,
  Shirt,
  LogOut,
} from "lucide-react";
import PageContainer from "./PageContainer";
import CartDrawer from "./CartDrawer";
import WishlistDrawer from "./WishlistDrawer";
import { useAuth } from "../../PrivateRouter/AuthContext";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";

const INFO_PAGES = [
  { label: "About Us", to: "/about" },
  { label: "Contact Us", to: "/contactus" },
  { label: "Privacy Policy", to: "/privacy-policy" },
];

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, logout, profileName } = useAuth();
  const { cart, wishlist } = useContext(StoreContext);

  const [search, setSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState(null);
  const [isScrolled, setIsScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 12);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    if (!searchOpen && !accountOpen) return undefined;

    const handlePointerDown = (event) => {
      if (!(event.target instanceof Element)) return;
      if (searchOpen && !event.target.closest("[data-navbar-search]")) {
        setSearchOpen(false);
      }
      if (accountOpen && !event.target.closest("[data-navbar-account]")) {
        setAccountOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setSearchOpen(false);
        setAccountOpen(false);
      }
    };

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [searchOpen, accountOpen]);

  const wishlistCount = wishlist.length;
  const cartCount = cart.reduce((total, item) => total + Number(item.quantity || 0), 0);
  const userRole = String(user?.role || "").trim().toLowerCase();
  const isAdmin = userRole === "admin";
  const isSuperAdmin = userRole === "superadmin";
  const currentParams = new URLSearchParams(location.search);
  const selectedCategories = currentParams.getAll("category");
  const isCategoryActive = (name) =>
    selectedCategories.some((category) => category.toLowerCase() === name.toLowerCase());
  const hasCategoryFilter = selectedCategories.length > 0;
  const hasCollectionFilter = hasCategoryFilter;
  const isInfoPageActive = INFO_PAGES.some((page) => page.to === location.pathname);

  useEffect(() => {
    const query = search.trim();
    if (query.length < 2) return undefined;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      setSearchError(false);

      try {
        const response = await api.get("/products", {
          params: { page: 1, limit: 8, search: query, status: "Active" },
          signal: controller.signal,
        });
        if (!Array.isArray(response.data?.products)) {
          throw new TypeError("The product search response must contain a products array");
        }
        setSearchResults(response.data.products);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to search products:", error);
          setSearchResults([]);
          setSearchError(true);
        }
      } finally {
        if (!controller.signal.aborted) setSearching(false);
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();

    const loadNavigationOptions = async () => {
      try {
        const response = await api.get("/categories", { signal: controller.signal });
        if (controller.signal.aborted) return;
        if (!Array.isArray(response.data)) {
          console.error("Navbar category response must be an array");
          return;
        }

        const activeCategories = response.data
          .filter((category) => (category.status || "Active") === "Active")
          .sort((first, second) => Number(first.id) - Number(second.id));
        setCategories(activeCategories);
        setSelectedCategory(activeCategories[0] || null);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Failed to load navbar categories:", error);
        }
      }
    };

    loadNavigationOptions();
    return () => controller.abort();
  }, []);

  const getDesktopNavItemClass = (isActive) =>
    `relative flex items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 py-2 text-[14px] font-semibold tracking-[0.01em] transition-all duration-200 xl:px-5 ${
      isActive
        ? "bg-[var(--brand-surface)] text-primary shadow-[0_2px_10px_rgba(var(--brand-gold-rgb), 0.14)] ring-1 ring-[var(--brand-gold)]/50"
        : "text-primary/85 hover:bg-[var(--brand-surface)]/80 hover:text-[var(--brand-gold-dark)]"
    }`;

  const navLinkClass = ({ isActive }) => getDesktopNavItemClass(isActive);

  const iconCircleClass =
    "flex h-10 w-10 items-center justify-center rounded-full border border-[var(--brand-gold-light)]/90 bg-[var(--brand-surface)]/75 text-primary shadow-[0_2px_10px_rgba(var(--brand-primary-rgb), 0.06)] backdrop-blur-md transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-[var(--brand-gold)] group-hover:bg-[var(--brand-surface)] group-hover:text-[var(--brand-gold-dark)]";

  const iconButtonClass =
    "relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--brand-gold-light)]/90 bg-[var(--brand-surface)]/75 text-primary shadow-[0_2px_10px_rgba(var(--brand-primary-rgb), 0.06)] backdrop-blur-md transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--brand-gold)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-gold-dark)]";

  const glassDropdownClass =
    "border border-[var(--brand-gold-light)]/90 bg-[var(--brand-surface)]/95 backdrop-blur-xl shadow-[0_18px_42px_-12px_rgba(var(--brand-primary-rgb), 0.2)]";

  const handleSearch = (event) => {
    event.preventDefault();

    const query = search.trim();
    if (!query) return;

    // Keep this route aligned with your existing shop search implementation.
    setSearchOpen(false);
    navigate(`/explore?search=${encodeURIComponent(query)}`);
  };

  const getSearchProductImage = (product) => {
    const variantImage = product.variants?.find(
      (variant) => Array.isArray(variant.images) && variant.images.length > 0
    )?.images?.[0];
    const productImage = Array.isArray(product.images) ? product.images[0] : null;
    return getImageUrl(variantImage || productImage);
  };

  const openProductDetails = (product) => {
    const productId = product.id ?? product.product_id ?? product.productId;
    if (!productId) {
      console.error("Cannot open a search result without a product ID:", product);
      return;
    }
    setSearchOpen(false);
    navigate(`/product/${productId}`);
  };

  const renderSearchResults = (id) => {
    if (search.trim().length < 2) return null;

    return (
      <div
        id={id}
        className={`absolute inset-x-0 top-full z-[70] mt-2 max-h-[min(60vh,420px)] overflow-y-auto rounded-2xl p-2 text-left ${glassDropdownClass}`}
        role="listbox"
        aria-label="Matching products"
      >
        {searching ? (
          <p className="px-3 py-4 text-sm text-[var(--brand-gold)]" role="status">Searching products...</p>
        ) : searchError ? (
          <p className="px-3 py-4 text-sm text-[var(--brand-danger)]" role="alert">Could not load product matches. Try again.</p>
        ) : searchResults.length ? (
          searchResults.map((product) => {
            const productId = product.id ?? product.product_id ?? product.productId;
            const image = getSearchProductImage(product);
            return (
              <button
                key={productId || product.product_code || product.name}
                type="button"
                role="option"
                aria-selected="false"
                onClick={() => openProductDetails(product)}
                className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left transition hover:bg-[var(--brand-surface)] focus:bg-[var(--brand-surface)] focus:outline-none"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--brand-surface)]">
                  {image ? (
                    <img src={image} alt="" className="h-full w-full object-cover" loading="lazy" />
                  ) : (
                    <Shirt size={18} className="text-[var(--brand-primary-dark)]" aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-[var(--brand-gold-dark)]">{product.name}</span>
                  <span className="mt-0.5 block truncate text-xs text-[var(--brand-gold)]">
                    {[product.category, product.colorName || product.color, product.size, product.product_code].filter(Boolean).join(" · ")}
                  </span>
                </span>
                <span className="shrink-0 text-sm font-bold text-[var(--brand-primary-dark)]">
                  {formatCurrency(product.offer_price ?? product.final_selling_price ?? product.mrp ?? 0)}
                </span>
              </button>
            );
          })
        ) : (
          <p className="px-3 py-4 text-sm text-[var(--brand-gold)]">No matching active products found.</p>
        )}
      </div>
    );
  };

  const closeMenus = () => {
    setOpenDropdown(null);
    setMobileMenuOpen(false);
    setAccountOpen(false);
  };

  const handleLogout = async () => {
    try {
      await logout();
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

  const getCategorySubcategories = (category) =>
    Array.isArray(category?.subcategory) ? category.subcategory.filter(Boolean) : [];

  return (
    <>
    <header className="sticky top-0 z-50 w-full [&_a]:cursor-pointer [&_button]:cursor-pointer">

      

      {/* Main navbar */}
      <nav
        className={`relative border-b transition-all duration-300 ${
          isScrolled
            ? "border-[var(--brand-gold)]/45 bg-[var(--brand-surface)]/90 shadow-[0_12px_32px_-12px_rgba(var(--brand-primary-rgb), 0.18)] backdrop-blur-xl"
            : "border-[var(--brand-gold-light)]/70 bg-[var(--brand-surface)]/75 backdrop-blur-md"
        }`}
      >
        <PageContainer>
          <div className="relative flex min-h-[68px] items-center justify-between gap-3 py-1.5 lg:min-h-[76px] lg:gap-4">

            {/* Logo */}
            <Link
              to="/"
              onClick={closeMenus}
              className="flex shrink-0 items-center transition-transform duration-200 hover:scale-[1.02]"
              aria-label="Fashion Hub & Dress Studio home"
            >
              <img
                src="/Images/logo.png"
                alt="Fashion Hub & Dress Studio"
                className="h-12 w-24 object-contain sm:h-14 sm:w-28 lg:h-[60px] lg:w-36"
              />
            </Link>

            {/* Desktop navigation */}
            <div className="hidden min-w-0 flex-1 items-center justify-center lg:flex">
              <div className="flex items-center gap-1 rounded-full border border-[var(--brand-gold-light)]/80 bg-[var(--brand-surface)]/55 p-1.5 shadow-[inset_0_1px_0_rgba(var(--brand-surface-rgb), 0.85)] backdrop-blur-sm">

                <NavLink to="/" end className={navLinkClass}>
                  Home
                </NavLink>

                <NavLink
                  to="/explore"
                  className={(navState) => navLinkClass({
                    ...navState,
                    isActive: navState.isActive && !hasCollectionFilter,
                  })}
                >
                  Shop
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
                    Category
                    <ChevronDown
                      size={16}
                      className={`transition-transform duration-300 ${
                        openDropdown === "categories" ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {openDropdown === "categories" && (
                    <div className={`absolute left-0 top-full z-50 flex min-w-[300px] rounded-2xl p-2 pt-2.5 ${glassDropdownClass}`}>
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
                              className={`flex items-center rounded-xl pr-2 transition ${
                                selectedId === categoryId || isCategoryActive(category.name)
                                  ? "bg-[var(--brand-surface)]"
                                  : "hover:bg-[var(--brand-surface)]"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleCategoryClick(category)}
                                aria-current={isCategoryActive(category.name) ? "page" : undefined}
                                className={`flex min-w-0 flex-1 items-center gap-3 px-2 py-2.5 text-left text-sm font-medium ${
                                  isCategoryActive(category.name) ? "text-[var(--brand-gold-dark)]" : "text-[var(--brand-gold-dark)]"
                                }`}
                              >
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[var(--brand-surface)]">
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
                                className="rounded-md p-2 text-[var(--brand-gold)] transition hover:text-[var(--brand-gold-dark)]"
                              >
                                <ChevronRight size={16} />
                              </button>
                            </div>
                          );
                        })}
                      </div>

                      {selectedCategory && (
                        <div className="ml-2 w-[230px] border-l border-[var(--brand-surface)] py-1 pl-2">
                          <p className="px-3 py-2 text-xs font-bold uppercase tracking-wider text-[var(--brand-gold)]">
                            {selectedCategory.name}
                          </p>
                          {getCategorySubcategories(selectedCategory).length ? (
                            getCategorySubcategories(selectedCategory).map((subcategory) => (
                              <button
                                key={subcategory}
                                type="button"
                                onClick={() => handleCategoryClick(selectedCategory, subcategory)}
                                className="block w-full rounded-xl px-3 py-2.5 text-left text-sm text-[var(--brand-gold-dark)] transition hover:bg-[var(--brand-surface)] hover:text-[var(--brand-gold-dark)]"
                              >
                                {subcategory}
                              </button>
                            ))
                          ) : (
                            <p className="px-3 py-2 text-sm text-[var(--brand-muted)]">No subcategories</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div
                  className="relative"
                  onMouseEnter={() => setOpenDropdown("pages")}
                  onMouseLeave={() => setOpenDropdown(null)}
                >
                  <button
                    type="button"
                    onClick={() => setOpenDropdown(openDropdown === "pages" ? null : "pages")}
                    aria-expanded={openDropdown === "pages"}
                    aria-haspopup="true"
                    className={getDesktopNavItemClass(openDropdown === "pages" || isInfoPageActive)}
                  >
                    Pages
                    <ChevronDown
                      size={16}
                      className={`transition-transform duration-300 ${
                        openDropdown === "pages" ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {openDropdown === "pages" && (
                    <div className={`absolute left-0 top-full z-50 w-[210px] rounded-2xl p-2 ${glassDropdownClass}`}>
                      {INFO_PAGES.map((page) => (
                        <NavLink
                          key={page.to}
                          to={page.to}
                          onClick={closeMenus}
                          className={({ isActive }) =>
                            `block rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                              isActive
                                ? "bg-[var(--brand-surface)] text-[var(--brand-gold-dark)]"
                                : "text-[var(--brand-gold-dark)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-gold-dark)]"
                            }`
                          }
                        >
                          {page.label}
                        </NavLink>
                      ))}
                    </div>
                  )}
                </div>

              </div>
            </div>

            {/* Desktop search and actions */}
            <div className="hidden shrink-0 items-center gap-3 lg:flex xl:gap-4">

              <div className="relative" data-navbar-search>
                <button
                  type="button"
                  onClick={() => {
                    closeMenus();
                    setSearchOpen((open) => !open);
                  }}
                  aria-label={searchOpen ? "Close search" : "Open search"}
                  aria-expanded={searchOpen}
                  className={`${iconButtonClass} ${
                    searchOpen ? "border-[var(--brand-gold)] bg-[var(--brand-surface)] text-[var(--brand-gold-dark)]" : ""
                  }`}
                >
                  {searchOpen ? <X size={19} /> : <Search size={19} />}
                </button>
                {searchOpen && (
                  <div className="absolute right-0 top-full z-[70] mt-3 w-[min(90vw,340px)]">
                    <form
                      onSubmit={handleSearch}
                      className="flex items-center overflow-hidden rounded-full border border-[var(--brand-gold)] bg-[var(--brand-surface)]/95 p-1 shadow-[0_14px_34px_-10px_rgba(var(--brand-primary-rgb), 0.22)] backdrop-blur-xl focus-within:ring-2 focus-within:ring-[var(--brand-gold)]/25"
                    >
                      <input
                        type="search"
                        value={search}
                        onChange={(event) => {
                          setSearch(event.target.value);
                          setSearchResults([]);
                          setSearchError(false);
                          setSearching(event.target.value.trim().length >= 2);
                        }}
                        placeholder="Search dresses and styles..."
                        aria-label="Search clothing"
                        aria-controls="desktop-product-search-results"
                        aria-autocomplete="list"
                        className="min-w-0 flex-1 bg-transparent px-3.5 py-2 text-sm text-[var(--brand-primary-dark)] outline-none placeholder:text-[var(--brand-muted)]"
                      />
                      <button
                        type="submit"
                        aria-label="Submit search"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-[var(--brand-gold-light)] transition hover:bg-secondary"
                      >
                        <Search size={18} />
                      </button>
                    </form>
                    {renderSearchResults("desktop-product-search-results")}
                  </div>
                )}
              </div>

              {/* Cart */}
              <button
                type="button"
                onClick={() => setCartOpen(true)}
                className="group relative flex min-w-[46px] flex-col items-center gap-0.5 text-primary transition hover:text-[var(--brand-gold-dark)]"
                aria-label={`Shopping cart, ${cartCount} items`}
              >
                <span className={iconCircleClass}>
                  <ShoppingBag size={19} />
                </span>
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--brand-gold)] px-1 text-[10px] font-bold text-[var(--brand-surface)] ring-2 ring-[var(--brand-surface)]">
                    {cartCount}
                  </span>
                )}
                <span className="text-[11px] font-semibold tracking-wide">Cart</span>
              </button>

              {/* Wishlist */}
              <button
                type="button"
                onClick={() => setWishlistOpen(true)}
                className="group relative flex min-w-[46px] flex-col items-center gap-0.5 text-primary transition hover:text-[var(--brand-gold-dark)]"
                aria-label={`Wishlist, ${wishlistCount} items`}
              >
                <span className={iconCircleClass}>
                  <Heart size={19} />
                </span>
                {wishlistCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--brand-gold)] px-1 text-[10px] font-bold text-[var(--brand-surface)] ring-2 ring-[var(--brand-surface)]">
                    {wishlistCount}
                  </span>
                )}
                <span className="text-[11px] font-semibold tracking-wide">Wishlist</span>
              </button>

              {/* Account */}
              <div className="relative" data-navbar-account>
                <button
                  type="button"
                  onClick={() => setAccountOpen(!accountOpen)}
                  aria-expanded={accountOpen}
                  className="group flex min-w-[46px] flex-col items-center gap-0.5 text-primary transition hover:text-[var(--brand-gold-dark)]"
                >
                  <span className={iconCircleClass}>
                    {user ? (
                      <span className="text-sm font-bold uppercase">
                        {profileName.trim().charAt(0) || "U"}
                      </span>
                    ) : (
                      <UserRound size={19} />
                    )}
                  </span>
                  <span className="max-w-20 truncate text-[11px] font-semibold tracking-wide">
                    {user ? profileName : "Account"}
                  </span>
                </button>

                {accountOpen && (
                  <div className={`absolute right-0 top-full z-50 mt-3 w-52 rounded-2xl p-2 text-[var(--brand-primary-dark)] ${glassDropdownClass}`}>
                    {user ? (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate("/profile");
                          }}
                          className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium transition hover:bg-[var(--brand-surface)]"
                        >
                          My Profile
                        </button>

                        {isSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              navigate("/superadmin");
                            }}
                            className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-surface)]"
                          >
                            Super Admin Panel
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => {
                              setAccountOpen(false);
                              navigate("/admin");
                            }}
                            className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-surface)]"
                          >
                            Admin Panel
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-left text-sm text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)]"
                        >
                          <LogOut size={16} />
                          Logout
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setAccountOpen(false);
                          navigate("/login");
                        }}
                        className="w-full rounded-xl bg-primary px-3 py-2.5 text-sm font-semibold text-[var(--brand-surface)] transition hover:bg-secondary"
                      >
                        Login / Register
                      </button>
                    )}
                  </div>
                )}
              </div>

            </div>

            {/* Mobile actions */}
            <div className="flex items-center gap-1.5 lg:hidden">
              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  setSearchOpen((open) => !open);
                }}
                aria-label={searchOpen ? "Close search" : "Open search"}
                aria-expanded={searchOpen}
                data-navbar-search
                className={`${iconButtonClass} ${
                  searchOpen ? "border-[var(--brand-gold)] bg-[var(--brand-surface)] text-[var(--brand-gold-dark)]" : ""
                }`}
              >
                {searchOpen ? <X size={19} /> : <Search size={19} />}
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
                <ShoppingBag size={19} />
                {cartCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand-gold)] px-1 text-[9px] font-bold text-[var(--brand-surface)] ring-2 ring-[var(--brand-surface)]">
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
                aria-label="Wishlist"
                className={iconButtonClass}
              >
                <Heart size={19} />
                {wishlistCount > 0 && (
                  <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--brand-gold)] px-1 text-[9px] font-bold text-[var(--brand-surface)] ring-2 ring-[var(--brand-surface)]">
                    {wishlistCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={mobileMenuOpen}
                className={iconButtonClass}
              >
                {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
              </button>
            </div>
          </div>

          {/* Mobile search */}
          {searchOpen && (
            <div className="relative z-30 mb-3 lg:hidden" data-navbar-search>
              <form
                onSubmit={handleSearch}
                className="flex items-center overflow-hidden rounded-full border border-[var(--brand-gold)] bg-[var(--brand-surface)]/95 p-1 shadow-md backdrop-blur-lg"
              >
                <input
                  type="search"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value);
                    setSearchResults([]);
                    setSearchError(false);
                    setSearching(event.target.value.trim().length >= 2);
                  }}
                  placeholder="Search dresses and styles..."
                  aria-label="Search clothing"
                  aria-controls="mobile-product-search-results"
                  aria-autocomplete="list"
                  className="min-w-0 flex-1 bg-transparent px-3.5 py-2 text-sm text-[var(--brand-primary-dark)] outline-none placeholder:text-[var(--brand-muted)]"
                />
                <button
                  type="submit"
                  aria-label="Submit search"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-[var(--brand-gold-light)]"
                >
                  <Search size={18} />
                </button>
              </form>
              {renderSearchResults("mobile-product-search-results")}
            </div>
          )}

          {/* Mobile menu */}
          {mobileMenuOpen && (
            <div className={`relative z-20 mb-3 mt-1 rounded-2xl px-2.5 pb-4 pt-2.5 lg:hidden ${glassDropdownClass}`}>

              <NavLink
                to="/"
                end
                onClick={closeMenus}
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    isActive
                      ? "bg-[var(--brand-surface)] text-primary ring-1 ring-[var(--brand-gold)]/45"
                      : "text-primary hover:bg-[var(--brand-surface)]"
                  }`
                }
              >
                Home
              </NavLink>

              <NavLink
                to="/explore"
                onClick={closeMenus}
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-3 text-sm font-semibold transition ${
                    isActive && !hasCollectionFilter
                      ? "bg-[var(--brand-surface)] text-primary ring-1 ring-[var(--brand-gold)]/45"
                      : "text-primary hover:bg-[var(--brand-surface)]"
                  }`
                }
              >
                Shop
              </NavLink>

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
                Category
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

              <button
                type="button"
                onClick={() => setOpenDropdown(openDropdown === "pages" ? null : "pages")}
                aria-expanded={openDropdown === "pages"}
                className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition hover:bg-[var(--brand-surface)] ${
                  isInfoPageActive ? "bg-[var(--brand-surface)] text-primary ring-1 ring-[var(--brand-gold)]/45" : "text-primary"
                }`}
              >
                Pages
                <ChevronDown
                  size={17}
                  className={`transition ${openDropdown === "pages" ? "rotate-180" : ""}`}
                />
              </button>

              {openDropdown === "pages" && (
                <div className="ml-4 border-l-2 border-[var(--brand-gold)] pl-3">
                  {INFO_PAGES.map((page) => (
                    <NavLink
                      key={page.to}
                      to={page.to}
                      onClick={closeMenus}
                      className={({ isActive }) =>
                        `block rounded-xl px-3 py-2.5 text-sm transition ${
                          isActive
                            ? "bg-[var(--brand-surface)] font-semibold text-primary"
                            : "text-primary hover:bg-[var(--brand-surface)]"
                        }`
                      }
                    >
                      {page.label}
                    </NavLink>
                  ))}
                </div>
              )}

              <button
                type="button"
                onClick={() => {
                  closeMenus();
                  navigate(user ? (isSuperAdmin ? "/superadmin" : "/profile") : "/login");
                }}
                className="mt-3 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-4 py-3 text-sm font-semibold text-[var(--brand-gold-light)] shadow-sm transition hover:bg-secondary"
              >
                <UserRound size={17} />
                {user ? (isSuperAdmin ? "Super Admin Panel" : "My Account") : "Login / Register"}
              </button>

            </div>
          )}
        </PageContainer>

        {/* Accent bottom hairline */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-[1.5px] bg-gradient-to-r from-transparent via-[var(--brand-gold)]/70 to-transparent" />
      </nav>
    </header>
    <CartDrawer isOpen={cartOpen} onClose={() => setCartOpen(false)} />
    <WishlistDrawer isOpen={wishlistOpen} onClose={() => setWishlistOpen(false)} />
    </>
  );
};

export default Navbar;
