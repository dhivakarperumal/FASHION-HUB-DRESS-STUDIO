import CustomSelect from "../../Components/CustomSelect.jsx";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, CreditCard, Eye, EyeOff, FileText, LoaderCircle, MapPin, Store, UploadCloud, UserRound, X } from "lucide-react";
import { toast } from "react-hot-toast";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";

const today = () => {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
};

const INDIAN_STATES_AND_UTS = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa",
  "Gujarat", "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala",
  "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland",
  "Odisha", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura",
  "Uttar Pradesh", "Uttarakhand", "West Bengal", "Andaman and Nicobar Islands",
  "Chandigarh", "Dadra and Nagar Haveli and Daman and Diu", "Delhi",
  "Jammu and Kashmir", "Ladakh", "Lakshadweep", "Puducherry"
];

function matchIndianState(value) {
  const normalizedValue = String(value || "").toLowerCase().replace(/[^a-z]/g, "");
  if (!normalizedValue) return "";
  return INDIAN_STATES_AND_UTS.find((state) => {
    const normalizedState = state.toLowerCase().replace(/[^a-z]/g, "");
    return normalizedValue === normalizedState
      || normalizedValue.includes(normalizedState)
      || normalizedState.includes(normalizedValue);
  }) || "";
}

function formatDate(value) {
  const [year, month, day] = value.split("-");
  const monthName = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][Number(month) - 1];
  return `${day} ${monthName} ${year}`;
}

function formatStoredDate(value) {
  const date = value instanceof Date ? value.toISOString().slice(0, 10) : String(value || "").slice(0, 10);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) ? formatDate(date) : "—";
}

function isValidIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function mobileLoginPassword(value) {
  return String(value || "").replace(/[\s()-]/g, "").trim();
}

function usernameFromOwnerName(value) {
  return String(value || "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^A-Za-z0-9._@+-]/g, "")
    .slice(0, 150);
}

function validateField(name, value, { required = false, otherValue = "" } = {}) {
  const trimmed = String(value || "").trim();
  if (name === "ownerName" || name === "shopName") {
    if (!trimmed) return `${name === "ownerName" ? "Name" : "Shop name"} is required.`;
    return trimmed.length <= 150 ? "" : `${name === "ownerName" ? "Name" : "Shop name"} must be 150 characters or fewer.`;
  }
  const requiredLabels = { address: "Shop address", city: "City", state: "State", district: "District" };
  if (name in requiredLabels && required && !trimmed) return `${requiredLabels[name]} is required.`;
  if (name === "state" && trimmed
    && !INDIAN_STATES_AND_UTS.some((state) => state.toLowerCase() === trimmed.toLowerCase())) {
    return "Select a state from the suggestions.";
  }
  if (name === "mobile") {
    if (!trimmed) return "Mobile number is required.";
    return /^[6-9]\d{9}$/.test(trimmed) ? "" : "Enter a 10-digit mobile number starting with 6, 7, 8, or 9.";
  }
  if (name === "aadhaarNumber") {
    if (!trimmed && required) return "Aadhaar number is required.";
    if (trimmed && !/^\d{12}$/.test(trimmed)) {
      return "Aadhaar number must contain exactly 12 digits.";
    }
  }
  if (name === "gstNumber" && trimmed
    && !/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/i.test(trimmed)) {
    return "Enter a valid 15-character GSTIN.";
  }
  if (name === "pincode") {
    if (!trimmed && required) return "Pincode is required.";
    if (trimmed && !/^[1-9]\d{5}$/.test(trimmed)) {
      return "Pincode must be a valid 6-digit Indian postal code.";
    }
  }
  if (name === "email") {
    if (!trimmed && required) return "Email ID is required for shop login.";
    if (trimmed && (trimmed.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed))) {
      return "Enter a valid email address.";
    }
  }
  if (name === "startDate" && required) {
    if (!isValidIsoDate(trimmed)) {
      return "Enter a valid subscription start date.";
    }
  }
  if (name === "endDate" && required) {
    if (!isValidIsoDate(trimmed)) {
      return "Enter a valid subscription end date.";
    }
    if (otherValue && trimmed <= otherValue) {
      return "End date must be after the subscription start date.";
    }
  }
  if (name === "loginUsername" && required) {
    if (!trimmed) return "Username is required.";
    return /^[A-Za-z0-9._@+-]{3,150}$/.test(trimmed)
      ? ""
      : "Username must be 3 to 150 letters, numbers, or . _ @ + - characters.";
  }
  if (name === "loginPassword" && required) {
    if (value.length < 8 || new TextEncoder().encode(value).length > 72) {
      return "Password must be at least 8 characters and no more than 72 bytes.";
    }
  }
  if (name === "confirmPassword" && required && value !== otherValue) {
    return "Password and confirm password do not match.";
  }
  return "";
}

function addDays(dateValue, days) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue) || !Number.isSafeInteger(days) || days < 0) return "";
  const [year, month, day] = dateValue.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== dateValue) return "";
  date.setUTCDate(date.getUTCDate() + days);
  if (!Number.isFinite(date.getTime()) || date.getUTCFullYear() > 9999) return "";
  return date.toISOString().slice(0, 10);
}

function estimatedEndDate(startDate, duration, trialDays = 0, durationDays = 0) {
  const subscriptionStartDate = addDays(startDate, trialDays);
  if (!subscriptionStartDate) return "";
  if (duration === "lifetime") return "";
  if (duration === "days") return addDays(subscriptionStartDate, durationDays);
  const months = { monthly: 1, quarterly: 3, half_yearly: 6, yearly: 12 }[duration];
  if (!months) return "";
  const [year, month, day] = subscriptionStartDate.split("-").map(Number);
  const start = new Date(Date.UTC(year, month - 1, day));
  if (start.toISOString().slice(0, 10) !== subscriptionStartDate) return "";
  const end = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth() + 1, 0)).getUTCDate();
  end.setUTCDate(Math.min(day, lastDay));
  return end.toISOString().slice(0, 10);
}

function getPlanType(plan) {
  const planType = String(plan?.plan_type || "").trim().toLowerCase();
  if (planType === "lifetime") return "lifetime";
  return planType === "trial" || Number(plan?.trial_days) > 0 ? "trial" : "live";
}

