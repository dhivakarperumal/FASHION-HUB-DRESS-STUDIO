import { useContext, useEffect, useRef, useState } from "react";
import { ChevronDown, CreditCard, LocateFixed, LockKeyhole, MapPin, Minus, PackageCheck, Plus, Tag } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { StoreContext } from "../../PrivateRouter/StoreContext";
import { useAuth } from "../../PrivateRouter/AuthContext";
import PageContainer from "../CommenComponents/PageContainer";
import PageHeader from "../CommenComponents/PageHeader";
import { SkeletonBlock } from "../CommenComponents/Skeletons";
import { resolveBackendImageUrl } from "../Home/productDisplay";
import { formatCurrency } from "../../utils/currency";
import { calculateDeliveryEstimate } from "../../utils/deliveryDistance";
import { formatBusinessDayDeliveryWindow } from "../../utils/deliveryDate";
import { geocodeAddress, getCurrentCoordinates, reverseGeocodeCoordinates } from "../../utils/geolocation";
import api from "../../api";

let razorpayScriptPromise;

function loadRazorpayScript() {
  if (window.Razorpay) return Promise.resolve();
  if (razorpayScriptPromise) return razorpayScriptPromise;
  razorpayScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      razorpayScriptPromise = null;
      reject(new Error("Could not load Razorpay checkout. Check your connection and try again."));
    };
    document.body.appendChild(script);
  });
  return razorpayScriptPromise;
}

const STATES = [
  "Andaman and Nicobar Islands",
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chandigarh",
  "Chhattisgarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jammu and Kashmir",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Ladakh",
  "Lakshadweep",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Puducherry",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Other",
];

const inputClass = "mt-1.5 min-h-11 w-full rounded-xl border border-[var(--brand-border)] bg-white px-3.5 text-sm text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10";
const MISSING_STORE_LOCATION_MESSAGE = "The store delivery location is not saved in the delivery settings. Please contact the shop to calculate delivery charges.";

