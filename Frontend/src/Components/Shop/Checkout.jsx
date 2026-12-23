import { useContext, useEffect, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  CreditCard,
  LocateFixed,
  LockKeyhole,
  MapPin,
  Minus,
  PackageCheck,
  Pencil,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Tag,
  Truck,
} from "lucide-react";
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

const CHECKOUT_STEPS = [
  { id: 1, title: "Address Details", shortTitle: "Address", subtitle: "Shipping info", Icon: MapPin },
  { id: 2, title: "Order Summary", shortTitle: "Summary", subtitle: "Items & coupon", Icon: ShoppingBag },
  { id: 3, title: "Preview All", shortTitle: "Preview", subtitle: "Review order", Icon: ClipboardCheck },
  { id: 4, title: "Payment", shortTitle: "Payment", subtitle: "Complete order", Icon: CreditCard },
];

const inputClass =
  "mt-1.5 min-h-11 w-full rounded-xl border border-[#dfc18f] bg-[#fffdf9] px-3.5 text-sm text-[#3d0a29] outline-none transition placeholder:text-[#9c8286] focus:border-[#6e164c] focus:bg-white focus:ring-4 focus:ring-[#6e164c]/10";
const MISSING_STORE_LOCATION_MESSAGE =
  "The store delivery location is not saved in the delivery settings. Please contact the shop to calculate delivery charges.";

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
  const enabledIndexes = options.flatMap((option, index) => (option.disabled ? [] : [index]));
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
          isOpen ? "border-[#6e164c] ring-4 ring-[#6e164c]/10" : ""
        } ${disabled ? "cursor-not-allowed bg-[#f6eee2] opacity-60" : ""}`}
      >
        <span className={selectedOption ? "truncate" : "truncate font-normal text-[#9c8286]"}>
          {selectedOption?.label || placeholder}
        </span>
        <ChevronDown
          size={17}
          aria-hidden="true"
          className={`shrink-0 text-[#6e164c] transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>
      {isOpen && (
        <div
          id={`${id}-listbox`}
          role="listbox"
          aria-labelledby={id}
          style={{ maxHeight: menuMaxHeight }}
          className={`absolute left-0 right-0 z-50 overflow-y-auto rounded-xl border border-[#d9ae57] bg-[#fffdf9] p-1.5 shadow-[0_14px_34px_rgba(74,15,53,0.18)] ${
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
                    ? "cursor-not-allowed text-[#9c8286] opacity-60"
                    : selected || active
                      ? "bg-[#5a0d3d] font-semibold text-[#fff9f0]"
                      : "cursor-pointer text-[#3d0a29] hover:bg-[#5a0d3d] hover:text-white"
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
    .map((image) => (typeof image === "string" ? image : image?.url || image?.path || image?.src || ""))
    .find(Boolean);
  return firstImage || "";
}

function makeBuyNowCheckoutItem(selection) {
  const product = selection?.product;
  const productId = Number(product?.id ?? product?.product_id ?? product?.productId);
  const color = String(selection?.variant?.colorName ?? selection?.variant?.color ?? "").trim();
  const size = String(selection?.size ?? "").trim();
  const quantity = Number(selection?.quantity ?? 1);
  if (!product || !Number.isSafeInteger(productId) || productId < 1 || !color || !size
      || !Number.isSafeInteger(quantity) || quantity < 1 || quantity > 999) return null;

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

const StepHeader = ({ icon: Icon, eyebrow, title, subtitle, action }) => (
  <div className="flex flex-wrap items-center justify-between gap-3 border-b-[2px] border-[#d9ae57] bg-gradient-to-r from-[#46062e] via-[#6e144c] to-[#4b0832] px-5 py-4 text-white">
    <div className="flex items-center gap-3.5">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#f3d17a]/80 bg-[#fffaf0]/12 text-[#f7da8a] shadow-inner">
        <Icon size={18} strokeWidth={2.1} aria-hidden="true" />
      </span>
      <div>
        {eyebrow && (
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#f5dfb2]/90">
            {eyebrow}
          </p>
        )}
        <h2 className="font-serif text-[20px] font-bold leading-tight text-[#fffaf2] sm:text-[22px]">
          {title}
        </h2>
        {subtitle && (
          <p className="mt-0.5 text-[12px] text-[#f5dfb2]/85">{subtitle}</p>
        )}
      </div>
    </div>
    {action}
  </div>
);

const CheckoutSkeleton = () => (
  <div role="status" aria-label="Loading checkout" aria-busy="true" className="space-y-5">
    <div className="rounded-[20px] border-[1.5px] border-[#d9ae57]/70 bg-[#fffdf9] p-4 sm:p-5 xl:hidden">
      <div className="grid grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="flex flex-col items-center gap-2">
            <SkeletonBlock className="h-10 w-10 rounded-full" />
            <SkeletonBlock className="h-3 w-16" />
          </div>
        ))}
      </div>
    </div>
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[220px_minmax(0,1fr)_420px]">
      <section className="hidden rounded-[18px] border border-[#dfc18f]/70 bg-[#fffdf9] p-4 shadow-sm xl:block">
        <SkeletonBlock className="h-5 w-28" />
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3].map((item) => (
            <SkeletonBlock key={item} className="h-16 w-full rounded-[14px]" />
          ))}
        </div>
      </section>
      <section className="overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57]/80 bg-[#fffdf9] shadow-sm">
        <SkeletonBlock className="h-20 w-full rounded-none" />
        <div className="p-5 sm:p-7">
          <SkeletonBlock className="h-11 w-full rounded-xl" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((item) => <SkeletonBlock key={item} className="h-11 rounded-xl" />)}
          </div>
          <SkeletonBlock className="mt-5 h-20 w-full rounded-xl" />
        </div>
      </section>
      <section className="overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57]/80 bg-[#fffdf9] shadow-sm">
        <SkeletonBlock className="h-14 w-full rounded-none" />
        <div className="space-y-4 p-5">
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-4/5" />
          <SkeletonBlock className="h-4 w-3/4" />
          <SkeletonBlock className="mt-4 h-10 w-full rounded-full" />
        </div>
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
  const stepperRef = useRef(null);
  const desktopStepperRef = useRef(null);
  const buyNowSelection = location.state?.buyNowItem;
  const buyNowCheckoutItem = makeBuyNowCheckoutItem(buyNowSelection);
  const isBuyNow = Boolean(buyNowCheckoutItem);

  const [currentStep, setCurrentStep] = useState(1);
  const [stepError, setStepError] = useState("");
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
      if (typeof taxResponse.data?.enabled !== "boolean"
          || !Number.isFinite(taxRate) || taxRate < 0 || taxRate > 100
          || !["Tax Exclusive", "Tax Inclusive"].includes(taxResponse.data?.mode)) {
        throw new Error("The tax settings response was invalid.");
      }
      if (!Number.isFinite(deliveryBaseCharge) || deliveryBaseCharge < 0
          || !Number.isFinite(freeDeliveryMinimum) || freeDeliveryMinimum < 0
          || !Number.isFinite(perKmCharge) || perKmCharge < 0
          || !Number.isFinite(maxDeliveryDistance) || maxDeliveryDistance < 0 || maxDeliveryDistance > 20015
          || !Number.isFinite(expressCharge) || expressCharge < 0
          || !["Local", "City", "Custom radius"].includes(deliveryResponse.data?.deliveryArea)
          || typeof deliveryResponse.data?.expressDelivery !== "boolean"
          || typeof deliveryResponse.data?.estimatedDelivery !== "string"
          || (storeLatitude === null) !== (storeLongitude === null)
          || (storeLatitude !== null && (!Number.isFinite(storeLatitude) || storeLatitude < -90 || storeLatitude > 90))
          || (storeLongitude !== null && (!Number.isFinite(storeLongitude) || storeLongitude < -180 || storeLongitude > 180))) {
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
    item.available_stock != null && Number(item.quantity) > Number(item.available_stock),
  );
  const itemCount = checkoutItems.reduce((total, item) => total + Number(item.quantity || 0), 0);
  const subtotal = checkoutItems.reduce(
    (total, item) => total + Number(item.offer_price ?? item.price ?? 0) * Number(item.quantity || 0),
    0,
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

  const scrollToStepper = () => {
    const visibleStepper =
      stepperRef.current?.offsetParent !== null ? stepperRef.current : desktopStepperRef.current;
    visibleStepper?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const validateAddressStep = () => {
    if (!address.name.trim() || !address.email.trim() || !address.phone.trim()
        || !address.street.trim() || !address.city.trim() || !address.state.trim()
        || !address.country.trim()) {
      return "Please complete all required delivery details before continuing.";
    }
    if (!/^\d{6}$/.test(String(address.pinCode).trim())) {
      return "Please enter a valid 6-digit PIN code before continuing.";
    }
    if (!pricingSettings || pricingSettingsLoading) {
      return "Please wait for tax and delivery settings to finish loading.";
    }
    if (missingStoreLocation) {
      return MISSING_STORE_LOCATION_MESSAGE;
    }
    if (outsideDeliveryRange) {
      return deliveryUnavailableReason;
    }
    if (deliveryCharge == null || missingCustomerLocation) {
      return "Please use your current location or click “Calculate delivery charges” before continuing.";
    }
    return "";
  };

  const validateSummaryStep = () => {
    if (cartQuantityExceedsStock) {
      return "One or more items exceed available stock. Please adjust quantities before continuing.";
    }
    if (!pricingSettings || pricingSettingsLoading) {
      return "Please wait for tax and delivery settings to finish loading.";
    }
    return "";
  };

  const goToStep = (targetStep) => {
    setStepError("");
    setCheckoutError("");
    if (targetStep === currentStep) return;

    if (targetStep < currentStep) {
      setCurrentStep(targetStep);
      scrollToStepper();
      return;
    }

    // Forward validation for every step before targetStep
    if (targetStep >= 2) {
      const addrErr = validateAddressStep();
      if (addrErr) {
        setCurrentStep(1);
        setStepError(addrErr);
        scrollToStepper();
        return;
      }
    }
    if (targetStep >= 3) {
      const sumErr = validateSummaryStep();
      if (sumErr) {
        setCurrentStep(2);
        setStepError(sumErr);
        scrollToStepper();
        return;
      }
    }

    setCurrentStep(targetStep);
    scrollToStepper();
  };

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
      if (!Number.isFinite(discount) || discount <= 0
          || !Number.isFinite(validatedSubtotal)
          || Math.abs(validatedSubtotal - subtotal) > 0.01) {
        throw new Error("The coupon response was invalid. Please refresh your cart and try again.");
      }
      setAppliedCoupon({
        ...response.data.coupon,
        discountAmount: discount,
        cartSignature,
      });
      setCouponCode(String(response.data.coupon?.code || couponCode).toUpperCase());
      toast.success("Coupon applied!");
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
    setStepError("");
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
      const coords = await geocodeAddress(address);
      setCustomerLocation(coords);
      toast.success("Delivery charges calculated!");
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
    setStepError("");
    setCustomerLocation(null);
    try {
      const coords = await getCurrentCoordinates();
      setCustomerLocation(coords);
      setLocationError("");
      try {
        const fetchedAddress = await reverseGeocodeCoordinates(coords);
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
    setStepError("");
    if (["street", "city", "state", "country", "pinCode"].includes(field)) {
      setCustomerLocation(null);
      setAddressCalculationError("");
    }
    setAddress((current) => ({ ...current, [field]: value }));
  };
  const selectSavedAddress = (addressId) => {
    setSelectedSavedAddressId(addressId);
    setStepError("");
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
          .join(" ")
        || error.message
        || "Payment confirmation could not be completed. Retry confirmation before paying again.",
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
    const addrErr = validateAddressStep();
    if (addrErr) {
      setCurrentStep(1);
      setStepError(addrErr);
      if (missingStoreLocation) toast.error(MISSING_STORE_LOCATION_MESSAGE);
      scrollToStepper();
      return;
    }
    const sumErr = validateSummaryStep();
    if (sumErr) {
      setCurrentStep(2);
      setStepError(sumErr);
      scrollToStepper();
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
        theme: { color: "#6e144c" },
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

  const progressPercent = ((currentStep - 1) / (CHECKOUT_STEPS.length - 1)) * 100;

  return (
    <main className="min-h-screen bg-gradient-to-b from-[#fffaf3] via-[#fdf5ea] to-[#f8ede0] pb-14">
      <PageHeader title="Checkout" breadcrumbTitle="Checkout" />
      <PageContainer className="py-6 sm:py-8">
        {!isBuyNow && loadingCart ? (
          <CheckoutSkeleton />
        ) : checkoutItems.length === 0 ? (
          <section className="mx-auto max-w-xl rounded-[24px] border-[2px] border-[#d9ae57] bg-gradient-to-b from-[#fffdf9] to-[#f9eee0] px-6 py-14 text-center shadow-[0_18px_42px_-12px_rgba(74,15,53,0.16)]">
            <span className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border-[1.5px] border-[#e4be63] bg-gradient-to-b from-[#72144e] to-[#460830] text-[#f7da8a] shadow-md">
              <PackageCheck size={30} aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-serif text-2xl font-bold text-[#460830]">Your cart is empty</h2>
            <p className="mt-2 text-sm text-[#755a60]">Add products to your cart before checking out.</p>
            <Link
              to="/explore"
              className="luxury-card-btn mt-6 inline-flex min-h-11 items-center justify-center gap-2 rounded-full border-[1.5px] border-[#e8c366] px-7 text-sm font-bold text-white transition hover:-translate-y-0.5"
            >
              <ShoppingBag size={16} aria-hidden="true" />
              Explore products
            </Link>
          </section>
        ) : (
          <div className="space-y-6">
            {/* Luxury 4-Step Progress Stepper */}
            <nav
              ref={stepperRef}
              aria-label="Checkout progress"
              className="scroll-mt-24 rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-r from-[#fffdf9] via-[#fdf3e4] to-[#fffaf2] px-4 py-4 shadow-[0_12px_30px_-14px_rgba(74,15,53,0.18),inset_0_1px_0_rgba(255,255,255,0.92)] sm:px-7 sm:py-5 xl:hidden"
            >
              <ol className="relative flex items-start justify-between">
                {/* Base connector track */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[12.5%] right-[12.5%] top-[19px] h-[3px] rounded-full bg-[#ead7b7] sm:top-[21px]"
                />
                {/* Filled active progress track */}
                <span
                  aria-hidden="true"
                  style={{ width: `${progressPercent * 0.75}%` }}
                  className="pointer-events-none absolute left-[12.5%] top-[19px] h-[3px] rounded-full bg-gradient-to-r from-[#6e144c] via-[#a33172] to-[#d99f2c] transition-all duration-300 sm:top-[21px]"
                />

                {CHECKOUT_STEPS.map((step) => {
                  const isActive = currentStep === step.id;
                  const isCompleted = currentStep > step.id;
                  const StepIcon = step.Icon;
                  return (
                    <li key={step.id} className="relative z-10 flex w-1/4 flex-col items-center text-center">
                      <button
                        type="button"
                        onClick={() => goToStep(step.id)}
                        aria-current={isActive ? "step" : undefined}
                        className="group flex flex-col items-center gap-1.5 focus-visible:outline-none sm:gap-2"
                      >
                        <span
                          className={`flex h-10 w-10 items-center justify-center rounded-full border-[2px] transition-all duration-200 sm:h-11 sm:w-11 ${
                            isActive
                              ? "border-[#f3cf72] bg-gradient-to-b from-[#7a1653] via-[#5c0d3e] to-[#460830] text-[#fff8e6] shadow-[0_6px_18px_-4px_rgba(74,15,53,0.48),0_0_0_3px_rgba(217,174,87,0.22)]"
                              : isCompleted
                                ? "border-[#c98f1e] bg-gradient-to-b from-[#fae297] via-[#ebc056] to-[#d79b28] text-[#460830] shadow-[0_4px_12px_-4px_rgba(176,118,18,0.45)] group-hover:scale-105"
                                : "border-[#dfc18f] bg-[#fffaf2] text-[#8a6d71] group-hover:border-[#c99635] group-hover:text-[#5a0d3d]"
                          }`}
                        >
                          {isCompleted ? (
                            <Check size={18} strokeWidth={2.8} aria-hidden="true" />
                          ) : (
                            <StepIcon size={17} strokeWidth={2.1} aria-hidden="true" />
                          )}
                        </span>
                        <div>
                          <p
                            className={`text-[11px] font-bold leading-tight sm:text-[13px] ${
                              isActive
                                ? "text-[#4a0b33]"
                                : isCompleted
                                  ? "text-[#6e164c]"
                                  : "text-[#8a6d71]"
                            }`}
                          >
                            <span className="sm:hidden">{step.shortTitle}</span>
                            <span className="hidden sm:inline">{step.title}</span>
                          </p>
                          <p className="mt-0.5 hidden text-[11px] text-[#7c6166] md:block">
                            {step.subtitle}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </nav>

            {/* Main 3-Column Layout */}
            <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_420px] xl:grid-cols-[220px_minmax(0,1fr)_420px]">
              {/* Desktop Checkout Steps */}
              <aside
                ref={desktopStepperRef}
                className="hidden overflow-hidden rounded-[18px] border border-[#dfc18f] bg-[#fffdf9] p-4 shadow-sm xl:sticky xl:top-28 xl:block"
              >
                <div className="mb-4 border-b border-[#ebd7b4] pb-3">
                  <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#b87916]">Checkout</p>
                  <h2 className="mt-1 font-serif text-lg font-bold text-[#4a0b33]">Your steps</h2>
                </div>
                <ol className="space-y-2">
                  {CHECKOUT_STEPS.map((step) => {
                    const isActive = currentStep === step.id;
                    const isCompleted = currentStep > step.id;
                    const StepIcon = step.Icon;
                    return (
                      <li key={step.id}>
                        <button
                          type="button"
                          onClick={() => goToStep(step.id)}
                          aria-current={isActive ? "step" : undefined}
                          className={`flex w-full items-center gap-3 rounded-[14px] border px-3 py-3 text-left transition ${
                            isActive
                              ? "border-[#d9ae57] bg-gradient-to-r from-[#6e144c] to-[#4a0b33] text-white shadow-[0_8px_18px_-10px_rgba(74,15,53,0.55)]"
                              : isCompleted
                                ? "border-[#dfc18f] bg-[#fff8e8] text-[#5a0d3d] hover:border-[#c99635]"
                                : "border-transparent bg-[#fffaf3] text-[#80666c] hover:border-[#ead6b4] hover:bg-white"
                          }`}
                        >
                          <span
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full border ${
                              isActive
                                ? "border-[#f0ce72] bg-white/12 text-[#f8d982]"
                                : isCompleted
                                  ? "border-[#d7a93f] bg-[#f9dfa2] text-[#5a0d3d]"
                                  : "border-[#ead6b4] bg-white text-[#9a7d82]"
                            }`}
                          >
                            {isCompleted ? (
                              <Check size={16} strokeWidth={2.8} aria-hidden="true" />
                            ) : (
                              <StepIcon size={16} aria-hidden="true" />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className={`block text-[12.5px] font-bold ${isActive ? "text-white" : "text-[#4a0b33]"}`}>
                              {step.title}
                            </span>
                            <span className={`mt-0.5 block text-[10.5px] ${isActive ? "text-[#f7dfac]" : "text-[#876d73]"}`}>
                              {step.subtitle}
                            </span>
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ol>
              </aside>

              {/* Center Active Step Card */}
              <section className="overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-b from-[#fffdf9] via-[#fffaf2] to-[#f9eee0] shadow-[0_18px_42px_-14px_rgba(74,15,53,0.18),inset_0_1px_0_rgba(255,255,255,0.92)]">
                {/* STEP 1: ADDRESS DETAILS */}
                {currentStep === 1 && (
                  <>
                    <StepHeader
                      icon={MapPin}
                      eyebrow="Step 1 of 4"
                      title="Address Details"
                      subtitle="Enter the shipping address for this order."
                    />

                    <div className="p-5 sm:p-6">
                      {/* Saved address selector */}
                      <div className="mb-5">
                        <div className="block text-xs font-bold text-[#4a0b33]">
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
                          <p className="mt-2 text-xs text-[#7c6166]">
                            No saved addresses yet. Enter your delivery details below.
                          </p>
                        ) : null}
                      </div>

                      {/* Geolocation card */}
                      <div className="mb-5 grid grid-cols-1 gap-3 rounded-[16px] border border-[#dfc18f] bg-gradient-to-r from-[#fffaf2] to-[#f8ebd6] p-4 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-[#4a0b33]">Calculate delivery from your location</p>
                          <p className="mt-1 text-xs leading-5 text-[#6f545c]">
                            Use your current location to fill the address, or enter it manually and calculate delivery charges below. Location lookups use OpenStreetMap Nominatim.
                          </p>
                          <p className="mt-1 text-[10px] text-[#8a6d71]">
                            © OpenStreetMap contributors · Open Database License (ODbL)
                          </p>
                          {distanceKm !== null && (
                            <p className="mt-1.5 inline-flex items-center gap-1.5 rounded-full border border-[#d9ae57]/80 bg-[#fff5e0] px-2.5 py-0.5 text-[11.5px] font-bold text-[#530d3b]" role="status">
                              <Truck size={12} className="text-[#c99021]" aria-hidden="true" />
                              Approximate distance: {distanceKm.toFixed(1)} km
                            </p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={useCurrentLocation}
                          disabled={locatingCustomer || calculatingAddress}
                          className="luxury-card-btn inline-flex min-h-10 w-full shrink-0 items-center justify-center gap-2 rounded-full border border-[#e8c366] px-4 py-2 text-xs font-bold text-white transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60 sm:w-auto"
                        >
                          <LocateFixed size={15} aria-hidden="true" />
                          {locatingCustomer ? "Getting location..." : "Use current location"}
                        </button>
                        {locationError && (
                          <p className="w-full text-xs font-semibold text-red-700 sm:col-span-2" role="alert">
                            {locationError}
                          </p>
                        )}
                        {deliveryUnavailableReason && (
                          <p
                            className={`w-full text-xs font-semibold sm:col-span-2 ${
                              outsideDeliveryRange ? "text-red-700" : "text-[#6f545c]"
                            }`}
                            role={outsideDeliveryRange ? "alert" : "status"}
                          >
                            {deliveryUnavailableReason}
                          </p>
                        )}
                        {customerLocation && (
                          <p className="w-full text-[10px] text-[#8a6d71] sm:col-span-2">
                            Your location is used only in this browser for this estimate and is not saved.
                          </p>
                        )}
                      </div>

                      {/* Address Form Grid */}
                      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
                        <label className="block text-xs font-bold text-[#4a0b33]">
                          Full name *
                          <input
                            className={inputClass}
                            value={address.name}
                            onChange={(event) => updateAddress("name", event.target.value)}
                            placeholder="Enter your full name"
                            autoComplete="name"
                            required
                          />
                        </label>
                        <label className="block text-xs font-bold text-[#4a0b33]">
                          Email address *
                          <input
                            className={inputClass}
                            type="email"
                            value={address.email}
                            onChange={(event) => updateAddress("email", event.target.value)}
                            placeholder="Enter your email address"
                            autoComplete="email"
                            required
                          />
                        </label>
                        <label className="block text-xs font-bold text-[#4a0b33]">
                          Phone number *
                          <input
                            className={inputClass}
                            type="tel"
                            value={address.phone}
                            onChange={(event) => updateAddress("phone", event.target.value)}
                            placeholder="Enter your phone number"
                            autoComplete="tel"
                            required
                          />
                        </label>
                        <label className="block text-xs font-bold text-[#4a0b33]">
                          Street address *
                          <input
                            className={inputClass}
                            value={address.street}
                            onChange={(event) => updateAddress("street", event.target.value)}
                            placeholder="House number and street name"
                            autoComplete="street-address"
                            required
                          />
                        </label>
                        <label className="block text-xs font-bold text-[#4a0b33]">
                          City *
                          <input
                            className={inputClass}
                            value={address.city}
                            onChange={(event) => updateAddress("city", event.target.value)}
                            placeholder="Enter your city"
                            autoComplete="address-level2"
                            required
                          />
                        </label>
                        <div className="block text-xs font-bold text-[#4a0b33]">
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
                        <div className="block text-xs font-bold text-[#4a0b33]">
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
                        <label className="block text-xs font-bold text-[#4a0b33]">
                          PIN code *
                          <input
                            className={inputClass}
                            inputMode="numeric"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            value={address.pinCode}
                            onChange={(event) => updateAddress("pinCode", event.target.value)}
                            placeholder="Enter 6-digit PIN code"
                            autoComplete="postal-code"
                            required
                          />
                        </label>
                      </div>

                      <div className="mt-5 flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={calculateDeliveryFromAddress}
                          disabled={calculatingAddress || locatingCustomer}
                          className="luxury-card-btn-light inline-flex min-h-10 items-center justify-center gap-2 rounded-full px-5 text-xs font-bold text-[#4a0b33] transition hover:-translate-y-0.5 disabled:cursor-wait disabled:opacity-60"
                        >
                          <MapPin size={15} aria-hidden="true" />
                          {calculatingAddress ? "Calculating delivery..." : "Calculate delivery charges"}
                        </button>
                        {customerLocation && !outsideDeliveryRange && (
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                            <Check size={14} strokeWidth={2.5} aria-hidden="true" />
                            Delivery calculated
                          </span>
                        )}
                      </div>
                      {addressCalculationError && (
                        <p className="mt-2 text-xs font-semibold text-red-700" role="alert">
                          {addressCalculationError}
                        </p>
                      )}

                      {pricingSettings?.delivery.expressDelivery && (
                        <label className="mt-5 flex cursor-pointer items-center justify-between gap-4 rounded-[16px] border border-[#dfc18f] bg-[#fffaf2] px-4 py-3.5 transition hover:border-[#c99635]">
                          <span>
                            <span className="block text-sm font-bold text-[#4a0b33]">Express delivery</span>
                            <span className="mt-0.5 block text-xs text-[#6f545c]">
                              {freeDelivery
                                ? "Free because this order meets the free-delivery minimum."
                                : `Add ${formatCurrency(pricingSettings.delivery.expressCharge)} to this order.`}
                            </span>
                          </span>
                          <input
                            type="checkbox"
                            checked={expressDeliverySelected}
                            onChange={(event) => setExpressDeliverySelected(event.target.checked)}
                            className="h-5 w-5 accent-[#6e164c]"
                          />
                        </label>
                      )}

                      {stepError && (
                        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700" role="alert">
                          {stepError}
                        </p>
                      )}

                      {/* Footer Actions */}
                      <div className="mt-6 flex flex-wrap items-center justify-end gap-3 border-t border-[#ebd7b4] pt-5">
                        <button
                          type="button"
                          onClick={() => goToStep(2)}
                          className="luxury-card-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border-[2px] border-[#e8c366] px-7 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(74,15,53,0.42)] transition hover:-translate-y-0.5 hover:brightness-105"
                        >
                          <span>Continue to Order Summary</span>
                          <ChevronRight size={17} strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* STEP 2: ORDER SUMMARY */}
                {currentStep === 2 && (
                  <>
                    <StepHeader
                      icon={ShoppingBag}
                      eyebrow="Step 2 of 4"
                      title="Order Summary"
                      subtitle={`${itemCount} ${itemCount === 1 ? "item" : "items"} in your order`}
                    />

                    <div className="p-5 sm:p-6">
                      {/* Itemized List */}
                      <div className="space-y-3.5">
                        {checkoutItems.map((item) => {
                          const quantity = Number(item.quantity || 0);
                          const price = Number(item.offer_price ?? item.price ?? 0);
                          const maxQuantity = Number(item.available_stock ?? 999);
                          return (
                            <article
                              key={item.id}
                              className="flex gap-3.5 rounded-[16px] border border-[#dfc18f] bg-gradient-to-br from-[#fffdf9] via-[#fffaf3] to-[#fbf2e4] p-3.5 shadow-[0_6px_16px_-10px_rgba(74,15,53,0.12)]"
                            >
                              <div className="h-[96px] w-[82px] shrink-0 overflow-hidden rounded-[12px] border-[1.5px] border-[#d9ae57] bg-[#fffaf3]">
                                <img
                                  src={resolveBackendImageUrl(item.image)}
                                  alt={item.name || "Product"}
                                  className="h-full w-full object-cover object-top"
                                />
                              </div>

                              <div className="flex min-w-0 flex-1 flex-col justify-between">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h3 className="line-clamp-2 text-[14px] font-bold leading-snug text-[#460830]">
                                      {item.name || "Fashion Hub style"}
                                    </h3>
                                    {(item.variant_color || item.colorName || item.variant_size || item.size) && (
                                      <p className="mt-1 text-xs text-[#7c6166]">
                                        {[item.variant_color || item.colorName, item.variant_size || item.size].filter(Boolean).join(" · ")}
                                      </p>
                                    )}
                                    <p className="mt-1 text-xs font-medium text-[#6f545c] tabular-nums">
                                      {formatCurrency(price)} each
                                    </p>
                                  </div>
                                  <p className="shrink-0 text-[15.5px] font-extrabold tabular-nums text-[#5a0d3d]">
                                    {formatCurrency(price * quantity)}
                                  </p>
                                </div>

                                {!isBuyNow && item.available_stock != null && quantity > maxQuantity && (
                                  <p className="mt-1.5 text-[11px] font-semibold text-red-700" role="alert">
                                    Only {maxQuantity} available. Reduce the quantity to continue.
                                  </p>
                                )}

                                <div className="mt-2.5 flex items-center justify-between gap-2">
                                  {isBuyNow ? (
                                    <span className="rounded-full border border-[#e3c894] bg-[#fff5e0] px-3 py-1 text-xs font-bold text-[#5a0d3d]">
                                      Qty: {quantity}
                                    </span>
                                  ) : (
                                    <div className="inline-flex items-center rounded-full border border-[#d9ae57]/90 bg-[#fffaf2] px-1 py-0.5">
                                      <button
                                        type="button"
                                        onClick={() => updateCartQuantity(item.id, quantity - 1)}
                                        disabled={quantity <= 1}
                                        aria-label={`Decrease quantity of ${item.name || "product"}`}
                                        className="flex h-6 w-6 items-center justify-center rounded-full text-[#5a0d3d] transition hover:bg-[#f4e4c9] disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        <Minus size={13} strokeWidth={2.5} aria-hidden="true" />
                                      </button>
                                      <span className="min-w-7 text-center text-xs font-bold tabular-nums text-[#460830]" aria-live="polite">
                                        {quantity}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => updateCartQuantity(item.id, quantity + 1)}
                                        disabled={quantity >= maxQuantity}
                                        aria-label={`Increase quantity of ${item.name || "product"}`}
                                        className="flex h-6 w-6 items-center justify-center rounded-full text-[#5a0d3d] transition hover:bg-[#f4e4c9] disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        <Plus size={13} strokeWidth={2.5} aria-hidden="true" />
                                      </button>
                                    </div>
                                  )}
                                  <span className="text-[11px] font-medium tabular-nums text-[#8a6d71]">
                                    {formatCurrency(price)} × {quantity}
                                  </span>
                                </div>
                              </div>
                            </article>
                          );
                        })}
                      </div>

                      {/* Coupon Card */}
                      <form
                        onSubmit={applyCoupon}
                        className="mt-5 rounded-[16px] border border-[#dfc18f] bg-[#fffaf2] p-4"
                      >
                        <label htmlFor="checkout-coupon" className="mb-2 flex items-center gap-2 text-xs font-bold text-[#4a0b33]">
                          <Tag size={15} className="text-[#c99021]" aria-hidden="true" />
                          Have a coupon code?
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
                            className="min-h-10 min-w-0 flex-1 rounded-full border border-[#dfc18f] bg-white px-4 text-sm uppercase text-[#3d0a29] outline-none transition focus:border-[#6e164c] focus:ring-2 focus:ring-[#6e164c]/12"
                          />
                          {activeCoupon ? (
                            <button
                              type="button"
                              onClick={removeCoupon}
                              className="rounded-full border border-[#6e164c]/50 bg-white px-4 text-xs font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2]"
                            >
                              Remove
                            </button>
                          ) : (
                            <button
                              type="submit"
                              disabled={couponApplying || !couponCode.trim()}
                              className="luxury-card-btn min-w-24 rounded-full border border-[#e8c366] px-4 text-xs font-bold text-white transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {couponApplying ? "Applying..." : "Apply"}
                            </button>
                          )}
                        </div>
                        {activeCoupon && (
                          <p className="mt-2 text-xs font-semibold text-emerald-700" role="status">
                            {activeCoupon.code} applied{activeCoupon.name ? ` — ${activeCoupon.name}` : ""}.
                          </p>
                        )}
                        {couponCartChanged && (
                          <p className="mt-2 text-xs text-amber-700" role="status">
                            Your cart changed. Apply the coupon again to update the discount.
                          </p>
                        )}
                        {couponError && (
                          <p className="mt-2 text-xs font-semibold text-red-700" role="alert">
                            {couponError}
                          </p>
                        )}
                      </form>

                      {/* Detailed Price Breakdown */}
                      <div className="mt-5 rounded-[16px] border border-[#dfc18f] bg-[#fffdf9] p-4 sm:p-5">
                        <h3 className="mb-3 font-serif text-[17px] font-bold text-[#4a0b33]">Price Breakdown</h3>
                        <dl className="space-y-2.5 text-sm">
                          <div className="flex justify-between gap-4">
                            <dt className="text-[#6f545c]">Subtotal</dt>
                            <dd className="font-semibold tabular-nums text-[#3d0a29]">{formatCurrency(subtotal)}</dd>
                          </div>
                          <div className="flex justify-between gap-4">
                            <dt className="text-[#6f545c]">Coupon</dt>
                            <dd className="text-right font-semibold text-[#3d0a29]">
                              {activeCoupon
                                ? [activeCoupon.name, activeCoupon.code && `(${activeCoupon.code})`].filter(Boolean).join(" ")
                                : "No coupon applied"}
                            </dd>
                          </div>
                          {activeCoupon && (
                            <div className="flex justify-between gap-4 text-emerald-700">
                              <dt>Coupon discount</dt>
                              <dd className="font-bold tabular-nums">−{formatCurrency(discountAmount)}</dd>
                            </div>
                          )}
                          <div className="flex justify-between gap-4">
                            <dt className="text-[#6f545c]">Subtotal after coupon</dt>
                            <dd className="font-semibold tabular-nums text-[#3d0a29]">{formatCurrency(discountedSubtotal)}</dd>
                          </div>
                          <div className="flex justify-between gap-4">
                            <dt className="text-[#6f545c]">
                              {!pricingSettings
                                ? "GST"
                                : !pricingSettings.tax.enabled
                                  ? "GST (disabled)"
                                  : `GST (${taxRate}%, ${pricingSettings.tax.mode === "Tax Inclusive" ? "inclusive" : "exclusive"})`}
                            </dt>
                            <dd className="font-semibold tabular-nums text-[#3d0a29]">
                              {taxAmount == null
                                ? (pricingSettingsLoading ? <SkeletonBlock className="h-4 w-16" /> : "—")
                                : formatCurrency(taxAmount)}
                            </dd>
                          </div>
                          {pricingSettings && taxAmount != null && (
                            <p className="text-right text-[11px] leading-4 text-[#8a6d71]" role="note">
                              {!pricingSettings.tax.enabled
                                ? "GST is disabled; no GST is added."
                                : pricingSettings.tax.mode === "Tax Inclusive"
                                  ? `${formatCurrency(taxAmount)} GST is included in the after-coupon subtotal; it is not added again.`
                                  : `${formatCurrency(discountedSubtotal)} × ${taxRate}% = ${formatCurrency(taxAmount)} GST added.`}
                            </p>
                          )}
                          <div className="flex justify-between gap-4">
                            <dt className="text-[#6f545c]">Delivery total</dt>
                            <dd className="font-semibold tabular-nums text-[#3d0a29]">
                              {pricingSettingsLoading ? <SkeletonBlock className="h-4 w-20" /> : formatCurrency(deliveryCharge ?? 0)}
                            </dd>
                          </div>
                          {deliveryCharge !== null && pricingSettings && (
                            <>
                              <div className="space-y-1 border-l-2 border-[#ebd7b4] pl-3 text-xs text-[#7c6166]">
                                <div className="flex justify-between gap-4">
                                  <span>Base delivery</span>
                                  <span className="tabular-nums">{formatCurrency(baseCharge || 0)}</span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span>Distance charge{distanceKm != null ? ` (${distanceKm.toFixed(2)} km)` : ""}</span>
                                  <span className="tabular-nums">{formatCurrency(distanceCharge || 0)}</span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span>Express delivery</span>
                                  <span className="tabular-nums">{formatCurrency(expressCharge || 0)}</span>
                                </div>
                              </div>
                              <p className="text-right text-[11px] leading-4 text-[#8a6d71]" role="note">
                                {freeDelivery
                                  ? `Free delivery: the after-coupon subtotal of ${formatCurrency(discountedSubtotal)} meets the ${formatCurrency(pricingSettings.delivery.freeDeliveryMinimum)} minimum.`
                                  : deliveryCharge === 0 ? "No delivery fees are configured." : "Delivery is added after tax."}
                              </p>
                            </>
                          )}
                          <div className="flex justify-between gap-4 border-t border-[#ebd7b4] pt-3 text-base">
                            <dt className="font-extrabold text-[#4a0b33]">Order total</dt>
                            <dd className="text-lg font-extrabold tabular-nums text-[#5a0d3d]">
                              {orderTotal == null
                                ? (pricingSettingsLoading ? <SkeletonBlock className="h-5 w-20" /> : formatCurrency(0))
                                : formatCurrency(orderTotal)}
                            </dd>
                          </div>
                          {orderTotal != null && pricingSettings && deliveryCharge != null && (
                            <p className="text-right text-[11px] leading-4 text-[#8a6d71]" role="note">
                              Order total = {formatCurrency(discountedSubtotal)}
                              {pricingSettings.tax.mode === "Tax Inclusive"
                                ? " (GST included)"
                                : ` + ${formatCurrency(taxAmount || 0)} GST`}
                              {` + ${formatCurrency(deliveryCharge)} delivery = ${formatCurrency(orderTotal)}`}
                            </p>
                          )}
                        </dl>
                      </div>

                      {stepError && (
                        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700" role="alert">
                          {stepError}
                        </p>
                      )}

                      {/* Footer Actions */}
                      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#ebd7b4] pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <button
                          type="button"
                          onClick={() => goToStep(1)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#6e164c] bg-[#fffdf9] px-6 text-sm font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2]"
                        >
                          <ChevronLeft size={16} strokeWidth={2.5} aria-hidden="true" />
                          <span>Back to Address</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => goToStep(3)}
                          className="luxury-card-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border-[2px] border-[#e8c366] px-7 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(74,15,53,0.42)] transition hover:-translate-y-0.5 hover:brightness-105"
                        >
                          <span>Continue to Preview</span>
                          <ChevronRight size={17} strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* STEP 3: PREVIEW ALL */}
                {currentStep === 3 && (
                  <>
                    <StepHeader
                      icon={ClipboardCheck}
                      eyebrow="Step 3 of 4"
                      title="Preview Your Order"
                      subtitle="Double-check your address, items, and total before payment."
                    />

                    <div className="p-5 sm:p-6">
                      <div className="grid gap-4 md:grid-cols-2">
                        {/* Shipping Address Preview Card */}
                        <div className="overflow-hidden rounded-[16px] border border-[#dfc18f] bg-[#fffdf9]">
                          <div className="flex items-center justify-between border-b border-[#ebd7b4] bg-gradient-to-r from-[#fff8ec] to-[#f8ebd6] px-4 py-2.5">
                            <span className="flex items-center gap-2 font-serif text-[15px] font-bold text-[#4a0b33]">
                              <MapPin size={15} className="text-[#c99021]" aria-hidden="true" />
                              Shipping Address
                            </span>
                            <button
                              type="button"
                              onClick={() => goToStep(1)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#d9ae57] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2]"
                            >
                              <Pencil size={11} aria-hidden="true" />
                              Edit
                            </button>
                          </div>
                          <div className="space-y-1.5 p-4 text-[13px] leading-5 text-[#4e333c]">
                            <p className="font-bold text-[#3d0a29]">{address.name}</p>
                            <p>{address.street}</p>
                            <p>
                              {address.city}, {address.state} {address.pinCode}
                            </p>
                            <p>{address.country}</p>
                            <div className="mt-2.5 space-y-0.5 border-t border-[#f0e0c4] pt-2.5 text-xs text-[#6f545c]">
                              <p><strong className="text-[#4a0b33]">Phone:</strong> {address.phone}</p>
                              <p><strong className="text-[#4a0b33]">Email:</strong> {address.email}</p>
                              <p>
                                <strong className="text-[#4a0b33]">Delivery:</strong>{" "}
                                {expressDeliverySelected ? "Express" : "Standard"} ({deliveryDateWindow})
                              </p>
                              {distanceKm !== null && (
                                <p><strong className="text-[#4a0b33]">Distance:</strong> ~{distanceKm.toFixed(1)} km</p>
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Totals Preview Card */}
                        <div className="overflow-hidden rounded-[16px] border border-[#dfc18f] bg-[#fffdf9]">
                          <div className="flex items-center justify-between border-b border-[#ebd7b4] bg-gradient-to-r from-[#fff8ec] to-[#f8ebd6] px-4 py-2.5">
                            <span className="flex items-center gap-2 font-serif text-[15px] font-bold text-[#4a0b33]">
                              <Tag size={15} className="text-[#c99021]" aria-hidden="true" />
                              Payment Summary
                            </span>
                            <button
                              type="button"
                              onClick={() => goToStep(2)}
                              className="inline-flex items-center gap-1 rounded-full border border-[#d9ae57] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2]"
                            >
                              <Pencil size={11} aria-hidden="true" />
                              Edit
                            </button>
                          </div>
                          <dl className="space-y-2 p-4 text-[13px]">
                            <div className="flex justify-between gap-2">
                              <dt className="text-[#6f545c]">Items Subtotal ({itemCount})</dt>
                              <dd className="font-semibold tabular-nums text-[#3d0a29]">{formatCurrency(subtotal)}</dd>
                            </div>
                            {activeCoupon && (
                              <div className="flex justify-between gap-2 text-emerald-700">
                                <dt>Coupon ({activeCoupon.code})</dt>
                                <dd className="font-bold tabular-nums">−{formatCurrency(discountAmount)}</dd>
                              </div>
                            )}
                            <div className="flex justify-between gap-2">
                              <dt className="text-[#6f545c]">
                                {!pricingSettings?.tax.enabled ? "GST (disabled)" : `GST (${taxRate}%)`}
                              </dt>
                              <dd className="font-semibold tabular-nums text-[#3d0a29]">{formatCurrency(taxAmount ?? 0)}</dd>
                            </div>
                            <div className="flex justify-between gap-2">
                              <dt className="text-[#6f545c]">Delivery Charges</dt>
                              <dd className="font-semibold tabular-nums text-[#3d0a29]">
                                {freeDelivery ? "Free" : formatCurrency(deliveryCharge ?? 0)}
                              </dd>
                            </div>
                            <div className="flex justify-between gap-2 border-t border-[#ebd7b4] pt-2.5 text-[15px]">
                              <dt className="font-extrabold text-[#4a0b33]">Total Payable</dt>
                              <dd className="font-extrabold tabular-nums text-[#5a0d3d]">{formatCurrency(orderTotal ?? 0)}</dd>
                            </div>
                          </dl>
                        </div>
                      </div>

                      {/* Ordered Items Preview Card */}
                      <div className="mt-4 overflow-hidden rounded-[16px] border border-[#dfc18f] bg-[#fffdf9]">
                        <div className="flex items-center justify-between border-b border-[#ebd7b4] bg-gradient-to-r from-[#fff8ec] to-[#f8ebd6] px-4 py-2.5">
                          <span className="flex items-center gap-2 font-serif text-[15px] font-bold text-[#4a0b33]">
                            <ShoppingBag size={15} className="text-[#c99021]" aria-hidden="true" />
                            Order Items ({itemCount})
                          </span>
                          <button
                            type="button"
                            onClick={() => goToStep(2)}
                            className="inline-flex items-center gap-1 rounded-full border border-[#d9ae57] bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2]"
                          >
                            <Pencil size={11} aria-hidden="true" />
                            Edit
                          </button>
                        </div>
                        <div className="divide-y divide-[#f0e0c4] px-4">
                          {checkoutItems.map((item) => {
                            const quantity = Number(item.quantity || 0);
                            const price = Number(item.offer_price ?? item.price ?? 0);
                            return (
                              <div key={item.id} className="flex items-center gap-3.5 py-3.5">
                                <img
                                  src={resolveBackendImageUrl(item.image)}
                                  alt={item.name || "Product"}
                                  className="h-16 w-14 shrink-0 rounded-[10px] border border-[#d9ae57] bg-[#fffaf3] object-cover object-top"
                                />
                                <div className="min-w-0 flex-1">
                                  <p className="truncate text-[13.5px] font-bold text-[#460830]">
                                    {item.name || "Fashion Hub style"}
                                  </p>
                                  <p className="mt-0.5 text-xs text-[#7c6166]">
                                    {[item.variant_color || item.colorName, item.variant_size || item.size].filter(Boolean).join(" · ")}
                                  </p>
                                  <p className="mt-0.5 text-xs font-medium tabular-nums text-[#6f545c]">
                                    Qty {quantity} × {formatCurrency(price)}
                                  </p>
                                </div>
                                <p className="shrink-0 text-[14.5px] font-extrabold tabular-nums text-[#5a0d3d]">
                                  {formatCurrency(price * quantity)}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {stepError && (
                        <p className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700" role="alert">
                          {stepError}
                        </p>
                      )}

                      {/* Footer Actions */}
                      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#ebd7b4] pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <button
                          type="button"
                          onClick={() => goToStep(2)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#6e164c] bg-[#fffdf9] px-6 text-sm font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2]"
                        >
                          <ChevronLeft size={16} strokeWidth={2.5} aria-hidden="true" />
                          <span>Back to Summary</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => goToStep(4)}
                          className="luxury-card-btn inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full border-[2px] border-[#e8c366] px-7 text-sm font-bold text-white shadow-[0_8px_20px_-6px_rgba(74,15,53,0.42)] transition hover:-translate-y-0.5 hover:brightness-105"
                        >
                          <span>Proceed to Payment</span>
                          <ChevronRight size={17} strokeWidth={2.5} aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  </>
                )}

                {/* STEP 4: PAYMENT PROCESS */}
                {currentStep === 4 && (
                  <>
                    <StepHeader
                      icon={CreditCard}
                      eyebrow="Step 4 of 4"
                      title="Payment Process"
                      subtitle="Choose your preferred payment method to complete the order."
                    />

                    <div className="p-5 sm:p-6">
                      {/* Compact Order Recap Strip */}
                      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#dfc18f] bg-gradient-to-r from-[#fffaf2] to-[#f8ebd6] px-4 py-3.5">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8a6d71]">
                            Delivering to
                          </p>
                          <p className="truncate text-sm font-bold text-[#4a0b33]">
                            {address.name} · {address.city}, {address.pinCode}
                          </p>
                          <p className="text-xs text-[#6f545c]">
                            {itemCount} {itemCount === 1 ? "item" : "items"} · {expressDeliverySelected ? "Express" : "Standard"} delivery
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8a6d71]">
                            Total Payable
                          </p>
                          <p className="text-[22px] font-extrabold leading-tight tabular-nums text-[#5a0d3d]">
                            {orderTotal == null ? "—" : formatCurrency(orderTotal)}
                          </p>
                        </div>
                      </div>

                      {/* Payment Options */}
                      <div className="grid gap-3.5 sm:grid-cols-2">
                        {[
                          {
                            value: "online",
                            title: "Online Payment",
                            description: "UPI, credit/debit cards & net banking via Razorpay",
                            badge: "Recommended",
                            Icon: CreditCard,
                          },
                          {
                            value: "cod",
                            title: "Cash on Delivery",
                            description: "Pay safely when your order arrives at your doorstep",
                            badge: null,
                            Icon: PackageCheck,
                          },
                        ].map((option) => {
                          const selected = paymentMethod === option.value;
                          const OptionIcon = option.Icon;
                          return (
                            <label
                              key={option.value}
                              className={`relative flex cursor-pointer items-start gap-3.5 rounded-[18px] border-[1.5px] p-4 transition-all ${
                                selected
                                  ? "border-[#6e164c] bg-gradient-to-br from-[#fffdf9] to-[#faeede] shadow-[0_8px_20px_-10px_rgba(74,15,53,0.28)] ring-2 ring-[#d9ae57]/45"
                                  : "border-[#dfc18f] bg-[#fffdf9] hover:border-[#c99635]"
                              }`}
                            >
                              <input
                                type="radio"
                                name="paymentMethod"
                                value={option.value}
                                checked={selected}
                                onChange={() => setPaymentMethod(option.value)}
                                className="mt-1 h-4 w-4 accent-[#6e164c]"
                              />
                              <span
                                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border ${
                                  selected
                                    ? "border-[#e8c366] bg-gradient-to-b from-[#72144e] to-[#460830] text-[#f7da8a]"
                                    : "border-[#e3c894] bg-[#fff5e0] text-[#6e164c]"
                                }`}
                              >
                                <OptionIcon size={18} aria-hidden="true" />
                              </span>
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-bold text-[#4a0b33]">{option.title}</span>
                                  {option.badge && (
                                    <span className="rounded-full border border-[#d9ae57] bg-[#fff3d2] px-2 py-0.5 text-[10px] font-bold text-[#5a0d3d]">
                                      {option.badge}
                                    </span>
                                  )}
                                </div>
                                <p className="mt-1 text-xs leading-5 text-[#6f545c]">{option.description}</p>
                              </div>
                            </label>
                          );
                        })}
                      </div>

                      {/* Trust badges */}
                      <div className="mt-5 grid gap-2.5 rounded-[14px] border border-[#ebd7b4] bg-[#fffaf2] p-3.5 text-xs text-[#6f545c] sm:grid-cols-3">
                        <span className="flex items-center gap-2 font-semibold text-[#4a0b33]">
                          <LockKeyhole size={14} className="shrink-0 text-[#c99021]" aria-hidden="true" />
                          SSL encrypted checkout
                        </span>
                        <span className="flex items-center gap-2 font-semibold text-[#4a0b33]">
                          <ShieldCheck size={14} className="shrink-0 text-[#c99021]" aria-hidden="true" />
                          {paymentMethod === "cod" ? "Pay at your doorstep" : "Verified by Razorpay"}
                        </span>
                        <span className="flex items-center gap-2 font-semibold text-[#4a0b33]">
                          <Truck size={14} className="shrink-0 text-[#c99021]" aria-hidden="true" />
                          Est. {deliveryDateWindow}
                        </span>
                      </div>

                      {checkoutError && (
                        <p className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700" role="alert">
                          {checkoutError}
                        </p>
                      )}

                      {missingStoreLocation && (
                        <p className="mt-3 text-center text-xs font-semibold text-red-700" role="status">
                          {MISSING_STORE_LOCATION_MESSAGE}
                        </p>
                      )}

                      {/* Footer Actions */}
                      <div className="mt-6 flex flex-col-reverse gap-3 border-t border-[#ebd7b4] pt-5 sm:flex-row sm:items-center sm:justify-between">
                        <button
                          type="button"
                          onClick={() => goToStep(3)}
                          disabled={placingOrder || razorpayModalOpen}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full border-[1.5px] border-[#6e164c] bg-[#fffdf9] px-6 text-sm font-bold text-[#5a0d3d] transition hover:bg-[#fdf1e2] disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <ChevronLeft size={16} strokeWidth={2.5} aria-hidden="true" />
                          <span>Back to Preview</span>
                        </button>

                        <button
                          type="button"
                          onClick={handlePlaceOrder}
                          disabled={
                            placingOrder
                            || razorpayModalOpen
                            || paymentResolutionRequired
                            || loadingCart
                            || pricingSettingsLoading
                            || !pricingSettings
                            || deliveryCharge == null
                            || outsideDeliveryRange
                            || missingStoreLocation
                            || cartQuantityExceedsStock
                          }
                          className="luxury-card-btn inline-flex min-h-[48px] items-center justify-center gap-2.5 rounded-full border-[2px] border-[#e8c366] px-8 text-[14.5px] font-bold text-white shadow-[0_10px_24px_-6px_rgba(74,15,53,0.48)] transition hover:-translate-y-0.5 hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:translate-y-0"
                        >
                          <LockKeyhole size={16} aria-hidden="true" />
                          {placingOrder
                            ? pendingPayment ? "Verifying payment..." : "Processing order..."
                            : paymentResolutionRequired
                              ? "Contact shop about payment"
                              : pendingPayment
                                ? "Retry payment confirmation"
                                : paymentMethod === "cod"
                                  ? "Place cash-on-delivery order"
                                  : `Pay ${orderTotal != null ? formatCurrency(orderTotal) : ""} with Razorpay`}
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </section>

              {/* Right Sticky Quick Totals Sidebar */}
              <aside className="overflow-hidden rounded-[22px] border-[2px] border-[#d9ae57] bg-gradient-to-b from-[#fffdf9] via-[#fff9f0] to-[#f8ebd9] shadow-[0_16px_38px_-14px_rgba(74,15,53,0.18)] lg:sticky lg:top-28">
                <div className="flex items-center justify-between border-b-[2px] border-[#d9ae57] bg-gradient-to-r from-[#46062e] via-[#6e144c] to-[#4b0832] px-5 py-3.5 text-white">
                  <h2 className="font-serif text-[18px] font-bold text-[#fffaf2]">Order Totals</h2>
                  <span className="rounded-full border border-[#f3d17a]/70 bg-[#fffaf0]/12 px-2.5 py-0.5 text-[11px] font-bold text-[#f7da8a]">
                    {itemCount} {itemCount === 1 ? "item" : "items"}
                  </span>
                </div>

                <div className="p-4 sm:p-5">
                  {/* Compact thumbnail strip */}
                  <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {checkoutItems.slice(0, 5).map((item) => (
                      <img
                        key={item.id}
                        src={resolveBackendImageUrl(item.image)}
                        alt={item.name || "Product"}
                        className="h-14 w-12 shrink-0 rounded-[10px] border border-[#d9ae57] bg-[#fffaf3] object-cover object-top"
                      />
                    ))}
                    {checkoutItems.length > 5 && (
                      <span className="flex h-14 w-12 shrink-0 items-center justify-center rounded-[10px] border border-[#d9ae57] bg-[#fff3d8] text-xs font-bold text-[#5a0d3d]">
                        +{checkoutItems.length - 5}
                      </span>
                    )}
                  </div>

                  <dl className="space-y-2.5 text-[13.5px]">
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#6f545c]">Subtotal</dt>
                      <dd className="font-semibold tabular-nums text-[#3d0a29]">{formatCurrency(subtotal)}</dd>
                    </div>
                    {activeCoupon && (
                      <div className="flex justify-between gap-3 text-emerald-700">
                        <dt>Coupon ({activeCoupon.code})</dt>
                        <dd className="font-bold tabular-nums">−{formatCurrency(discountAmount)}</dd>
                      </div>
                    )}
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#6f545c]">
                        {!pricingSettings
                          ? "GST"
                          : !pricingSettings.tax.enabled
                            ? "GST (disabled)"
                            : `GST (${taxRate}%)`}
                      </dt>
                      <dd className="font-semibold tabular-nums text-[#3d0a29]">
                        {taxAmount == null
                          ? (pricingSettingsLoading ? <SkeletonBlock className="h-4 w-14" /> : "—")
                          : formatCurrency(taxAmount)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-3">
                      <dt className="text-[#6f545c]">Delivery</dt>
                      <dd className="font-semibold tabular-nums text-[#3d0a29]">
                        {pricingSettingsLoading ? (
                          <SkeletonBlock className="h-4 w-14" />
                        ) : deliveryCharge == null ? (
                          <span className="text-xs font-medium text-[#8a6d71]">Calculate in Step 1</span>
                        ) : freeDelivery ? (
                          <span className="text-emerald-700">Free</span>
                        ) : (
                          formatCurrency(deliveryCharge)
                        )}
                      </dd>
                    </div>

                    <div className="flex items-baseline justify-between gap-3 border-t border-[#ebd7b4] pt-3">
                      <dt className="font-serif text-[16px] font-bold text-[#4a0b33]">Total Amount</dt>
                      <dd className="text-[19px] font-extrabold tabular-nums text-[#5a0d3d]">
                        {orderTotal == null
                          ? (pricingSettingsLoading ? <SkeletonBlock className="h-5 w-20" /> : formatCurrency(0))
                          : formatCurrency(orderTotal)}
                      </dd>
                    </div>
                  </dl>

                  {pricingSettingsError ? (
                    <div className="mt-4 flex items-start justify-between gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                      <p role="alert">Could not load pricing settings: {pricingSettingsError}</p>
                      <button
                        type="button"
                        onClick={() => {
                          setPricingSettingsLoading(true);
                          setPricingSettingsRetryKey((current) => current + 1);
                        }}
                        className="shrink-0 font-bold underline"
                      >
                        Retry
                      </button>
                    </div>
                  ) : pricingSettings ? (
                    <div className="mt-4 space-y-1.5 rounded-xl border border-[#ebd7b4] bg-[#fffaf2] p-3 text-[11px] leading-4 text-[#7c6166]">
                      <p className="flex items-center gap-1.5 font-bold text-[#4a0b33]">
                        <Truck size={13} className="shrink-0 text-[#c99021]" aria-hidden="true" />
                        Est. delivery: 3–5 working days
                      </p>
                      <p>{deliveryDateWindow}</p>
                      <p>Orders meeting the free-delivery minimum pay no delivery fees; distance limits still apply.</p>
                    </div>
                  ) : null}

                  {/* Step status badge */}
                  <div className="mt-4 flex items-center justify-between border-t border-[#ebd7b4] pt-3 text-[11.5px] font-semibold text-[#6e164c]">
                    <span>Step {currentStep} of {CHECKOUT_STEPS.length}</span>
                    <span>{CHECKOUT_STEPS[currentStep - 1].title}</span>
                  </div>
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