function createInitialForm(shop) {
  return {
    shopName: shop?.shop_name || "",
    ownerName: shop?.owner_name || "",
    mobile: String(shop?.mobile || "").replace(/\D/g, "").slice(-10),
    email: shop?.email || "",
    loginUsername: shop?.owner_username || "",
    loginPassword: mobileLoginPassword(shop?.mobile),
    confirmPassword: mobileLoginPassword(shop?.mobile),
    aadhaarNumber: shop?.aadhaar_number || "",
    gstNumber: shop?.gst_number || "",
    address: shop?.address || "",
    city: shop?.city || "",
    district: shop?.district || "",
    state: shop?.state || "Tamil Nadu",
    pincode: shop?.pincode || "",
    maxBranches: shop?.max_branches || 1,
    maxStaff: shop?.max_staff || 1,
    notes: shop?.notes || "",
    status: shop?.status || "pending",
    planId: "",
    duration: "monthly",
    startDate: today(),
    endDate: ""
  };
}

const inputClass = "mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm text-[var(--brand-text)] outline-none transition placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]";
const labelClass = "text-xs font-semibold uppercase tracking-wide text-[var(--brand-text)]";

function Field({
  label, name, value, onChange, onBlur, error, required, type = "text", placeholder,
  min, max, maxLength, inputMode, autoCapitalize, list
}) {
  return (
    <label className={labelClass}>
      {label}{required && <span className="ml-1 text-[var(--brand-danger)]">*</span>}
      <input
        className={`${inputClass} ${error ? "border-[var(--brand-danger)] focus:border-[var(--brand-danger)] focus:ring-[var(--brand-danger)]" : ""}`}
        type={type}
        name={name}
        value={value}
        onChange={onChange}
        onBlur={onBlur}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${name}-error` : undefined}
        required={required}
        placeholder={placeholder}
        min={min}
        max={max}
        maxLength={maxLength}
        inputMode={inputMode}
        autoCapitalize={autoCapitalize}
        list={list}
      />
      <span id={`${name}-error`} aria-live="polite" className={`mt-0.5 block h-6 overflow-hidden text-[11px] leading-3 font-medium normal-case tracking-normal ${error ? "text-[var(--brand-danger)]" : "invisible"}`}>{error || " "}</span>
    </label>
  );
}

function FileField({ label, name, accept, multiple = false, files, onChange, hint, registrationMode = false, className = "" }) {
  const selectedFiles = Array.isArray(files) ? files : files ? [files] : [];
  return (
    <label className={`block text-xs font-semibold text-[var(--brand-text)] ${className}`}>
      {label}
      {registrationMode ? (
        <span className="relative mt-1.5 flex min-h-[76px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[var(--brand-primary)] bg-[var(--brand-primary)]/40 px-3 py-2 text-center text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)]">
          <input className="absolute inset-0 h-full w-full cursor-pointer opacity-0" type="file" name={name} accept={accept} multiple={multiple} onChange={onChange} />
          <UploadCloud size={23} aria-hidden="true" />
          <span className="mt-0.5 text-sm font-semibold">Choose File</span>
          <span className="text-[11px] font-normal text-[var(--brand-muted)]">{selectedFiles.length ? selectedFiles.map((file) => file.name).join(", ") : "No file chosen"}</span>
        </span>
      ) : (
        <input
          className="mt-1.5 block w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2.5 text-sm text-[var(--brand-text)] file:mr-3 file:rounded-lg file:border-0 file:bg-[var(--brand-gold)] file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-[var(--brand-gold)]"
          type="file"
          name={name}
          accept={accept}
          multiple={multiple}
          onChange={onChange}
        />
      )}
      {!registrationMode && <span className="mt-1 block text-[11px] font-normal text-[var(--brand-muted)]">{hint}</span>}
      {!registrationMode && selectedFiles.length > 0 && (
        <span className="mt-1 block truncate text-[11px] font-medium text-[var(--brand-primary)]">
          {selectedFiles.map((file) => file.name).join(", ")}
        </span>
      )}
    </label>
  );
}

function PasswordField({ label, name, value, onChange, onBlur, error, visible, onToggle, placeholder }) {
  return (
    <label className={`block ${labelClass}`}>
      {label}<span className="ml-1 text-[var(--brand-danger)]">*</span>
      <span className="relative block">
        <input
          className={`${inputClass} pr-11 ${error ? "border-[var(--brand-danger)] focus:border-[var(--brand-danger)] focus:ring-[var(--brand-danger)]" : ""}`}
          type={visible ? "text" : "password"}
          name={name}
          value={value}
          onChange={onChange}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${name}-error` : undefined}
          required
          placeholder={placeholder}
          autoComplete="new-password"
        />
        <button
          type="button"
          onClick={onToggle}
          aria-label={`${visible ? "Hide" : "Show"} ${label.toLowerCase()}`}
          aria-pressed={visible}
          className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] hover:text-[var(--brand-text)] focus:outline-none focus:ring-2 focus:ring-[var(--brand-primary)]"
        >
          {visible ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </span>
      <span id={`${name}-error`} aria-live="polite" className={`mt-0.5 block h-6 overflow-hidden text-[11px] leading-3 font-medium normal-case tracking-normal ${error ? "text-[var(--brand-danger)]" : "invisible"}`}>{error || " "}</span>
    </label>
  );
}

const TABS = [
  { id: "personal", label: "Personal Details", icon: UserRound },
  { id: "shop", label: "Shop Details", icon: Store },
  { id: "subscription", label: "Subscription", icon: CreditCard },
  { id: "login", label: "Review & Submit", icon: CheckCircle2 }
];