const CheckoutDropdown = ({
  id,
  value,
  options,
  onChange,
  placeholder,
  disabled = false,
  required = false,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [opensAbove, setOpensAbove] = useState(false);
  const [menuMaxHeight, setMenuMaxHeight] = useState(320);
  const containerRef = useRef(null);
  const triggerRef = useRef(null);
  const selectedIndex = options.findIndex((option) => option.value === value);
  const selectedOption = selectedIndex >= 0 ? options[selectedIndex] : null;
  const enabledIndexes = options.flatMap((option, index) => option.disabled ? [] : [index]);
  const firstOptionIndex = enabledIndexes[0] ?? -1;

  useEffect(() => {
    if (!isOpen) return undefined;
    const closeOnOutsideClick = (event) => {
      if (!containerRef.current?.contains(event.target)) setIsOpen(false);
    };
    document.addEventListener("mousedown", closeOnOutsideClick);
    return () => document.removeEventListener("mousedown", closeOnOutsideClick);
  }, [isOpen]);

  useEffect(() => {
    if (isOpen && activeIndex >= 0) {
      document.getElementById(`${id}-option-${activeIndex}`)?.scrollIntoView({ block: "nearest" });
    }
  }, [activeIndex, id, isOpen]);

  const openMenu = () => {
    if (disabled) return;
    const triggerBounds = triggerRef.current?.getBoundingClientRect();
    if (triggerBounds) {
      const desiredHeight = Math.min(320, options.length * 40 + 12);
      const spaceAbove = triggerBounds.top - 12;
      const spaceBelow = window.innerHeight - triggerBounds.bottom - 12;
      const shouldOpenAbove = spaceBelow < desiredHeight;
      const availableSpace = shouldOpenAbove ? spaceAbove : spaceBelow;
      setOpensAbove(shouldOpenAbove);
      setMenuMaxHeight(Math.max(80, Math.min(desiredHeight, availableSpace - 8)));
    }
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : firstOptionIndex);
    setIsOpen(true);
  };

  const selectOption = (option) => {
    if (option.disabled) return;
    onChange(option.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === "Escape" && isOpen) {
      event.preventDefault();
      setIsOpen(false);
      return;
    }

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const direction = event.key === "ArrowDown" ? 1 : -1;
      if (!isOpen) {
        const selectedPosition = enabledIndexes.indexOf(selectedIndex);
        const nextPosition = selectedPosition < 0
          ? (direction > 0 ? 0 : enabledIndexes.length - 1)
          : Math.max(0, Math.min(enabledIndexes.length - 1, selectedPosition + direction));
        setActiveIndex(enabledIndexes[nextPosition] ?? -1);
        setIsOpen(true);
        return;
      }

      const activePosition = enabledIndexes.indexOf(activeIndex);
      const nextPosition = Math.max(0, Math.min(enabledIndexes.length - 1, activePosition + direction));
      setActiveIndex(enabledIndexes[nextPosition] ?? -1);
      return;
    }

    if ((event.key === "Enter" || event.key === " ") && isOpen && activeIndex >= 0) {
      event.preventDefault();
      selectOption(options[activeIndex]);
      return;
    }
    if ((event.key === "Enter" || event.key === " ") && !isOpen) {
      event.preventDefault();
      openMenu();
      return;
    }
    if (isOpen && event.key === "Home") {
      event.preventDefault();
      setActiveIndex(firstOptionIndex);
    } else if (isOpen && event.key === "End") {
      event.preventDefault();
      setActiveIndex(enabledIndexes[enabledIndexes.length - 1] ?? -1);
    }
  };

  return (
    <div ref={containerRef} className="relative mt-1.5">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-listbox`}
        aria-activedescendant={isOpen && activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined}
        aria-required={required}
        disabled={disabled}
        onClick={() => (isOpen ? setIsOpen(false) : openMenu())}
        onBlur={(event) => {
          if (!containerRef.current?.contains(event.relatedTarget)) setIsOpen(false);
        }}
        onKeyDown={handleKeyDown}
        className={`${inputClass} mt-0 flex cursor-pointer items-center justify-between gap-3 text-left font-semibold ${
          isOpen ? "border-[var(--brand-primary)] ring-4 ring-[var(--brand-primary)]/10" : ""
        } ${disabled ? "cursor-not-allowed bg-[var(--brand-background)] opacity-60" : ""}`}
      >
        <span className={selectedOption ? "truncate" : "truncate text-[var(--brand-muted)]"}>
          {selectedOption?.label || placeholder}
        </span>
        <ChevronDown
          size={17}
          aria-hidden="true"
          className={`shrink-0 text-[var(--brand-primary)] transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-labelledby={id}
          style={{ maxHeight: menuMaxHeight }}
          className={`absolute left-0 right-0 z-50 overflow-y-auto rounded-xl border border-[var(--brand-primary)]/20 bg-white p-1.5 shadow-[0_12px_30px_rgba(74,15,53,0.18)] ring-1 ring-[var(--brand-primary)]/10 ${
            opensAbove ? "bottom-full mb-1" : "top-full mt-1"
          }`}
        >
          {options.map((option, index) => {
            const selected = option.value === value;
            const active = index === activeIndex;
            return (
              <div
                key={`${option.value}-${index}`}
                id={`${id}-option-${index}`}
                role="option"
                aria-selected={selected}
                aria-disabled={option.disabled || undefined}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => !option.disabled && setActiveIndex(index)}
                onClick={() => selectOption(option)}
                className={`flex min-h-10 items-center rounded-lg px-3 text-sm transition-colors ${
                  option.disabled
                    ? "cursor-not-allowed text-[var(--brand-muted)] opacity-60"
                    : selected || active
                      ? "bg-[var(--brand-primary-dark)] font-semibold text-white"
                      : "cursor-pointer text-[var(--brand-text)] hover:bg-[var(--brand-primary-dark)] hover:text-white"
                }`}
              >
                {option.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

function getFirstImage(value) {
  let images = value;
  if (typeof images === "string") {
    try {
      images = JSON.parse(images);
    } catch {
      images = [images];
    }
  }
  const firstImage = (Array.isArray(images) ? images : [images])
    .map((image) => typeof image === "string" ? image : image?.url || image?.path || image?.src || "")
    .find(Boolean);
  return firstImage || "";
}

function makeBuyNowCheckoutItem(selection) {
  const product = selection?.product;
  const productId = Number(product?.id ?? product?.product_id ?? product?.productId);
  const color = String(selection?.variant?.colorName ?? selection?.variant?.color ?? "").trim();
  const size = String(selection?.size ?? "").trim();
  const quantity = Number(selection?.quantity ?? 1);
  if (!product || !Number.isSafeInteger(productId) || productId < 1 || !color || !size ||
      !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) return null;

  const price = [
    product.final_selling_price,
    product.offer_price,
    product.offerPrice,
    product.sellingPrice,
    product.mrp,
    product.price,
  ].map(Number).find((candidate) => Number.isFinite(candidate) && candidate > 0) || 0;
  const image = getFirstImage(selection.variant?.images)
    || getFirstImage(product.images)
    || product.image
    || "";

  return {
    id: `buy-now-${productId}`,
    product_id: productId,
    name: product.name || "Fashion Hub style",
    image: resolveBackendImageUrl(image),
    offer_price: price,
    price,
    quantity,
    variant_color: color,
    variant_size: size,
  };
}

const CheckoutSkeleton = () => (
  <div role="status" aria-label="Loading checkout" aria-busy="true">
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(330px,0.8fr)]">
      <div className="space-y-5">
        <section className="rounded-2xl border border-[var(--brand-border)] bg-white p-5 shadow-sm sm:p-7">
          <SkeletonBlock className="h-6 w-2/3" />
          <SkeletonBlock className="mt-3 h-4 w-1/2" />
          <SkeletonBlock className="mt-6 h-11 w-full rounded-xl" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((item) => <SkeletonBlock key={item} className="h-11 rounded-xl" />)}
          </div>
          <SkeletonBlock className="mt-5 h-24 w-full rounded-xl" />
        </section>
        <section className="rounded-2xl border border-[var(--brand-border)] bg-white p-5 shadow-sm sm:p-7">
          <SkeletonBlock className="h-5 w-1/2" />
          <SkeletonBlock className="mt-4 h-10 w-full rounded-xl" />
        </section>
      </div>
      <section className="rounded-2xl border border-[var(--brand-border)] bg-white p-5 shadow-sm sm:p-6">
        <SkeletonBlock className="h-6 w-1/2" />
        <div className="mt-5 space-y-4">
          {[0, 1, 2].map((item) => (
            <div key={item} className="flex items-center gap-3">
              <SkeletonBlock className="h-16 w-16 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <SkeletonBlock className="h-4 w-4/5" />
                <SkeletonBlock className="h-3 w-1/2" />
              </div>
            </div>
          ))}
        </div>
        <SkeletonBlock className="mt-6 h-4 w-full" />
        <SkeletonBlock className="mt-3 h-4 w-4/5" />
        <SkeletonBlock className="mt-6 h-12 w-full rounded-xl" />
      </section>
    </div>
  </div>
);

const Checkout = () => {
  const { cart, loadingCart, updateCartQuantity, fetchCart } = useContext(StoreContext);
  const { user } = useAuth();
  const deliveryDateWindow = formatBusinessDayDeliveryWindow();
  const location = useLocation();
  const navigate = useNavigate();
  const buyNowSelection = location.state?.buyNowItem;
  const buyNowCheckoutItem = makeBuyNowCheckoutItem(buyNowSelection);
  const isBuyNow = Boolean(buyNowCheckoutItem);
  const [paymentMethod, setPaymentMethod] = useState("online");
  const [expressDeliverySelected, setExpressDeliverySelected] = useState(false);
  const [customerLocation, setCustomerLocation] = useState(null);
  const [locatingCustomer, setLocatingCustomer] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [calculatingAddress, setCalculatingAddress] = useState(false);
  const [addressCalculationError, setAddressCalculationError] = useState("");
  const [pricingSettings, setPricingSettings] = useState(null);
  const [pricingSettingsLoading, setPricingSettingsLoading] = useState(true);
  const [pricingSettingsError, setPricingSettingsError] = useState("");
  const [pricingSettingsRetryKey, setPricingSettingsRetryKey] = useState(0);
  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponApplying, setCouponApplying] = useState(false);
  const [couponError, setCouponError] = useState("");
  const [placingOrder, setPlacingOrder] = useState(false);
  const [razorpayModalOpen, setRazorpayModalOpen] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [pendingPayment, setPendingPayment] = useState(null);
  const [paymentResolutionRequired, setPaymentResolutionRequired] = useState(false);
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [savedAddressesLoading, setSavedAddressesLoading] = useState(true);
  const [savedAddressesError, setSavedAddressesError] = useState("");
  const [savedAddressesRetryKey, setSavedAddressesRetryKey] = useState(0);
  const [selectedSavedAddressId, setSelectedSavedAddressId] = useState("");
  const [address, setAddress] = useState({
    name: user?.name || user?.username || "",
    email: user?.email || "",
    phone: user?.phone || "",
    street: "",
    city: "",
    state: "",
    country: "",
    pinCode: "",
  });

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get("/tax-settings/public"),
      api.get("/delivery-settings/public"),
    ]).then(([taxResponse, deliveryResponse]) => {
      const taxRate = Number(taxResponse.data?.rate);
      const deliveryBaseCharge = Number(deliveryResponse.data?.baseCharge);
      const freeDeliveryMinimum = Number(deliveryResponse.data?.freeDeliveryMinimum);
      const perKmCharge = Number(deliveryResponse.data?.perKmCharge);
      const maxDeliveryDistance = Number(deliveryResponse.data?.maxDeliveryDistance);
      const expressCharge = Number(deliveryResponse.data?.expressCharge);
      const storeLatitude = deliveryResponse.data?.storeLatitude == null
        ? null
        : Number(deliveryResponse.data.storeLatitude);
      const storeLongitude = deliveryResponse.data?.storeLongitude == null
        ? null
        : Number(deliveryResponse.data.storeLongitude);
      if (typeof taxResponse.data?.enabled !== "boolean" ||
          !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100 ||
          !["Tax Exclusive", "Tax Inclusive"].includes(taxResponse.data?.mode)) {
        throw new Error("The tax settings response was invalid.");
      }
      if (!Number.isFinite(deliveryBaseCharge) || deliveryBaseCharge < 0 ||
          !Number.isFinite(freeDeliveryMinimum) || freeDeliveryMinimum < 0 ||
          !Number.isFinite(perKmCharge) || perKmCharge < 0 ||
          !Number.isFinite(maxDeliveryDistance) || maxDeliveryDistance < 0 || maxDeliveryDistance > 20015 ||
          !Number.isFinite(expressCharge) || expressCharge < 0 ||
          !["Local", "City", "Custom radius"].includes(deliveryResponse.data?.deliveryArea) ||
          typeof deliveryResponse.data?.expressDelivery !== "boolean" ||
          typeof deliveryResponse.data?.estimatedDelivery !== "string" ||
          (storeLatitude === null) !== (storeLongitude === null) ||
          (storeLatitude !== null && (!Number.isFinite(storeLatitude) || storeLatitude < -90 || storeLatitude > 90)) ||
          (storeLongitude !== null && (!Number.isFinite(storeLongitude) || storeLongitude < -180 || storeLongitude > 180))) {
        throw new Error("The delivery settings response was invalid.");
      }
      if (active) {
        setPricingSettings({
          tax: { enabled: taxResponse.data.enabled, rate: taxRate, mode: taxResponse.data.mode },
          delivery: {
            baseCharge: deliveryBaseCharge,
            freeDeliveryMinimum,
            perKmCharge,
            maxDeliveryDistance,
            deliveryArea: deliveryResponse.data.deliveryArea,
            expressDelivery: deliveryResponse.data.expressDelivery,
            expressCharge,
            estimatedDelivery: deliveryResponse.data.estimatedDelivery,
            storeLatitude,
            storeLongitude,
          },
        });
        setPricingSettingsError("");
      }
    }).catch((error) => {
      if (!active) return;
      console.error("Could not load checkout pricing settings:", error);
      setPricingSettings(null);
      setPricingSettingsError(error.response?.data?.message || error.message || "Could not load current tax and delivery settings.");
    }).finally(() => {
      if (active) setPricingSettingsLoading(false);
    });
    return () => { active = false; };
  }, [pricingSettingsRetryKey]);

  useEffect(() => {
    let active = true;
    const request = user?.user_id
      ? api.get("/auth/me/addresses")
      : Promise.resolve({ data: { addresses: [] } });
    request.then(({ data }) => {
      if (!Array.isArray(data?.addresses)) {
        throw new Error("The saved addresses response was invalid.");
      }
      if (active) setSavedAddresses(data.addresses);
    }).catch((error) => {
      console.error("Could not load checkout saved addresses:", error);
      if (active) {
        setSavedAddressesError(
          error.response?.data?.message || error.message || "Could not load your saved addresses.",
        );
      }
    }).finally(() => {
      if (active) setSavedAddressesLoading(false);
    });
    return () => { active = false; };
  }, [user?.user_id, savedAddressesRetryKey]);

  const checkoutItems = buyNowCheckoutItem ? [buyNowCheckoutItem] : cart;
  const cartQuantityExceedsStock = !isBuyNow && checkoutItems.some((item) =>
    item.available_stock != null && Number(item.quantity) > Number(item.available_stock)
  );
  const itemCount = checkoutItems.reduce((total, item) => total + Number(item.quantity || 0), 0);
  const subtotal = checkoutItems.reduce(
    (total, item) => total + Number(item.offer_price ?? item.price ?? 0) * Number(item.quantity || 0),
    0
  );
  const cartSignature = JSON.stringify(checkoutItems.map((item) => [
    Number(item.product_id),
    Number(item.quantity),
    Number(item.offer_price ?? item.price ?? 0),
    String(item.variant_color ?? item.color ?? ""),
    String(item.variant_size ?? item.size ?? ""),
  ]).sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right))));
  const activeCoupon = appliedCoupon?.cartSignature === cartSignature ? appliedCoupon : null;
  const couponCartChanged = Boolean(appliedCoupon && !activeCoupon);
  const discountAmount = activeCoupon?.discountAmount || 0;
  const discountedSubtotal = Math.max(0, subtotal - discountAmount);
  const deliverySettings = pricingSettings?.delivery;
  const deliveryEstimate = calculateDeliveryEstimate(
    deliverySettings,
    discountedSubtotal,
    customerLocation,
    expressDeliverySelected,
  );
  const {
    distanceKm,
    distanceCharge,
    baseCharge,
    freeDelivery,
    expressCharge,
    deliveryCharge,
    outsideDeliveryRange,
    missingStoreLocation,
    missingCustomerLocation,
  } = deliveryEstimate;
  const deliveryUnavailableReason = !pricingSettings
    ? ""
    : outsideDeliveryRange
      ? `Your location is approximately ${distanceKm.toFixed(1)} km from the shop, beyond the ${deliverySettings.maxDeliveryDistance} km delivery limit.`
      : missingStoreLocation
        ? MISSING_STORE_LOCATION_MESSAGE
        : missingCustomerLocation
          ? "Use your current location or enter your address and calculate delivery charges."
          : "";
  const taxRate = pricingSettings?.tax.enabled ? pricingSettings.tax.rate : 0;
  const taxAmount = pricingSettings
    ? Math.round((pricingSettings.tax.mode === "Tax Inclusive"
      ? discountedSubtotal * taxRate / (100 + taxRate)
      : discountedSubtotal * taxRate / 100) * 100) / 100
    : null;
  const orderTotal = pricingSettings
    ? Math.round(((pricingSettings.tax.mode === "Tax Inclusive"
      ? discountedSubtotal
      : discountedSubtotal + taxAmount) + (deliveryCharge ?? 0)) * 100) / 100
    : null;
  const applyCoupon = async (event) => {
    event.preventDefault();
    setCouponApplying(true);
    setCouponError("");
    setAppliedCoupon(null);
    try {
      const response = await api.post("/coupons/validate", {
        code: couponCode,
        items: checkoutItems.map((item) => ({
          productId: item.product_id,
          quantity: item.quantity,
          unitPrice: item.offer_price ?? item.price,
        })),
      });
      const discount = Number(response.data?.discountAmount);
      const validatedSubtotal = Number(response.data?.subtotal);
      if (!Number.isFinite(discount) || discount <= 0 ||
          !Number.isFinite(validatedSubtotal) ||
          Math.abs(validatedSubtotal - subtotal) > 0.01) {
        throw new Error("The coupon response was invalid. Please refresh your cart and try again.");
      }
      setAppliedCoupon({
        ...response.data.coupon,
        discountAmount: discount,
        cartSignature,
      });
      setCouponCode(String(response.data.coupon?.code || couponCode).toUpperCase());
    } catch (error) {
      setCouponError(error.response?.data?.message || error.message || "Could not apply this coupon.");
    } finally {
      setCouponApplying(false);
    }
  };
  const removeCoupon = () => {
    setAppliedCoupon(null);
    setCouponCode("");
    setCouponError("");
  };
  const calculateDeliveryFromAddress = async () => {
    if (missingStoreLocation) {
      toast.error(MISSING_STORE_LOCATION_MESSAGE);
      return;
    }
    setCustomerLocation(null);
    setAddressCalculationError("");
    setLocationError("");
    const requiredFields = [
      ["street", "street address"],
      ["city", "city"],
      ["state", "state"],
      ["country", "country"],
      ["pinCode", "PIN code"],
    ];
    const missingFields = requiredFields
      .filter(([field]) => !String(address[field] || "").trim())
      .map(([, label]) => label);
    if (missingFields.length) {
      setAddressCalculationError(`Enter your ${missingFields.join(", ")} before calculating delivery charges.`);
      return;
    }
    if (!/^\d{6}$/.test(String(address.pinCode).trim())) {
      setAddressCalculationError("Enter a valid 6-digit PIN code before calculating delivery charges.");
      return;
    }

    setCalculatingAddress(true);
    try {
      const location = await geocodeAddress(address);
      setCustomerLocation(location);
    } catch (error) {
      console.error("Could not calculate delivery from checkout address:", error);
      setAddressCalculationError(error.message || "Could not find this address. Check the address and try again.");
    } finally {
      setCalculatingAddress(false);
    }
  };
  const useCurrentLocation = async () => {
    if (missingStoreLocation) toast.error(MISSING_STORE_LOCATION_MESSAGE);
    setSelectedSavedAddressId("");
    setLocatingCustomer(true);
    setLocationError("");
    setAddressCalculationError("");
    setCustomerLocation(null);
    try {
      const location = await getCurrentCoordinates();
      setCustomerLocation(location);
      setLocationError("");
      try {
        const fetchedAddress = await reverseGeocodeCoordinates(location);
        setAddress((current) => ({
          ...current,
          street: current.street.trim().startsWith("GPS coordinates:")
            ? fetchedAddress.street
            : current.street.trim() || fetchedAddress.street,
          city: fetchedAddress.city || current.city,
          state: fetchedAddress.state
            ? (STATES.includes(fetchedAddress.state) ? fetchedAddress.state : "Other")
            : current.state,
          country: fetchedAddress.country || current.country,
          pinCode: fetchedAddress.pinCode || current.pinCode,
        }));
        setLocationError(fetchedAddress.street
          ? ""
          : "Your location was found, but a street address could not be determined. Enter it manually; delivery distance still uses your location.");
      } catch (lookupError) {
        console.error("Could not reverse geocode checkout location:", lookupError);
        setAddress((current) => ({
          ...current,
          street: current.street.trim().startsWith("GPS coordinates:") ? "" : current.street,
        }));
        setLocationError("Your location was found, but the street address lookup failed. Enter it manually; delivery distance still uses your location.");
      }
    } catch (error) {
      setLocationError(error.message || "Could not get your current location.");
    } finally {
      setLocatingCustomer(false);
    }
  };
  const updateAddress = (field, value) => {
    setSelectedSavedAddressId("");
    if (["street", "city", "state", "country", "pinCode"].includes(field)) {
      setCustomerLocation(null);
      setAddressCalculationError("");
    }
    setAddress((current) => ({ ...current, [field]: value }));
  };
  const selectSavedAddress = (addressId) => {
    setSelectedSavedAddressId(addressId);
    const savedAddress = savedAddresses.find((item) => String(item.id) === addressId);
    if (!savedAddress) return;
    setCustomerLocation(null);
    setLocationError("");
    setAddressCalculationError("");
    setAddress({
      name: savedAddress.name || "",
      email: savedAddress.email || "",
      phone: savedAddress.phone || "",
      street: savedAddress.street || "",
      city: savedAddress.city || "",
      state: STATES.includes(savedAddress.state) ? savedAddress.state : "Other",
      country: savedAddress.country || "India",
      pinCode: String(savedAddress.pinCode ?? savedAddress.pincode ?? ""),
    });
  };
  const completeCheckout = (order) => {
    if (!order?.id && !order?.order_no) {
      throw new Error("The order was placed, but its order details could not be loaded.");
    }
    setPendingPayment(null);
    setCheckoutError("");
    void fetchCart().catch((error) => {
      console.error("Could not refresh the cart after checkout:", error);
    });
    navigate("/profile", {
      state: {
        profileSection: "orders",
        orderId: order.id == null ? "" : String(order.id),
        orderNo: order.order_no || "",
      },
    });
  };
  const verifyPayment = async (paymentDetails) => {
    setPlacingOrder(true);
    setCheckoutError("");
    try {
      const response = await api.post("/orders/checkout/razorpay/verify", paymentDetails);
      await completeCheckout(response.data?.order);
    } catch (error) {
      const errorData = error.response?.data;
      if (errorData?.paymentResolutionRequired) {
        setPaymentResolutionRequired(true);
        setPendingPayment(null);
      } else {
        setPendingPayment(paymentDetails);
      }
      setCheckoutError(
        [errorData?.message, errorData?.paymentId ? `Payment ID: ${errorData.paymentId}` : ""]
          .filter(Boolean)
          .join(" ") ||
        error.message ||
        "Payment confirmation could not be completed. Retry confirmation before paying again.",
      );
    } finally {
      setPlacingOrder(false);
    }
  };
  const handlePlaceOrder = async () => {
    if (placingOrder || razorpayModalOpen) return;
    setCheckoutError("");
    if (pendingPayment) {
      await verifyPayment(pendingPayment);
      return;
    }
    if (!user?.user_id) {
      setCheckoutError("Please sign in before placing your order.");
      return;
    }
    if (!address.name.trim() || !address.email.trim() || !address.phone.trim() ||
        !address.street.trim() || !address.city.trim() || !address.state.trim() ||
        !address.country.trim() || !/^\d{6}$/.test(String(address.pinCode).trim())) {
      setCheckoutError("Complete all delivery details and enter a valid 6-digit PIN code.");
      return;
    }
    if (!pricingSettings || pricingSettingsLoading) {
      setCheckoutError("Wait for the current tax and delivery settings to load before placing your order.");
      return;
    }
    if (deliveryCharge == null || outsideDeliveryRange || missingStoreLocation || missingCustomerLocation) {
      const message = missingStoreLocation
        ? MISSING_STORE_LOCATION_MESSAGE
        : deliveryUnavailableReason || "Calculate delivery charges before placing your order.";
      setCheckoutError(message);
      if (missingStoreLocation) toast.error(message);
      return;
    }

    const checkoutReference = window.crypto.randomUUID();
    const payload = {
      checkout_reference: checkoutReference,
      address: {
        ...address,
        pinCode: String(address.pinCode).trim(),
      },
      customer_location: customerLocation,
      express_delivery: expressDeliverySelected,
      coupon_code: activeCoupon?.code || "",
      ...(buyNowCheckoutItem && {
        buy_now_item: {
          product_id: buyNowCheckoutItem.product_id,
          variant_color: buyNowCheckoutItem.variant_color,
          variant_size: buyNowCheckoutItem.variant_size,
          quantity: buyNowCheckoutItem.quantity,
        },
      }),
    };
    setPlacingOrder(true);
    try {
      if (paymentMethod === "cod") {
        const response = await api.post("/orders/checkout/cod", payload);
        await completeCheckout(response.data?.order);
        return;
      }

      const response = await api.post("/orders/checkout/razorpay/order", payload);
      const checkout = response.data;
      if (checkout?.order?.payment_status === "Paid") {
        await completeCheckout(checkout.order);
        return;
      }
      if (!checkout?.keyId || !checkout?.orderId || !Number.isSafeInteger(checkout.amount)) {
        throw new Error("The payment provider response was invalid. Please try again.");
      }
      await loadRazorpayScript();
      const razorpay = new window.Razorpay({
        key: checkout.keyId,
        amount: checkout.amount,
        currency: checkout.currency || "INR",
        name: "Fashion Hub Dress Studio",
        description: `Order ${checkout.order?.order_no || ""}`,
        order_id: checkout.orderId,
        prefill: {
          name: address.name,
          email: address.email,
          contact: address.phone,
        },
        notes: { checkout_reference: checkoutReference },
        theme: { color: "#7b2459" },
        modal: {
          ondismiss: () => {
            setRazorpayModalOpen(false);
            setCheckoutError("Payment was cancelled. No order has been placed.");
          },
        },
        handler: (result) => {
          const paymentDetails = {
            checkout_reference: checkoutReference,
            razorpay_order_id: result.razorpay_order_id,
            razorpay_payment_id: result.razorpay_payment_id,
            razorpay_signature: result.razorpay_signature,
          };
          setPendingPayment(paymentDetails);
          setRazorpayModalOpen(false);
          void verifyPayment(paymentDetails);
        },
      });
      razorpay.on("payment.failed", (result) => {
        setRazorpayModalOpen(false);
        setCheckoutError(result.error?.description || "Payment failed. Please try again.");
      });
      setRazorpayModalOpen(true);
      razorpay.open();
    } catch (error) {
      if (!isBuyNow && error.response?.status === 409) await fetchCart();
      setCheckoutError(error.response?.data?.message || error.message || "Could not place your order.");
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <main className="min-h-screen bg-[var(--brand-background)] pb-12">
      <PageHeader title="Checkout" breadcrumbTitle="Checkout" />
      <PageContainer className="py-6 sm:py-8">
        {!isBuyNow && loadingCart ? (
          <CheckoutSkeleton />
        ) : checkoutItems.length === 0 ? (
          <section className="mx-auto max-w-xl rounded-2xl border border-[var(--brand-border)] bg-white px-6 py-14 text-center shadow-sm">
            <PackageCheck size={32} className="mx-auto text-[var(--brand-primary)]" aria-hidden="true" />
            <h2 className="mt-4 font-serif text-2xl font-bold text-[var(--brand-primary-dark)]">Your cart is empty</h2>
            <p className="mt-2 text-sm text-[var(--brand-muted)]">Add products to your cart before checking out.</p>
            <Link to="/explore" className="mt-5 inline-flex min-h-11 items-center justify-center rounded-full bg-[var(--brand-primary)] px-6 text-sm font-bold text-white transition hover:bg-[var(--brand-primary-dark)]">
              Explore products
            </Link>
          </section>
        ) : (
          <div>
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

                  <div className="mb-5">
                    <div className="block text-xs font-bold text-[var(--brand-text)]">
                      <label htmlFor="saved-address">Use a saved address</label>
                      {savedAddressesLoading ? (
                        <SkeletonBlock className="mt-1.5 h-11 w-full rounded-xl" />
                      ) : (
                        <CheckoutDropdown
                          id="saved-address"
                          value={selectedSavedAddressId}
                          onChange={selectSavedAddress}
                          options={savedAddresses.map((savedAddress) => ({
                            value: String(savedAddress.id),
                            label: `${savedAddress.name} — ${savedAddress.street}, ${savedAddress.city} (${savedAddress.pinCode})`,
                          }))}
                          placeholder="Select a saved address"
                          disabled={savedAddresses.length === 0}
                        />
                      )}
                    </div>
                    {savedAddressesError ? (
                      <p className="mt-2 text-xs font-semibold text-red-700" role="alert">
                        {savedAddressesError}{" "}
                        <button
                          type="button"
                          onClick={() => {
                            setSavedAddresses([]);
                            setSelectedSavedAddressId("");
                            setSavedAddressesError("");
                            setSavedAddressesLoading(true);
                            setSavedAddressesRetryKey((current) => current + 1);
                          }}
                          className="font-bold underline"
                        >
                          Try again
                        </button>
                      </p>
                    ) : !savedAddressesLoading && savedAddresses.length === 0 ? (
                      <p className="mt-2 text-xs text-[var(--brand-muted)]">
                        No saved addresses yet. Enter your delivery details below.
                      </p>
                    ) : null}
                  </div>

                  <div className="mb-5 grid grid-cols-1 gap-3 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--brand-text)]">Calculate delivery from your location</p>
                      <p className="mt-1 text-xs leading-5 text-[var(--brand-muted)]">
                        Use your current location to fill the address, or enter it manually and calculate delivery charges below. Location lookups use OpenStreetMap Nominatim.
                      </p>
                      <p className="mt-1 text-[10px] text-[var(--brand-muted)]">
                        © OpenStreetMap contributors · Open Database License (ODbL)
                      </p>
                      {distanceKm !== null && (
                        <p className="mt-1 text-xs font-semibold text-[var(--brand-primary-dark)]" role="status">
                          Approximate distance: {distanceKm.toFixed(1)} km
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={useCurrentLocation}
                      disabled={locatingCustomer || calculatingAddress}
                      className="inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary-dark)] px-4 py-2 text-sm font-bold text-white transition hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                    >
                      <LocateFixed size={16} aria-hidden="true" />
                      {locatingCustomer ? "Getting location..." : "Use current location"}
                    </button>
                    {locationError && <p className="w-full text-xs font-semibold text-red-700 sm:col-span-2" role="alert">{locationError}</p>}
                    {deliveryUnavailableReason && (
                      <p className={`w-full text-xs font-semibold sm:col-span-2 ${outsideDeliveryRange ? "text-red-700" : "text-[var(--brand-muted)]"}`} role={outsideDeliveryRange ? "alert" : "status"}>
                        {deliveryUnavailableReason}
                      </p>
                    )}
                    {customerLocation && (
                      <p className="w-full text-[10px] text-[var(--brand-muted)] sm:col-span-2">
                        Your location is used only in this browser for this estimate and is not saved.
                      </p>
                    )}
                  </div>

                  <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Full name *
                      <input className={inputClass} value={address.name} onChange={(event) => updateAddress("name", event.target.value)} placeholder="Enter your full name" autoComplete="name" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Email address *
                      <input className={inputClass} type="email" value={address.email} onChange={(event) => updateAddress("email", event.target.value)} placeholder="Enter your email address" autoComplete="email" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Phone number *
                      <input className={inputClass} type="tel" value={address.phone} onChange={(event) => updateAddress("phone", event.target.value)} placeholder="Enter your phone number" autoComplete="tel" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      Street address *
                      <input className={inputClass} value={address.street} onChange={(event) => updateAddress("street", event.target.value)} placeholder="House number and street name" autoComplete="street-address" required />
                    </label>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      City *
                      <input className={inputClass} value={address.city} onChange={(event) => updateAddress("city", event.target.value)} placeholder="Enter your city" autoComplete="address-level2" required />
                    </label>
                    <div className="block text-xs font-bold text-[var(--brand-text)]">
                      <label htmlFor="address-state">State *</label>
                      <CheckoutDropdown
                        id="address-state"
                        value={address.state}
                        onChange={(value) => updateAddress("state", value)}
                        options={STATES.map((state) => ({ value: state, label: state }))}
                        placeholder="Select your state"
                        required
                      />
                    </div>
                    <div className="block text-xs font-bold text-[var(--brand-text)]">
                      <label htmlFor="address-country">Country *</label>
                      <CheckoutDropdown
                        id="address-country"
                        value={address.country}
                        onChange={(value) => updateAddress("country", value)}
                        options={[
                          { value: "India", label: "India" },
                          ...(address.country && address.country !== "India"
                            ? [{ value: address.country, label: address.country }]
                            : []),
                        ]}
                        placeholder="Select your country"
                        required
                      />
                    </div>
                    <label className="block text-xs font-bold text-[var(--brand-text)]">
                      PIN code *
                      <input className={inputClass} inputMode="numeric" pattern="[0-9]{6}" maxLength={6} value={address.pinCode} onChange={(event) => updateAddress("pinCode", event.target.value)} placeholder="Enter 6-digit PIN code" autoComplete="postal-code" required />
                    </label>
                  </div>
                  <div className="mt-5">
                    <button
                      type="button"
                      onClick={calculateDeliveryFromAddress}
                      disabled={calculatingAddress || locatingCustomer}
                      className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary)] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-wait disabled:opacity-60"
                    >
                      <MapPin size={16} aria-hidden="true" />
                      {calculatingAddress ? "Calculating delivery..." : "Calculate delivery charges"}
                    </button>
                    {addressCalculationError && (
                      <p className="mt-2 text-xs font-semibold text-red-700" role="alert">{addressCalculationError}</p>
                    )}
                  </div>
                  {pricingSettings?.delivery.expressDelivery && (
                    <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[var(--brand-border)] px-4 py-3">
                      <span>
                        <span className="block text-sm font-bold text-[var(--brand-text)]">Express delivery</span>
                        <span className="mt-1 block text-xs text-[var(--brand-muted)]">
                          {freeDelivery
                            ? "Free because this order meets the free-delivery minimum."
                            : `Add ${formatCurrency(pricingSettings.delivery.expressCharge)} to this order.`}
                        </span>
                      </span>
                      <input
                        type="checkbox"
                        checked={expressDeliverySelected}
                        onChange={(event) => setExpressDeliverySelected(event.target.checked)}
                        className="h-5 w-5 accent-[var(--brand-primary)]"
                      />
                    </label>
                  )}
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
                  {checkoutItems.map((item) => {
                    const quantity = Number(item.quantity || 0);
                    const price = Number(item.offer_price ?? item.price ?? 0);
                    const maxQuantity = Number(item.available_stock ?? 999);
                    return (
                      <article key={item.id} className="flex items-start gap-3 border-b border-[var(--brand-border)]/70 pb-4 last:border-0 last:pb-0">
                        <img src={resolveBackendImageUrl(item.image)} alt={item.name || "Product"} className="h-24 w-20 shrink-0 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)] object-cover" />
                        <div className="flex min-w-0 flex-1 items-start justify-between gap-3">
                          <div className="min-w-0">
                            <h3 className="line-clamp-2 text-sm font-bold text-[var(--brand-primary-dark)]">{item.name || "Fashion Hub style"}</h3>
                            {(item.variant_color || item.colorName || item.variant_size || item.size) && (
                              <p className="mt-1 truncate text-[11px] text-[var(--brand-muted)]">
                                {[item.variant_color || item.colorName, item.variant_size || item.size].filter(Boolean).join(" · ")}
                              </p>
                            )}
                            <p className="mt-2 text-xs text-[var(--brand-muted)]">{formatCurrency(price)} each</p>
                            {!isBuyNow && item.available_stock != null && quantity > maxQuantity && (
                              <p className="mt-1 text-[11px] font-semibold text-red-700" role="alert">
                                Only {maxQuantity} available. Reduce the quantity to continue.
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 flex-col items-end gap-1">
                            {isBuyNow ? (
                              <span className="px-2 py-1 text-xs font-semibold text-[var(--brand-text)]">Qty: {quantity}</span>
                            ) : (
                              <div className="flex items-center overflow-hidden rounded-lg border border-[var(--brand-border)]">
                                <button
                                  type="button"
                                  onClick={() => updateCartQuantity(item.id, quantity - 1)}
                                  disabled={quantity <= 1}
                                  aria-label={`Decrease quantity of ${item.name || "product"}`}
                                  className="p-1.5 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Minus size={14} aria-hidden="true" />
                                </button>
                                <span className="min-w-8 text-center text-xs font-semibold text-[var(--brand-text)]" aria-live="polite">
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => updateCartQuantity(item.id, quantity + 1)}
                                  disabled={quantity >= maxQuantity}
                                  aria-label={`Increase quantity of ${item.name || "product"}`}
                                  className="p-1.5 text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                                >
                                  <Plus size={14} aria-hidden="true" />
                                </button>
                              </div>
                            )}
                            <p className="text-right text-[10px] text-[var(--brand-muted)]">
                              {formatCurrency(price)} × {quantity}
                            </p>
                            <p className="text-right text-sm font-extrabold text-[var(--brand-primary)]">
                              {formatCurrency(price * quantity)}
                            </p>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
                <div className="border-t border-[var(--brand-border)] bg-[#fffaf7] p-4 sm:p-5">
                  <form onSubmit={applyCoupon} className="mb-4 rounded-xl border border-[var(--brand-border)] bg-white p-3.5">
                    <label htmlFor="checkout-coupon" className="mb-2 flex items-center gap-2 text-xs font-bold text-[var(--brand-text)]">
                      <Tag size={15} aria-hidden="true" /> Coupon code
                    </label>
                    <div className="flex gap-2">
                      <input
                        id="checkout-coupon"
                        value={couponCode}
                        onChange={(event) => {
                          setCouponCode(event.target.value);
                          setAppliedCoupon(null);
                          setCouponError("");
                        }}
                        placeholder="Enter coupon code"
                        autoComplete="off"
                        className="min-h-10 min-w-0 flex-1 rounded-lg border border-[var(--brand-border)] px-3 text-sm uppercase outline-none focus:border-[var(--brand-primary)]"
                      />
                      {activeCoupon ? (
                        <button type="button" onClick={removeCoupon} className="rounded-lg border border-[var(--brand-border)] px-3 text-sm font-bold text-[var(--brand-text)] hover:bg-[var(--brand-background)]">
                          Remove
                        </button>
                      ) : (
                        <button type="submit" disabled={couponApplying || !couponCode.trim()} className="min-w-20 rounded-lg bg-[var(--brand-primary)] px-3 text-sm font-bold text-white transition hover:bg-[var(--brand-primary-dark)] disabled:cursor-not-allowed disabled:opacity-50">
                          {couponApplying ? "Applying..." : "Apply"}
                        </button>
                      )}
                    </div>
                    {activeCoupon && (
                      <p className="mt-2 text-xs font-semibold text-green-700" role="status">
                        {activeCoupon.code} applied{activeCoupon.name ? ` — ${activeCoupon.name}` : ""}.
                      </p>
                    )}
                    {couponCartChanged && (
                      <p className="mt-2 text-xs text-amber-700" role="status">
                        Your cart changed. Apply the coupon again to update the discount.
                      </p>
                    )}
                    {couponError && <p className="mt-2 text-xs font-semibold text-red-700" role="alert">{couponError}</p>}
                  </form>
                  <dl className="space-y-2.5 text-sm">
                    <div className="flex justify-between gap-4"><dt className="text-[var(--brand-muted)]">Subtotal</dt><dd className="font-semibold text-[var(--brand-text)]">{formatCurrency(subtotal)}</dd></div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[var(--brand-muted)]">Coupon</dt>
                      <dd className="text-right font-semibold text-[var(--brand-text)]">
                        {activeCoupon
                          ? [activeCoupon.name, activeCoupon.code && `(${activeCoupon.code})`].filter(Boolean).join(" ")
                          : "No coupon applied"}
                      </dd>
                    </div>
                    {activeCoupon && (
                      <div className="flex justify-between gap-4 text-green-700">
                        <dt>Coupon discount</dt>
                        <dd className="font-semibold">−{formatCurrency(discountAmount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-4">
                      <dt className="text-[var(--brand-muted)]">Subtotal after coupon</dt>
                      <dd className="font-semibold text-[var(--brand-text)]">{formatCurrency(discountedSubtotal)}</dd>
                    </div>
                    <div className="flex justify-between gap-4">
                      <dt className="text-[var(--brand-muted)]">
                        {!pricingSettings
                          ? "GST"
                          : !pricingSettings.tax.enabled
                            ? "GST (disabled)"
                            : `GST (${taxRate}%, ${pricingSettings.tax.mode === "Tax Inclusive" ? "inclusive" : "exclusive"})`}
                      </dt>
                      <dd className="font-semibold text-[var(--brand-text)]">
                        {taxAmount == null
                          ? (pricingSettingsLoading ? <SkeletonBlock className="h-4 w-16" /> : "—")
                          : formatCurrency(taxAmount)}
                      </dd>
                    </div>
                    {pricingSettings && taxAmount != null && (
                      <p className="text-right text-xs leading-5 text-[var(--brand-muted)]" role="note">
                        {!pricingSettings.tax.enabled
                          ? "GST is disabled; no GST is added."
                          : pricingSettings.tax.mode === "Tax Inclusive"
                            ? `${formatCurrency(taxAmount)} GST is included in the after-coupon subtotal; it is not added again.`
                            : `${formatCurrency(discountedSubtotal)} × ${taxRate}% = ${formatCurrency(taxAmount)} GST added.`}
                      </p>
                    )}
                    <div className="flex justify-between gap-4">
                      <dt className="text-[var(--brand-muted)]">Delivery total</dt>
                      <dd className="font-semibold text-[var(--brand-text)]">
                        {pricingSettingsLoading
                          ? <SkeletonBlock className="h-4 w-20" />
                          : formatCurrency(deliveryCharge ?? 0)}
                      </dd>
                    </div>
                    {deliveryCharge !== null && pricingSettings && (
                      <>
                        <div className="space-y-1 pl-3 text-xs text-[var(--brand-muted)]">
                          <div className="flex justify-between gap-4">
                            <span>Base delivery</span><span>{formatCurrency(baseCharge || 0)}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span>Distance charge{distanceKm != null ? ` (${distanceKm.toFixed(2)} km)` : ""}</span>
                            <span>{formatCurrency(distanceCharge || 0)}</span>
                          </div>
                          <div className="flex justify-between gap-4">
                            <span>Express delivery</span><span>{formatCurrency(expressCharge || 0)}</span>
                          </div>
                        </div>
                        <p className="text-right text-xs leading-5 text-[var(--brand-muted)]" role="note">
                          {freeDelivery
                            ? `Free delivery: the after-coupon subtotal of ${formatCurrency(discountedSubtotal)} meets the ${formatCurrency(pricingSettings.delivery.freeDeliveryMinimum)} minimum.`
                            : deliveryCharge === 0 ? "No delivery fees are configured." : "Delivery is added after tax."}
                        </p>
                      </>
                    )}
                    <div className="flex justify-between gap-4 border-t border-[var(--brand-border)] pt-3 text-base">
                      <dt className="font-extrabold text-[var(--brand-primary-dark)]">Order total</dt>
                      <dd className="font-black text-[var(--brand-primary-dark)]">
                        {orderTotal == null
                          ? (pricingSettingsLoading
                            ? <SkeletonBlock className="h-5 w-20" />
                            : formatCurrency(0))
                          : formatCurrency(orderTotal)}
                      </dd>
                    </div>
                    {orderTotal != null && pricingSettings && deliveryCharge != null && (
                      <p className="text-right text-xs leading-5 text-[var(--brand-muted)]" role="note">
                        Order total = {formatCurrency(discountedSubtotal)}
                        {pricingSettings.tax.mode === "Tax Inclusive"
                          ? " (GST included)"
                          : ` + ${formatCurrency(taxAmount || 0)} GST`}
                        {` + ${formatCurrency(deliveryCharge)} delivery = ${formatCurrency(orderTotal)}`}
                      </p>
                    )}
                  </dl>
                  {pricingSettingsError ? (
                    <div className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      <p role="alert">Could not load pricing settings: {pricingSettingsError}</p>
                      <button type="button" onClick={() => {
                        setPricingSettingsLoading(true);
                        setPricingSettingsRetryKey((current) => current + 1);
                      }} className="shrink-0 font-bold underline">
                        Retry
                      </button>
                    </div>
                  ) : pricingSettings ? (
                    <div className="mt-3 space-y-1 text-[10px] leading-4 text-[var(--brand-muted)]">
                      <p>
                        Estimated delivery: <strong className="text-[var(--brand-primary-dark)]">3–5 working days</strong>
                        {" "}({deliveryDateWindow}).
                      </p>
                      <p>It may arrive a little earlier or later depending on the courier.</p>
                      <p>Orders meeting the free-delivery minimum pay no base, distance, or express delivery charges; maximum-distance limits still apply.</p>
                    </div>
                  ) : null}
                  {checkoutError && (
                    <p className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-xs font-semibold text-red-700" role="alert">
                      {checkoutError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handlePlaceOrder}
                    disabled={placingOrder || razorpayModalOpen || paymentResolutionRequired || loadingCart || pricingSettingsLoading || !pricingSettings || deliveryCharge == null || outsideDeliveryRange || missingStoreLocation || cartQuantityExceedsStock}
                    className="mt-4 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 text-sm font-bold text-white shadow-md transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    <LockKeyhole size={16} />
                    {placingOrder
                      ? pendingPayment ? "Verifying payment..." : "Processing order..."
                      : paymentResolutionRequired
                        ? "Contact shop about payment"
                        : pendingPayment
                        ? "Retry payment confirmation"
                        : paymentMethod === "cod"
                          ? "Place cash-on-delivery order"
                          : "Pay securely with Razorpay"}
                  </button>
                  {missingStoreLocation && (
                    <p className="mt-2 text-center text-xs font-semibold text-red-700" role="status">
                      {MISSING_STORE_LOCATION_MESSAGE}
                    </p>
                  )}
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-[var(--brand-muted)]">
                    <PackageCheck size={13} />
                    {paymentMethod === "cod" ? "Cash on delivery" : "Secure payment powered by Razorpay"}
                  </p>
                </div>
              </aside>
            </div>
          </div>
        )}
      </PageContainer>
    </main>
  );
};

export default Checkout;