export default function AddGoldShop({
  mode = "create",
  initialShop = null,
  plans = [],
  submitting = false,
  registrationMode = false,
  onCancel,
  onSubmit
}) {
  const [form, setForm] = useState(() => {
    const initialForm = createInitialForm(initialShop);
    return registrationMode
      ? { ...initialForm, loginPassword: "", confirmPassword: "" }
      : initialForm;
  });
  const [files, setFiles] = useState({ profilePhoto: null });
  const [existingDocuments, setExistingDocuments] = useState([]);
  const [shopDetails, setShopDetails] = useState(initialShop);
  const [shopDetailsLoading, setShopDetailsLoading] = useState(mode === "edit" && Boolean(initialShop?.id));
  const [shopDetailsError, setShopDetailsError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [currentLocation, setCurrentLocation] = useState("");
  const [fetchingLocation, setFetchingLocation] = useState(false);
  const [activeTab, setActiveTab] = useState("personal");
  const [formError, setFormError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const isEditing = mode === "edit";

  useEffect(() => {
    if (!isEditing || !initialShop?.id) return undefined;
    let active = true;
    api.get(`/super-admin/gold-shops/${initialShop.id}`)
      .then(({ data }) => {
        if (active) {
          setShopDetails(data.shop);
          setForm(createInitialForm(data.shop));
          setExistingDocuments(data.shop?.documents || []);
        }
      })
      .catch((error) => {
        if (active) {
          const message = error.response?.data?.message || "Could not load full shop details.";
          setShopDetailsError(message);
          toast.error(message);
        }
      })
      .finally(() => {
        if (active) setShopDetailsLoading(false);
      });
    return () => { active = false; };
  }, [initialShop?.id, isEditing]);

  const selectedPlanId = form.planId || (plans.length ? String(plans[0].id) : "");

  const selectedPlan = useMemo(
    () => plans.find((plan) => String(plan.id) === selectedPlanId),
    [selectedPlanId, plans]
  );
  const selectedPlanType = selectedPlan ? getPlanType(selectedPlan) : "live";
  const plansForSelectedType = plans.filter((plan) =>
    getPlanType(plan) === selectedPlanType
  );
  const isTrialPlan = selectedPlanType === "trial";
  const isLifetimePlan = selectedPlanType === "lifetime";
  const duration = isTrialPlan ? "days" : isLifetimePlan ? "lifetime" : form.duration;
  const durationDays = Number(isTrialPlan ? selectedPlan?.trial_days : selectedPlan?.duration_days || 0);
  const price = selectedPlan
    ? Number(isTrialPlan ? selectedPlan.trial_amount : selectedPlan[duration === "days" ? "days_price" : `${duration}_price`])
    : 0;
  const hasDayDuration = isTrialPlan
    ? durationDays > 0
    : durationDays > 0 && Number(selectedPlan?.days_price) > 0;
  const trialDays = isTrialPlan ? 0 : Number(selectedPlan?.free_trial_days || 0);
  const paidStartDate = addDays(form.startDate, trialDays);
  const suggestedEndDate = estimatedEndDate(
    form.startDate,
    duration,
    trialDays,
    durationDays
  );
  const endDate = isLifetimePlan ? "" : form.endDate || suggestedEndDate;
  const minimumEndDate = addDays(paidStartDate, 1);

  const handleChange = (event) => {
    const { name } = event.target;
    const value = name === "mobile"
      ? event.target.value.replace(/\D/g, "").slice(0, 10)
      : event.target.value;
    setForm((current) => {
      if (name === "ownerName") {
        const autoUsername = usernameFromOwnerName(current.ownerName);
        const shouldUpdateUsername = !current.loginUsername || current.loginUsername === autoUsername;
        return {
          ...current,
          ownerName: value,
          loginUsername: shouldUpdateUsername ? usernameFromOwnerName(value) : current.loginUsername
        };
      }
      if (["startDate", "duration", "planId"].includes(name)) {
        const selectedPlan = name === "planId"
          ? plans.find((plan) => String(plan.id) === value)
          : null;
        const currentPlan = plans.find((plan) => String(plan.id) === (current.planId || selectedPlanId));
        const hasCustomDayDuration = Number(selectedPlan?.duration_days) > 0
          && Number(selectedPlan?.days_price) > 0;
        const duration = name === "duration"
          ? value
          : name === "planId" && getPlanType(selectedPlan) === "trial"
            ? "days"
            : name === "planId" && getPlanType(selectedPlan) === "lifetime"
              ? "lifetime"
            : name === "planId" && getPlanType(currentPlan) === "trial"
              ? "monthly"
              : name === "planId" && getPlanType(currentPlan) === "lifetime"
                ? "monthly"
              : name === "planId" && current.duration === "days" && !hasCustomDayDuration
                ? "monthly"
                : current.duration;
        return { ...current, [name]: value, duration, endDate: "" };
      }
      if (name !== "mobile") return { ...current, [name]: value };

      const currentMobilePassword = mobileLoginPassword(current.mobile);
      return {
        ...current,
        mobile: value,
        loginPassword: !current.loginPassword || current.loginPassword === currentMobilePassword
          ? mobileLoginPassword(value)
          : current.loginPassword,
        confirmPassword: !current.confirmPassword || current.confirmPassword === currentMobilePassword
          ? mobileLoginPassword(value)
          : current.confirmPassword
      };
    });
    setFieldErrors((current) => {
      const fieldsToClear = ["startDate", "duration", "planId"].includes(name)
        ? [name, "endDate"]
        : [name];
      if (!fieldsToClear.some((field) => current[field])) return current;
      const next = { ...current };
      fieldsToClear.forEach((field) => delete next[field]);
      return next;
    });
    setFormError("");
  };

  const handlePlanTypeChange = (planType) => {
    const plan = plans.find((candidate) =>
      getPlanType(candidate) === planType
    );
    if (plan) {
      handleChange({ target: { name: "planId", value: String(plan.id) } });
    }
  };

  const handleFieldBlur = (event) => {
    const { name, value } = event.target;
    const required = ["aadhaarNumber", "address", "city", "state", "district"].includes(name)
      || (!isEditing && ["email", "loginUsername", "loginPassword", "confirmPassword", "startDate", "endDate"].includes(name));
    const error = validateField(name, value, {
      required,
      otherValue: name === "confirmPassword"
        ? form.loginPassword
        : name === "endDate"
          ? paidStartDate
          : form.confirmPassword
    });
    setFieldErrors((current) => ({ ...current, [name]: error }));
  };

  const handleFileChange = (name, event) => {
    const selected = Array.from(event.target.files || []);
    if (selected.some((file) => file.size > 5 * 1024 * 1024)) {
      setFormError("Profile photos must be 5 MB or smaller.");
      event.target.value = "";
      return;
    }
    if (selected.some((file) => !["image/jpeg", "image/png"].includes(file.type))) {
      setFormError("Profile photos must be JPG or PNG images.");
      event.target.value = "";
      return;
    }
    setFiles((current) => ({
      ...current,
      [name]: selected[0] || null
    }));
    setFormError("");
    event.target.value = "";
  };

  const fetchCurrentLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Location is not supported by this browser.");
      return;
    }
    setFetchingLocation(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        const lookupLocation = async () => {
          const controller = new AbortController();
          const timeout = window.setTimeout(() => controller.abort(), 10000);
          try {
            const params = new URLSearchParams({
              format: "jsonv2",
              addressdetails: "1",
              lat: String(coords.latitude),
              lon: String(coords.longitude)
            });
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?${params}`, {
              headers: { "Accept-Language": "en" },
              signal: controller.signal
            });
            if (!response.ok) throw new Error("OpenStreetMap could not look up this location. Please try again.");

            const result = await response.json();
            if (!result || typeof result !== "object" || !result.address) {
              throw new Error("No address details were found for this location.");
            }

            const address = result.address;
            const street = [address.house_number, address.road || address.pedestrian || address.residential]
              .filter(Boolean)
              .join(" ");
            const locality = address.neighbourhood || address.suburb || address.quarter;
            const shopAddress = [street, locality].filter(Boolean).join(", ") || result.display_name || "";
            const city = address.city || address.town || address.village || address.municipality
              || address.city_district || address.county || "";
            const district = address.state_district || address.district || address.county || address.city_district || "";
            const state = matchIndianState(address.state);
            const postalCode = String(address.postcode || "").replace(/\D/g, "");
            const pincode = /^[1-9]\d{5}$/.test(postalCode) ? postalCode : "";

            setForm((current) => ({
              ...current,
              address: shopAddress,
              city,
              district,
              state,
              pincode
            }));
            setCurrentLocation("Location fields filled where available. Please verify them before saving.");
            setFormError("");
            toast.success("Current location added. Please verify the address details.");
          } catch (error) {
            const message = error && error.name === "AbortError"
              ? "Location lookup timed out. Please try again."
              : error instanceof TypeError
                ? "Could not connect to OpenStreetMap. Please try again."
                : error instanceof Error
                  ? error.message
                  : "Could not look up this location.";
            toast.error(message);
          } finally {
            window.clearTimeout(timeout);
            setFetchingLocation(false);
          }
        };
        lookupLocation();
      },
      (error) => {
        const message = error.code === error.PERMISSION_DENIED
          ? "Location permission was denied. Allow location access in your browser and try again."
          : error.code === error.POSITION_UNAVAILABLE
            ? "Your current location is unavailable."
            : "Location request timed out. Please try again.";
        toast.error(message);
        setFetchingLocation(false);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const downloadDocument = async (document) => {
    try {
      const { data } = await api.get(
        `/super-admin/gold-shops/${initialShop.id}/documents/${document.id}`,
        { responseType: "blob" }
      );
      const url = window.URL.createObjectURL(data);
      const link = window.document.createElement("a");
      link.href = url;
      link.download = document.original_name;
      link.click();
      window.setTimeout(() => window.URL.revokeObjectURL(url), 1000);
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not download this document.");
    }
  };

  const validateTabs = (tabs) => {
    const fieldsByTab = {
      personal: [["ownerName", true], ["mobile", true], ["email", !isEditing], ["aadhaarNumber", true]],
      shop: [["shopName", true], ["address", true], ["city", true], ["district", true], ["state", true], ["gstNumber", false], ["pincode", !isEditing]],
      login: [
        ["loginUsername", !isEditing],
        ["loginPassword", !isEditing],
        ["confirmPassword", !isEditing]
      ]
    };
    const errors = {};
    let firstInvalidTab = "";

    for (const tab of tabs) {
      for (const [name, required] of fieldsByTab[tab] || []) {
        const error = validateField(name, form[name], {
          required,
          otherValue: name === "confirmPassword" ? form.loginPassword : form.confirmPassword
        });
        if (error) {
          errors[name] = error;
          if (!firstInvalidTab) firstInvalidTab = tab;
        }
      }
      if (tab === "subscription" && !isEditing) {
        const planError = !selectedPlanId ? "Select a subscription plan." : "";
        const dateError = validateField("startDate", form.startDate, { required: true });
        const endDateError = isLifetimePlan ? "" : validateField("endDate", endDate, {
          required: true,
          otherValue: paidStartDate
        });
        if (planError || dateError || endDateError) {
          if (!firstInvalidTab) firstInvalidTab = tab;
          errors.planId = planError;
          errors.startDate = dateError;
          errors.endDate = endDateError;
        }
      }
    }

    setFieldErrors(errors);
    if (firstInvalidTab) {
      setActiveTab(firstInvalidTab);
      setFormError(errors.planId || errors.startDate || errors.endDate
        ? "Select a subscription plan and valid subscription dates before continuing."
        : "Please correct the highlighted fields before continuing.");
      return false;
    }
    return true;
  };

  const submit = (event) => {
    event.preventDefault();
    if (shopDetailsLoading || shopDetailsError) return;
    if (activeTabIndex !== TABS.length - 1) {
      if (!validateTabs([activeTab])) return;
      setActiveTab(TABS[activeTabIndex + 1].id);
      setFormError("");
      return;
    }
    if (!validateTabs(["personal", "shop", "subscription", "login"])) return;
    const requiredFields = [
      ["ownerName", "personal", "Owner name is required."],
      ["shopName", "shop", "Shop name is required."]
    ];
    const missingField = requiredFields.find(([name]) => !String(form[name] || "").trim());
    if (missingField) {
      setActiveTab(missingField[1]);
      setFormError(missingField[2]);
      return;
    }
    const shop = {
      shopName: form.shopName.trim(),
      ownerName: form.ownerName.trim(),
      mobile: form.mobile.trim(),
      email: form.email.trim(),
      aadhaarNumber: form.aadhaarNumber.trim(),
      ...(isEditing ? {} : {
        credentials: {
          username: form.loginUsername.trim(),
          password: form.loginPassword
        }
      }),
      gstNumber: form.gstNumber.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      district: form.district.trim(),
      state: INDIAN_STATES_AND_UTS.find((state) => state.toLowerCase() === form.state.trim().toLowerCase()) || form.state.trim(),
      pincode: form.pincode.trim(),
      maxBranches: isEditing ? (initialShop?.max_branches || 1) : 1,
      maxStaff: isEditing ? (initialShop?.max_staff || 1) : 1,
      notes: form.notes.trim(),
      documents: files
    };
    if (!isEditing) {
      shop.subscription = {
        planId: Number(selectedPlanId),
        duration,
        startDate: form.startDate,
        endDate
      };
    }
    onSubmit(shop);
  };

  const sectionClass = registrationMode
    ? "min-h-0 flex-1 rounded-2xl border-0 bg-transparent overflow-y-auto p-4 sm:p-6"
    : "rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 sm:p-5";
  const activeTabIndex = TABS.findIndex((tab) => tab.id === activeTab);
  const tabNavigation = (
    <div className={registrationMode ? "grid grid-cols-4 gap-1 rounded-xl bg-[var(--brand-primary)] p-1" : "grid grid-cols-4 gap-1 rounded-2xl bg-[var(--brand-surface)] p-1"} role="tablist" aria-label="Gold shop form sections">
      {TABS.map(({ id, label, icon: Icon }) => {
        const isActive = activeTab === id;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            id={`gold-shop-tab-${id}`}
            aria-selected={isActive}
            aria-controls={`gold-shop-panel-${id}`}
            disabled={shopDetailsLoading || Boolean(shopDetailsError)}
            onClick={() => { setActiveTab(id); setFormError(""); }}
            className={registrationMode
              ? `inline-flex min-w-0 items-center justify-center gap-0.5 whitespace-nowrap rounded-lg px-0.5 py-2 text-center text-[8px] font-semibold transition sm:gap-2 sm:px-2 sm:py-3 sm:text-xs ${isActive ? "bg-[var(--brand-surface)] text-[var(--brand-primary)] shadow-sm" : "text-[var(--brand-surface)]/90 hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]"}`
              : `inline-flex min-h-9 whitespace-normal items-center justify-center gap-0 rounded-xl px-0 py-1 text-[8px] font-bold transition sm:whitespace-nowrap sm:gap-1 sm:px-1 sm:text-[10px] lg:text-xs ${isActive ? "bg-[var(--brand-surface)] text-[var(--brand-gold)] shadow-sm" : "text-[var(--brand-text)] hover:bg-[var(--brand-surface)]/70"}`}
          >
            {registrationMode ? (
              <><Icon size={15} className="hidden shrink-0 sm:block" /><span>{label}</span></>
            ) : (
              <><Icon size={15} />{label}</>
            )}
          </button>
        );
      })}
    </div>
  );

  return (
    <div className={registrationMode ? "w-full lg:h-full lg:min-h-0" : "fixed inset-0 z-[120] flex h-screen items-center justify-center overflow-hidden bg-[var(--brand-text)]/60 backdrop-blur-sm [height:100dvh]"}>
      <section
        role={registrationMode ? "region" : "dialog"}
        aria-modal={registrationMode ? undefined : "true"}
        aria-label={registrationMode ? "Gold shop registration form" : undefined}
        aria-labelledby={registrationMode ? undefined : "gold-shop-form-title"}
        className={registrationMode
          ? "mx-auto flex w-full flex-col lg:h-full lg:min-h-0 lg:overflow-hidden"
          : "flex h-[90vh] min-h-0 w-full max-w-4xl flex-col overflow-hidden rounded-none bg-[var(--brand-surface)] shadow-2xl sm:rounded-3xl [height:90dvh]"}
      >
        {!registrationMode && (
          <header className="flex shrink-0 items-start justify-between gap-4 border-b border-[var(--brand-gold)] bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary-dark)] px-5 py-5 text-[var(--brand-surface)] sm:px-7">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--brand-gold)]">Gold Shops Management</p>
              <h2 id="gold-shop-form-title" className="mt-1 text-xl font-bold sm:text-2xl">
                {isEditing ? "Edit Gold Shop" : "Add New Gold Shop"}
              </h2>
              <p className="mt-1 text-sm text-[var(--brand-surface)]/65">
                {isEditing ? "Update owner, address, shop, and document information." : "Register a shop, login, and first subscription."}
              </p>
            </div>
            <button type="button" onClick={onCancel} aria-label="Close form" className="rounded-full p-2 text-[var(--brand-surface)]/70 transition hover:bg-[var(--brand-surface)]/10 hover:text-[var(--brand-surface)]">
              <X size={20} />
            </button>
          </header>
        )}

        <form noValidate onSubmit={(event) => submit(event)} className={`flex flex-1 flex-col ${registrationMode ? "lg:min-h-0 lg:overflow-hidden" : "min-h-0 overflow-hidden"}`}>
          {registrationMode && <div className="shrink-0 px-1 pb-2 pt-2 sm:px-2">{tabNavigation}</div>}
          {!registrationMode && <div className="shrink-0 border-b border-[var(--brand-border)] px-4 py-3 sm:px-6">{tabNavigation}</div>}
          <div className={`min-h-0 ${registrationMode ? "space-y-3 px-1 pt-1 sm:px-2 lg:flex lg:flex-1 lg:flex-col lg:overflow-y-auto" : "flex flex-1 flex-col overflow-y-auto p-4 sm:p-6"}`}>
          <div className={registrationMode ? "space-y-3" : "w-full space-y-3"}>
          {shopDetailsLoading && <p role="status" className="rounded-xl bg-[var(--brand-surface)] px-4 py-3 text-sm text-[var(--brand-text)]">Loading full shop details…</p>}
          {shopDetailsError && <p role="alert" className="rounded-xl border border-[var(--brand-danger)] bg-[var(--brand-danger)] px-4 py-3 text-sm text-[var(--brand-danger)]">Could not load full shop details. Close the form and try again.</p>}
          <fieldset disabled={shopDetailsLoading || Boolean(shopDetailsError)} className="contents">
          {(!registrationMode || formError) && (
            <p role="alert" aria-live="polite" className={`flex h-9 items-center overflow-hidden rounded-xl border px-3 text-xs ${formError ? "border-[var(--brand-danger)] bg-[var(--brand-danger)] text-[var(--brand-danger)]" : "invisible border-transparent"}`}>{formError || " "}</p>
          )}

          <div className={registrationMode ? "flex h-[600px] flex-col overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-[0_8px_24px_rgba(var(--brand-text-rgb), 0.08)] sm:h-[520px] lg:h-full lg:min-h-0 lg:flex-1" : "contents"}>
            <section id="gold-shop-panel-personal" role="tabpanel" aria-labelledby="gold-shop-tab-personal" hidden={activeTab !== "personal"} className={sectionClass}>
              {!registrationMode && <h3 className="mb-4 font-bold text-[var(--brand-text)]">Personal Details</h3>}
              <div className="grid gap-2 sm:grid-cols-2">
                <Field label="Name" name="ownerName" value={form.ownerName} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.ownerName} required maxLength={150} placeholder="Full name" />
                <Field label="Mobile number" name="mobile" value={form.mobile} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.mobile} required type="text" inputMode="numeric" maxLength={10} placeholder="9876543210" />
                <Field label="Email ID" name="email" value={form.email} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.email} required={!isEditing} type="email" maxLength={255} placeholder="owner@example.com" />
                <Field label="Aadhaar number" name="aadhaarNumber" value={form.aadhaarNumber} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.aadhaarNumber} required type="text" inputMode="numeric" maxLength={12} placeholder="12-digit Aadhaar number" />
                <FileField label="Profile photo" name="profilePhoto" accept="image/png,image/jpeg,.png,.jpg,.jpeg" files={files.profilePhoto} onChange={(event) => handleFileChange("profilePhoto", event)} hint="JPG or PNG, up to 5 MB." registrationMode={registrationMode} className="sm:col-span-2" />
              </div>
            </section>

            <section id="gold-shop-panel-shop" role="tabpanel" aria-labelledby="gold-shop-tab-shop" hidden={activeTab !== "shop"} className={registrationMode ? "flex min-h-0 flex-1 flex-col" : "space-y-2"}>
              <div className={sectionClass}>
                <div className="mb-4 flex items-center justify-between gap-4">
                  <div>
                    {!registrationMode && <><h3 className="font-bold text-[var(--brand-text)]">Shop Details</h3><p className="mt-1 text-xs text-[var(--brand-muted)]">Code uses the first two letters of the shop and username (for example, SRDH001).</p></>}
                  </div>
                  <span className={`rounded-full px-3 py-1 text-xs font-bold tracking-wide ${registrationMode ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]" : "bg-[var(--brand-gold)] text-[var(--brand-gold)]"}`}>AUTO-ID</span>
                </div>
                <div className="grid gap-2 sm:grid-cols-2">
                  <Field label="Shop name" name="shopName" value={form.shopName} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.shopName} required maxLength={150} placeholder="e.g. Fashion Hub" />
                  <Field label="GST number" name="gstNumber" value={form.gstNumber} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.gstNumber} maxLength={15} autoCapitalize="characters" placeholder="15-character GSTIN" />
                  <div className="grid gap-2 sm:col-span-2 lg:grid-cols-3">
                    <Field label="City" name="city" value={form.city} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.city} required maxLength={100} placeholder="City" />
                    <Field label="District" name="district" value={form.district} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.district} required maxLength={100} placeholder="District" />
                    <Field label="State" name="state" value={form.state} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.state} required list="indian-state-options" placeholder="Type to search states" />
                    <datalist id="indian-state-options">
                      {INDIAN_STATES_AND_UTS.map((state) => <option key={state} value={state} />)}
                    </datalist>
                    <Field label="Pincode" name="pincode" value={form.pincode} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.pincode} required={!isEditing} inputMode="numeric" maxLength={6} placeholder="6-digit pincode" />
                  </div>
                  <label className={`${labelClass} sm:col-span-2`}>
                    <span className="flex flex-wrap items-center justify-between gap-2">
                      <span>Shop address<span className="ml-1 text-[var(--brand-danger)]">*</span></span>
                      <button type="button" onClick={fetchCurrentLocation} disabled={fetchingLocation} className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[11px] font-bold normal-case tracking-normal transition disabled:cursor-wait disabled:opacity-60 ${registrationMode ? "border-[var(--brand-primary)] text-[var(--brand-primary)] hover:bg-[var(--brand-primary)]" : "border-[var(--brand-gold)] text-[var(--brand-gold)] hover:bg-[var(--brand-gold)]"}`}>
                        <MapPin size={13} />{fetchingLocation ? "Fetching location…" : "Fetch current location"}
                      </button>
                    </span>
                    <textarea aria-invalid={Boolean(fieldErrors.address)} aria-describedby={fieldErrors.address ? "address-error" : undefined} required maxLength={5000} className={`${inputClass} min-h-24 resize-y ${fieldErrors.address ? "border-[var(--brand-danger)] focus:border-[var(--brand-danger)] focus:ring-[var(--brand-danger)]" : ""}`} name="address" value={form.address} onChange={handleChange} onBlur={handleFieldBlur} rows={3} placeholder="Street address" />
                    <span id="address-error" aria-live="polite" className={`mt-0.5 block h-6 overflow-hidden text-[11px] leading-3 font-medium normal-case tracking-normal ${fieldErrors.address ? "text-[var(--brand-danger)]" : "invisible"}`}>{fieldErrors.address || " "}</span>
                    {currentLocation && <span className="mt-1 block text-[11px] font-normal normal-case tracking-normal text-[var(--brand-muted)]">{currentLocation} <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="font-semibold underline">© OpenStreetMap contributors</a></span>}
                  </label>
                  {!registrationMode && (
                    <label className={`${labelClass} sm:col-span-2`}>
                      Admin notes
                      <textarea className={`${inputClass} min-h-20 resize-y`} name="notes" value={form.notes} onChange={handleChange} rows={2} placeholder="Internal notes about this shop" />
                    </label>
                  )}
                </div>
                {existingDocuments.length > 0 && (
                  <div className="mt-5 border-t border-[var(--brand-surface)] pt-4">
                    <h4 className="mb-2 text-xs font-bold text-[var(--brand-text)]">Previously uploaded documents</h4>
                    <ul className="space-y-2">
                      {existingDocuments.map((document) => (
                        <li key={document.id} className="flex items-center justify-between gap-3 text-xs">
                          <span className="flex min-w-0 items-center gap-2 truncate text-[var(--brand-text)]"><FileText size={14} />{document.original_name}</span>
                          <button type="button" onClick={() => downloadDocument(document)} className="shrink-0 font-bold text-[var(--brand-gold)] hover:underline">Download</button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              {isEditing && <p className="text-xs text-[var(--brand-muted)]">Current status: <span className="font-semibold capitalize text-[var(--brand-text)]">{initialShop?.status || "unknown"}</span>. Change status from the shop actions.</p>}
            </section>

            <section id="gold-shop-panel-subscription" role="tabpanel" aria-labelledby="gold-shop-tab-subscription" hidden={activeTab !== "subscription"} className={sectionClass}>
              {!registrationMode && <h3 className="mb-4 font-bold text-[var(--brand-text)]">Subscription Details</h3>}
              {isEditing ? (
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3"><p className={labelClass}>Plan</p><p className="mt-1 font-semibold text-[var(--brand-text)]">{shopDetails?.plan_name || "No plan"}</p>{(shopDetails?.is_lifetime || shopDetails?.plan_type === "lifetime") && <span className="mt-1 inline-flex rounded-full bg-[var(--brand-accent)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-accent)]">Lifetime</span>}</div>
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3"><p className={labelClass}>Duration</p><p className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{shopDetails?.duration?.replace("_", " ") || "—"}</p></div>
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3"><p className={labelClass}>{shopDetails?.is_lifetime || shopDetails?.plan_type === "lifetime" ? "One-time payment" : "Amount"}</p><p className="mt-1 font-semibold text-[var(--brand-text)]">{formatCurrency(shopDetails?.subscription_amount)}</p></div>
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3"><p className={labelClass}>Payment status</p><p className="mt-1 font-semibold capitalize text-[var(--brand-text)]">{shopDetails?.payment_status || "—"}</p></div>
                  {(shopDetails?.is_lifetime || shopDetails?.plan_type === "lifetime") && <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3"><p className={labelClass}>Auto renewal</p><p className="mt-1 font-semibold text-[var(--brand-text)]">Disabled</p></div>}
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3"><p className={labelClass}>Start date</p><p className="mt-1 font-semibold text-[var(--brand-text)]">{formatStoredDate(shopDetails?.start_date)}</p></div>
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3"><p className={labelClass}>Expiry date</p><p className="mt-1 font-semibold text-[var(--brand-text)]">{shopDetails?.is_lifetime || shopDetails?.plan_type === "lifetime" ? "Lifetime / No Expiry" : formatStoredDate(shopDetails?.end_date)}</p></div>
                  <p className="text-xs text-[var(--brand-muted)] sm:col-span-2">Use Change Subscription from the shop actions to modify this subscription.</p>
                </div>
              ) : (
                <>
                  <div role="tablist" aria-label="Subscription plan type" className="mb-4 grid grid-cols-3 gap-1 rounded-xl bg-[var(--brand-surface)] p-1">
                    {[
                      { type: "trial", label: "Trial Plan" },
                      { type: "live", label: "Live Plan" },
                      { type: "lifetime", label: "Lifetime Plan" }
                    ].map(({ type, label }) => {
                      const hasPlans = plans.some((plan) =>
                        getPlanType(plan) === type
                      );
                      const isSelected = selectedPlanType === type;
                      return (
                        <button
                          key={type}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          disabled={!hasPlans}
                          onClick={() => handlePlanTypeChange(type)}
                          className={`rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 ${isSelected ? registrationMode ? "bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sm" : "bg-[var(--brand-gold)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-text)] hover:bg-[var(--brand-surface)]"}`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mb-4 text-xs text-[var(--brand-muted)]">{isLifetimePlan ? "Lifetime Plan uses one-time payment and has no expiry date or auto-renewal." : isTrialPlan ? "The selected Trial Plan uses its configured trial duration and amount." : "Price is read from the selected plan; payment remains pending until confirmed."}</p>
                  {!plans.length ? (
                    <p className="rounded-xl border border-[var(--brand-gold)] bg-[var(--brand-gold)] p-3 text-sm text-[var(--brand-gold)]" role="status">No active subscription plans are available.</p>
                  ) : (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label className={labelClass}>
                        Subscription plan<span className="ml-1 text-[var(--brand-danger)]">*</span>
                        <CustomSelect className={`${inputClass} ${fieldErrors.planId ? "border-[var(--brand-danger)]" : ""}`} name="planId" value={selectedPlanId} onChange={handleChange} aria-invalid={Boolean(fieldErrors.planId)}>
                          {plansForSelectedType.map((plan) => <option key={plan.id} value={plan.id}>{plan.plan_name}</option>)}
                        </CustomSelect>
                        <span className={`mt-0.5 block h-6 overflow-hidden text-[11px] leading-3 font-medium normal-case tracking-normal ${fieldErrors.planId ? "text-[var(--brand-danger)]" : "invisible"}`}>{fieldErrors.planId || " "}</span>
                      </label>
                      {isLifetimePlan ? (
                        <div className="rounded-xl border border-[var(--brand-accent)] bg-[var(--brand-accent)] p-3 sm:col-span-2">
                          <p className="text-xs font-bold uppercase tracking-wide text-[var(--brand-accent)]">Duration</p>
                          <p className="mt-1 font-semibold text-[var(--brand-accent)]">Lifetime · One-time payment · No expiry · Auto-renewal disabled</p>
                        </div>
                      ) : (
                        <label className={labelClass}>
                          {isTrialPlan ? "Trial duration" : "Duration"}<span className="ml-1 text-[var(--brand-danger)]">*</span>
                          <CustomSelect className={inputClass} name="duration" value={duration} onChange={handleChange}>
                            {isTrialPlan ? (
                              <option value="days">{durationDays} days</option>
                            ) : (
                              <>
                                <option value="monthly">Monthly</option>
                                <option value="quarterly">Quarterly</option>
                                <option value="half_yearly">Half-Yearly</option>
                                <option value="yearly">Yearly</option>
                                {hasDayDuration && <option value="days">{durationDays} days</option>}
                              </>
                            )}
                          </CustomSelect>
                        </label>
                      )}
                      <div className={`rounded-xl p-3 ${registrationMode ? "bg-[var(--brand-primary)]" : "bg-[var(--brand-gold)]"}`}><p className={labelClass}>{isLifetimePlan ? "One-time payment" : isTrialPlan ? "Trial amount" : "Subscription price"}</p><p className={`mt-1 text-xl font-bold ${registrationMode ? "text-[var(--brand-primary)]" : "text-[var(--brand-gold)]"}`}>{Number.isFinite(price) ? formatCurrency(price) : "Not configured"}</p></div>
                      {isLifetimePlan ? (
                        <div className="rounded-xl border border-[var(--brand-accent)] bg-[var(--brand-accent)] p-3">
                          <p className={labelClass}>Expiry date</p>
                          <p className="mt-1 font-semibold text-[var(--brand-accent)]">Lifetime / No Expiry</p>
                        </div>
                      ) : (
                        <label className={labelClass}>
                          End date<span className="ml-1 text-[var(--brand-danger)]">*</span>
                          <input className={`${inputClass} ${isTrialPlan ? "cursor-not-allowed bg-[var(--brand-surface)]" : "cursor-pointer"} ${fieldErrors.endDate ? "border-[var(--brand-danger)]" : ""}`} type="date" name="endDate" value={endDate} min={minimumEndDate || undefined} readOnly={isTrialPlan} onChange={handleChange} onBlur={handleFieldBlur} aria-invalid={Boolean(fieldErrors.endDate)} />
                          <span className={`mt-0.5 block h-6 overflow-hidden text-[11px] leading-3 font-medium normal-case tracking-normal ${fieldErrors.endDate ? "text-[var(--brand-danger)]" : "text-[var(--brand-muted)]"}`}>{fieldErrors.endDate || (suggestedEndDate ? isTrialPlan ? `Set by ${durationDays}-day Trial Plan: ${formatDate(suggestedEndDate)}` : `Suggested: ${formatDate(suggestedEndDate)}` : "Choose an end date after the subscription start.")}</span>
                        </label>
                      )}
                      <label className={labelClass}>
                        Start date<span className="ml-1 text-[var(--brand-danger)]">*</span>
                        <input className={`${inputClass} cursor-pointer ${fieldErrors.startDate ? "border-[var(--brand-danger)]" : ""}`} type="date" name="startDate" value={form.startDate} onChange={handleChange} onBlur={handleFieldBlur} aria-invalid={Boolean(fieldErrors.startDate)} />
                        <span className={`mt-0.5 block h-6 overflow-hidden text-[11px] leading-3 font-medium normal-case tracking-normal ${fieldErrors.startDate ? "text-[var(--brand-danger)]" : "invisible"}`}>{fieldErrors.startDate || " "}</span>
                      </label>
                      <div className={`rounded-xl border p-3 ${registrationMode ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]" : "border-[var(--brand-gold)] bg-[var(--brand-gold)]"}`}><p className={labelClass}>Approval status</p><p className={`mt-1 text-sm font-semibold ${registrationMode ? "text-[var(--brand-primary)]" : "text-[var(--brand-gold)]"}`}>{isEditing ? (shopDetails?.approval_status || "Pending") : "Pending"}</p></div>
                      <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3"><p className={labelClass}>Payment status</p><p className={`mt-1 text-sm font-semibold ${registrationMode ? "text-[var(--brand-primary)]" : "text-[var(--brand-gold)]"}`}>Pending Super Admin confirmation</p></div>
                    </div>
                  )}
                </>
              )}
            </section>

            <section id="gold-shop-panel-login" role="tabpanel" aria-labelledby="gold-shop-tab-login" hidden={activeTab !== "login"} className={sectionClass}>
              {!registrationMode && <h3 className="mb-4 font-bold text-[var(--brand-text)]">Login Credential</h3>}
              {isEditing ? (
                <div className="space-y-3">
                  <p className="text-sm text-[var(--brand-text)]">Login credentials are not displayed or changed here.</p>
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 text-sm text-[var(--brand-text)]">
                    <p>Username: <span className="font-semibold">{shopDetails?.owner_username || "Not assigned"}</span></p>
                    <p className="mt-1">Email: <span className="font-semibold">{shopDetails?.owner_email || shopDetails?.email || "Not assigned"}</span></p>
                  </div>
                </div>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className={labelClass}>
                    Email ID
                    <input className={inputClass} type="email" value={form.email} readOnly aria-readonly="true" />
                  </label>
                  <Field label="Username" name="loginUsername" value={form.loginUsername} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.loginUsername} required maxLength={150} placeholder="e.g. fashion-hub-admin" />
                  <PasswordField label="Password" name="loginPassword" value={form.loginPassword} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.loginPassword} visible={showPassword} onToggle={() => setShowPassword((visible) => !visible)} placeholder="At least 8 characters" />
                  <PasswordField label="Confirm password" name="confirmPassword" value={form.confirmPassword} onChange={handleChange} onBlur={handleFieldBlur} error={fieldErrors.confirmPassword} visible={showConfirmPassword} onToggle={() => setShowConfirmPassword((visible) => !visible)} placeholder="Re-enter the password" />
                  <p className="text-xs text-[var(--brand-muted)] sm:col-span-2">
                    {registrationMode
                      ? "Email is filled from Personal Details, and the username is filled from the owner name. Your login account will be created only after Super Admin approval."
                      : "Email is filled from Personal Details, and the username is filled from the owner name. The mobile number is used as the default password and updates automatically when the number changes. You can enter a different password. Using a phone number as a password is less secure."}
                  </p>
                </div>
              )}
            </section>
            {registrationMode && (
              <div className="flex shrink-0 justify-between gap-3 px-4 pb-4 pt-2 sm:px-6">
                <button type="button" disabled={shopDetailsLoading || Boolean(shopDetailsError) || activeTabIndex === 0} onClick={() => { setActiveTab(TABS[activeTabIndex - 1].id); setFormError(""); }} className="inline-flex min-h-12 min-w-[132px] items-center justify-center gap-2 rounded-full border border-[var(--brand-primary)] bg-transparent px-5 py-2.5 text-sm font-semibold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)] disabled:cursor-not-allowed disabled:opacity-40 sm:min-w-[150px]">
                  <ArrowLeft size={16} /> Previous
                </button>
                {activeTabIndex === TABS.length - 1 ? (
                  <button type="submit" disabled={submitting || shopDetailsLoading || Boolean(shopDetailsError) || (!isEditing && !plans.length)} className="inline-flex min-h-12 min-w-[160px] items-center justify-center gap-2 rounded-full bg-[var(--brand-primary-dark)] px-6 py-2.5 text-sm font-bold text-[var(--brand-surface)] shadow-md transition hover:bg-[var(--brand-primary-dark)] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-60 sm:min-w-[184px]">
                    {submitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
                    {isEditing ? "Save Changes" : "Save Gold Shop"}
                    {!submitting && <ArrowRight size={17} />}
                  </button>
                ) : (
                  <button type="submit" disabled={shopDetailsLoading || Boolean(shopDetailsError)} className="inline-flex min-h-12 min-w-[160px] items-center justify-center gap-2 rounded-full bg-[var(--brand-primary-dark)] px-6 py-2.5 text-sm font-bold text-[var(--brand-surface)] shadow-md transition hover:bg-[var(--brand-primary-dark)] hover:shadow-lg disabled:cursor-not-allowed disabled:opacity-50 sm:min-w-[184px]">
                    Save &amp; Next <ArrowRight size={17} />
                  </button>
                )}
              </div>
            )}
          </div>
          </fieldset>
          </div>
          </div>

          {!registrationMode && (
            <footer className="flex shrink-0 justify-between gap-3 border-t border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-4 sm:px-6">
              <button type="button" disabled={shopDetailsLoading || Boolean(shopDetailsError) || activeTabIndex === 0} onClick={() => { setActiveTab(TABS[activeTabIndex - 1].id); setFormError(""); }} className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] px-4 py-2 text-xs font-semibold text-[var(--brand-text)] disabled:opacity-40">
                Previous
              </button>
              {activeTabIndex === TABS.length - 1 ? (
                <button type="submit" disabled={submitting || shopDetailsLoading || Boolean(shopDetailsError) || (!isEditing && !plans.length)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-gold)] to-[var(--brand-gold)] px-5 py-2.5 text-sm font-bold text-[var(--brand-surface)] shadow-lg shadow-amber-900/10 transition hover:from-[var(--brand-gold)] hover:to-[var(--brand-gold)] disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting && <LoaderCircle className="h-4 w-4 animate-spin" />}
                  {isEditing ? "Save Changes" : "Save Gold Shop"}
                  {!submitting && <ArrowRight size={17} />}
                </button>
              ) : (
                <button type="submit" disabled={shopDetailsLoading || Boolean(shopDetailsError)} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--brand-text)] px-5 py-2.5 text-sm font-bold text-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-50">
                  Save &amp; Next <ArrowRight size={17} />
                </button>
              )}
            </footer>
          )}
        </form>
      </section>
    </div>
  );
}