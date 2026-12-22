import React, { useState, useEffect, useRef } from "react";
import imageCompression from "browser-image-compression";
import namer from "color-namer";
import { useNavigate, useParams } from "react-router-dom";
import toast, { Toaster } from "react-hot-toast";
import {
  FiArrowLeft,
  FiBox,
  FiImage,
  FiLayers,
  FiPlus,
  FiSave,
  FiTag,
  FiTruck,
  FiUploadCloud,
  FiX
} from "react-icons/fi";
import { Shirt } from "lucide-react";
import api from "../../api";
import CustomSelect from "../../Components/CustomSelect.jsx";
import { useAuth } from "../../PrivateRouter/AuthContext";
import { formatCurrency } from "../../utils/currency";
import { AdminFormSkeleton } from "../Components/AdminSkeletons";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

const DEFAULT_PRODUCT = {
  name: "",
  gender: "",
  stock: "",
  discountType: "Percentage",
  offer: "",
  category: "",
  subcategory: "",
  images: [],
  rating: 0,
  description: {
    about: "",
    product_details: {
      Fabric: "Cotton",
      Color: "Black",
      Neckline: "Round Neck",
      BottomType: "Regular",
      material: "100% Cotton"
    },
    size_fit: {
      FitType: "Regular Fit",
      ModelHeight: "5'7\"",
      ModelWears: "Size M",
      SizeOnModel: "M"
    }
  },
  selectedSizes: [],
  selectedColors: [],
  quantities: {},
  colorImages: {},
  variants: []
};

const PRODUCT_DETAIL_LABELS = {
  Fabric: "Fabric",
  Color: "Primary Color",
  Neckline: "Neckline",
  BottomType: "Bottom / Cut Type",
  material: "Material Composition"
};

const inputClass =
  "mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3.5 py-2.5 text-sm font-medium text-[var(--brand-text)] shadow-[0_1px_2px_rgba(var(--brand-text-rgb),0.05)] outline-none transition placeholder:font-normal placeholder:text-[var(--brand-muted)] hover:border-[var(--brand-border)] focus:border-[var(--brand-primary)] focus:ring-4 focus:ring-[var(--brand-primary)]/10";
const labelClass =
  "block text-[11px] font-extrabold uppercase tracking-[0.12em] text-[var(--brand-muted)]";

const Section = ({ number, title, subtitle, icon: Icon, children }) => (
  <section className="rounded-[22px] border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] shadow-[0_8px_24px_rgba(var(--brand-text-rgb),0.045)] transition-shadow hover:shadow-md">
    <div className="flex items-center justify-between gap-3 rounded-t-[21px] border-b border-[var(--brand-border)]/70 bg-gradient-to-r from-[var(--brand-primary)]/10 via-[var(--brand-surface)] to-[var(--brand-gold)]/15 px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-sm font-black text-[var(--brand-surface)] shadow-md shadow-emerald-900/15 ring-1 ring-[var(--brand-surface)]/80">
          {number || (Icon ? <Icon size={17} /> : <FiBox aria-hidden="true" />)}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold tracking-tight text-[var(--brand-text)] sm:text-base">
            {title}
          </h2>
          {subtitle && (
            <p className="truncate text-[11px] font-medium text-[var(--brand-muted)]">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {number && (
        <span className="hidden shrink-0 text-[10px] font-extrabold uppercase tracking-[0.16em] text-[var(--brand-muted)] sm:inline">
          Section {number}
        </span>
      )}
    </div>
    <div className="p-5 sm:p-6">{children}</div>
  </section>
);

const AddProducts = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isEditMode = Boolean(id);

  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(isEditMode);
  const [uploadingImages, setUploadingImages] = useState(false);
  const [uploadingColor, setUploadingColor] = useState(null);
  const [uploadingSizeChart, setUploadingSizeChart] = useState(false);

  const [product, setProduct] = useState(DEFAULT_PRODUCT);
  const [previewImg, setPreviewImg] = useState([]);
  const [colorImages, setColorImages] = useState({});
  const [imageUrl, setImageUrl] = useState("");
  const fileInputRef = useRef(null);

  const [genders, setGenders] = useState([]);
  const [discountTypes, setDiscountTypes] = useState([]);
  const [gender, setGender] = useState("");
  const [categories, setCategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState("");
  const [subcategories, setSubcategories] = useState([]);
  const [selectedSubcategory, setSelectedSubcategory] = useState("");

  const [selectedColor, setSelectedColor] = useState("var(--brand-info)");
  const [inputValue, setInputValue] = useState("");

  const [mrp, setMrp] = useState("");
  const [platformFee, setPlatformFee] = useState("0.00");

  const [dispatchTime, setDispatchTime] = useState("Within 1–3 days");
  const [deliveryTime, setDeliveryTime] = useState("1–5 business days");
  const [exchangePolicy, setExchangePolicy] = useState(
    "If you are not completely satisfied with your purchase, you can get an exchange for the dress by contacting customer care."
  );
  const [washInstructions, setWashInstructions] = useState([
    "Hand wash only",
    "Wash inside out",
    "Dry in shade",
    "Low heat iron"
  ]);
  const [supportInfo, setSupportInfo] = useState({
    company: "Fashion Hub & Dress Studio",
    address: "145, Park Road, Erode - 638003, TN",
    phone: "+91-9944842672",
    email: "care@fashionhubstudio.in"
  });
  const [sellingPrice, setSellingPrice] = useState("");

  const mrpValue = Number(mrp) || 0;
  const offerValue = Number(product.offer) || 0;
  const isFixedOffer = String(product.discountType).toLowerCase() === "fixed amount";

  const total = (() => {
    const sellingNum = parseFloat(sellingPrice) || 0;
    const feePercent = parseFloat(platformFee) || 0;
    return (sellingNum + (sellingNum * feePercent) / 100).toFixed(2);
  })();

  useEffect(() => {
    const fetchProductOptions = async () => {
      try {
        const { data } = await api.get("/products/options");
        setGenders(Array.isArray(data.genders) ? data.genders : []);
        setDiscountTypes(Array.isArray(data.discountTypes) ? data.discountTypes : []);
        setPlatformFee(String(data.platformFee ?? "0.00"));
      } catch (error) {
        console.error("Failed to load product options:", error);
        toast.error(error.response?.data?.message || "Could not load dress options.");
      }
    };

    fetchProductOptions();
  }, []);

  useEffect(() => {
    const fetchCategoriesByGender = async () => {
      if (!gender) {
        setCategories([]);
        if (!isEditMode) {
          setSelectedCategoryId("");
          setSubcategories([]);
          setSelectedSubcategory("");
        }
        return;
      }

      try {
        const { data } = await api.get("/products/categories", { params: { gender } });
        const cats = Array.isArray(data) ? data : [];
        setCategories(cats);

        if (!isEditMode) {
          const shirtsCat = cats.find((cat) => cat.cname === "Shirts");
          if (shirtsCat) {
            setSelectedCategoryId(shirtsCat.id);
            const subs = shirtsCat.subcategories || [];
            setSubcategories(subs);
            const casualSub = subs.find((sub) =>
              typeof sub === "string" ? sub === "Casual" : sub.name === "Casual"
            );
            setSelectedSubcategory(
              casualSub ? (typeof casualSub === "string" ? casualSub : casualSub.id) : ""
            );
          } else {
            setSelectedCategoryId("");
            setSubcategories([]);
            setSelectedSubcategory("");
          }
        }
      } catch (error) {
        console.error("Error fetching categories by gender:", error);
        toast.error(error.response?.data?.message || "Could not load categories.");
      }
    };

    fetchCategoriesByGender();
  }, [gender, isEditMode]);

  const effectiveCategoryId =
    selectedCategoryId ||
    categories.find((cat) => cat.cname === product.category)?.id ||
    "";
  const activeCategory = categories.find((cat) => cat.id === effectiveCategoryId);
  const resolvedSubcategories = activeCategory?.subcategories || subcategories;

  useEffect(() => {
    if (!isEditMode) return;

    const fetchProduct = async () => {
      setFetching(true);
      try {
        const { data: responseData } = await api.get(`/products/${id}`);
        const data = responseData || {};

        let newQuantities = {};
        if (data.quantities) {
          const firstVal = Object.values(data.quantities)[0];
          const isNested = firstVal && typeof firstVal === "object" && !Array.isArray(firstVal);
          if (isNested) {
            Object.entries(data.quantities).forEach(([color, sizeObj]) => {
              Object.entries(sizeObj).forEach(([size, qty]) => {
                newQuantities[`${size}-${color}`] = qty;
              });
            });
          } else {
            newQuantities = data.quantities;
          }
        }

        const normalized = {
          ...DEFAULT_PRODUCT,
          ...data,
          selectedSizes: data.selectedSizes || [],
          selectedColors: data.selectedColors || [],
          quantities: newQuantities,
          description: {
            about: data?.description?.about || DEFAULT_PRODUCT.description.about,
            product_details: {
              ...DEFAULT_PRODUCT.description.product_details,
              ...(data?.description?.product_details || {})
            },
            size_fit: {
              ...DEFAULT_PRODUCT.description.size_fit,
              ...(data?.description?.size_fit || {})
            }
          }
        };

        setProduct(normalized);
        setDeliveryTime(data.deliveryTime || "1–5 business days");
        setDispatchTime(data.dispatchTime || "Within 1–3 days");
        setExchangePolicy(
          data.exchangePolicy ||
            "If you are not completely satisfied with your purchase, you can get an exchange for the dress by contacting customer care."
        );
        setPreviewImg(Array.isArray(normalized.images) ? normalized.images : []);
        const hydratedColorImages = {};
        if (data.colorImages && typeof data.colorImages === "object" && !Array.isArray(data.colorImages)) {
          Object.entries(data.colorImages).forEach(([colorKey, imgs]) => {
            if (Array.isArray(imgs)) hydratedColorImages[colorKey] = imgs;
          });
        } else if (Array.isArray(data.variants)) {
          data.variants.forEach((variant) => {
            const key = variant?.color || variant?.colorName;
            if (key && Array.isArray(variant.images)) {
              hydratedColorImages[key] = variant.images;
            }
          });
        }
        setColorImages(hydratedColorImages);
        setWashInstructions(Array.isArray(data.washInstructions) ? data.washInstructions : []);
        setSupportInfo((prev) => ({ ...prev, ...(data.supportInfo || {}) }));
        setGender(data.gender || "");
        setSelectedCategoryId(data.categoryId || "");
        setSelectedSubcategory(data.subcategory || "");
        setImageUrl(data.sizeImg || "");
        const existingMrp = Number(data.mrp) || 0;
        const existingSellingPrice = Number(
          data.sellingPrice ?? data.finalPrice ?? data.offer_price ?? data.final_selling_price
        ) || existingMrp;
        const discountType = data.discountType || data.offer_type || "Percentage";
        const existingOffer = data.offer != null
          ? Number(data.offer)
          : String(discountType).toLowerCase() === "fixed amount"
            ? Math.max(0, existingMrp - existingSellingPrice)
            : existingMrp > 0
              ? Math.max(0, ((existingMrp - existingSellingPrice) / existingMrp) * 100)
              : 0;
        setProduct((current) => ({
          ...current,
          ...normalized,
          discountType,
          offer: Number.isFinite(existingOffer) ? String(existingOffer) : "",
        }));
        setMrp(String(data.mrp || ""));
        setSellingPrice(String(existingSellingPrice));
        setPlatformFee(String(data.platformFee ?? "0.00"));
      } catch (err) {
        console.error("Fetch product error:", err);
        toast.error(err.response?.data?.message || "Failed to load dress for editing");
      } finally {
        setFetching(false);
      }
    };

    fetchProduct();
  }, [id, isEditMode]);

  const getColorName = (color) => {
    try {
      if (color.startsWith("#")) {
        const names = namer(color);
        const name = names.html[0].name;
        return name.charAt(0).toUpperCase() + name.slice(1);
      }
      return color.charAt(0).toUpperCase() + color.slice(1);
    } catch {
      return color.charAt(0).toUpperCase() + color.slice(1);
    }
  };

  const hexToName = (hex) => {
    try {
      const names = namer(hex).basic;
      return names && names[0] ? names[0].name : hex;
    } catch {
      return hex;
    }
  };

  const toggleSize = (size) => {
    setProduct((prev) => {
      const updated = prev.selectedSizes.includes(size)
        ? prev.selectedSizes.filter((s) => s !== size)
        : [...prev.selectedSizes, size];

      const newQuantities = { ...prev.quantities };
      if (!updated.includes(size)) {
        Object.keys(newQuantities).forEach((k) => {
          if (k.startsWith(`${size}-`)) delete newQuantities[k];
        });
      }
      return { ...prev, selectedSizes: updated, quantities: newQuantities };
    });
  };

  const addColor = (hexOrName) => {
    const trimmed = String(hexOrName || "").trim();
    if (!trimmed) return;
    const colorName = trimmed.startsWith("#") ? hexToName(trimmed) : trimmed;

    setProduct((prev) => {
      if (prev.selectedColors.includes(colorName)) return prev;
      return {
        ...prev,
        selectedColors: [...prev.selectedColors, colorName]
      };
    });
    setInputValue("");
  };

  const removeColor = (colorName) => {
    setProduct((prev) => {
      const updated = prev.selectedColors.filter((c) => c !== colorName);
      const newQuantities = { ...prev.quantities };
      Object.keys(newQuantities).forEach((k) => {
        if (k.endsWith(`-${colorName}`)) delete newQuantities[k];
      });
      return { ...prev, selectedColors: updated, quantities: newQuantities };
    });
    setColorImages((prev) => {
      if (!prev[colorName]) return prev;
      const next = { ...prev };
      delete next[colorName];
      return next;
    });
  };

  const handleQuantityChange = (color, size, qty) => {
    const key = `${size}-${color}`;
    const value = qty === "" || Number.isNaN(Number(qty)) ? "" : Math.max(0, Number(qty));

    setProduct((prev) => {
      const updatedQuantities = { ...prev.quantities, [key]: value };
      const totalQuantity = Object.values(updatedQuantities).reduce(
        (sum, val) => sum + (Number(val) || 0),
        0
      );

      return {
        ...prev,
        quantities: updatedQuantities,
        total_quantity: totalQuantity,
        stock: totalQuantity
      };
    });
  };

  const handleImageUpload = async (e) => {
    const input = e.currentTarget;
    const files = Array.from(input.files || []);
    input.value = "";
    if (files.length !== 5) {
      toast.error("Please select exactly 5 dress images.");
      return;
    }

    setUploadingImages(true);
    try {
      const formData = new FormData();
      for (const file of files) {
        const compressedFile = await imageCompression(file, {
          maxSizeMB: 0.1,
          maxWidthOrHeight: 800,
          useWebWorker: true
        });
        formData.append("images", compressedFile, file.name);
      }

      const { data } = await api.post("/products/images", formData);
      if (!Array.isArray(data.urls) || data.urls.length !== 5) {
        throw new Error("The server returned an invalid image upload response.");
      }
      setProduct((prev) => ({ ...prev, images: data.urls }));
      setPreviewImg(data.urls);
      toast.success("5 dress images uploaded!");
    } catch (error) {
      console.error("Product image upload failed:", error);
      toast.error(error.response?.data?.message || "Image upload failed");
    } finally {
      setUploadingImages(false);
    }
  };

  const handleColorImageUpload = async (color, event) => {
    const input = event.currentTarget;
    const files = Array.from(input.files || []);
    input.value = "";
    if (!files.length) return;

    const existing = colorImages[color] || [];
    if (existing.length + files.length > 10) {
      toast.error(`You can upload up to 10 images for ${getColorName(color)}.`);
      return;
    }

    setUploadingColor(color);
    try {
      const formData = new FormData();
      for (const file of files) {
        const compressedFile = await imageCompression(file, {
          maxSizeMB: 0.15,
          maxWidthOrHeight: 900,
          useWebWorker: true
        });
        formData.append("images", compressedFile, file.name);
      }

      const { data } = await api.post("/products/variant-images", formData);
      if (!Array.isArray(data.urls) || !data.urls.length) {
        throw new Error("The server returned an invalid image upload response.");
      }

      setColorImages((prev) => ({
        ...prev,
        [color]: [...(prev[color] || []), ...data.urls]
      }));
      toast.success(`Uploaded ${data.urls.length} image${data.urls.length > 1 ? "s" : ""} for ${getColorName(color)}`);
    } catch (error) {
      console.error("Color image upload failed:", error);
      toast.error(error.response?.data?.message || "Color image upload failed");
    } finally {
      setUploadingColor(null);
    }
  };

  const removeColorImage = (color, imgIndex) => {
    setColorImages((prev) => ({
      ...prev,
      [color]: (prev[color] || []).filter((_, idx) => idx !== imgIndex)
    }));
  };

  const handleSizeChartChange = async (event) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    input.value = "";
    if (!file) return;

    setUploadingSizeChart(true);
    try {
      const compressedFile = await imageCompression(file, {
        maxSizeMB: 0.2,
        maxWidthOrHeight: 1920,
        useWebWorker: true
      });
      const formData = new FormData();
      formData.append("image", compressedFile, file.name);
      const { data } = await api.post("/products/image", formData);
      if (typeof data.url !== "string" || !data.url) {
        throw new Error("The server returned an invalid image upload response.");
      }
      setImageUrl(data.url);
      toast.success("Size chart uploaded!");
    } catch (error) {
      console.error("Image compression/upload error:", error);
      toast.error(error.response?.data?.message || "Failed to upload size chart");
    } finally {
      setUploadingSizeChart(false);
    }
  };

  const updateProductDetailsField = (key, value) => {
    setProduct((prev) => ({
      ...prev,
      description: {
        ...prev.description,
        product_details: {
          ...prev.description.product_details,
          [key]: value
        }
      }
    }));
  };

  const updateSizeFitField = (key, value) => {
    setProduct((prev) => ({
      ...prev,
      description: {
        ...prev.description,
        size_fit: {
          ...prev.description.size_fit,
          [key]: value
        }
      }
    }));
  };

  const handleSupportChange = (field, value) => {
    setSupportInfo((prev) => ({ ...prev, [field]: value }));
  };

  const handleChange = (field, value) => {
    setProduct((prev) => ({
      ...prev,
      [field]: value
    }));
  };

  const calculateSellingPrice = (mrpAmount, offerAmount, fixedOffer) => {
    const mrpNumber = Number(mrpAmount) || 0;
    const offerNumber = Number(offerAmount) || 0;
    if (mrpNumber <= 0) return "";

    const discountAmount = fixedOffer
      ? Math.min(mrpNumber, Math.max(0, offerNumber))
      : mrpNumber * Math.min(100, Math.max(0, offerNumber)) / 100;
    return (Math.max(0, mrpNumber - discountAmount)).toFixed(2);
  };

  const calculateOffer = (mrpAmount, sellingPriceAmount, fixedOffer) => {
    const mrpNumber = Number(mrpAmount) || 0;
    const sellingPriceNumber = Number(sellingPriceAmount);
    if (mrpNumber <= 0 || !Number.isFinite(sellingPriceNumber)) return "";

    const discountAmount = Math.max(0, Math.min(mrpNumber, mrpNumber - sellingPriceNumber));
    if (fixedOffer) return discountAmount.toFixed(2);
    return (mrpNumber > 0 ? (discountAmount / mrpNumber) * 100 : 0).toFixed(2);
  };

  const handleMrpChange = (value) => {
    setMrp(value);
    setSellingPrice(calculateSellingPrice(value, product.offer, isFixedOffer));
  };

  const handleOfferChange = (value) => {
    handleChange("offer", value);
    setSellingPrice(calculateSellingPrice(mrp, value, isFixedOffer));
  };

  const handleSellingPriceChange = (value) => {
    setSellingPrice(value);
    handleChange("offer", calculateOffer(mrp, value, isFixedOffer));
  };

  const handleDiscountTypeChange = (value) => {
    handleChange("discountType", value);
    handleChange(
      "offer",
      calculateOffer(mrp, sellingPrice, String(value).toLowerCase() === "fixed amount")
    );
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    if (!product?.name || product.name.trim() === "") {
      toast.error("Dress name is required");
      return;
    }
    if (!gender) {
      toast.error("Please select a gender");
      return;
    }
    if (!effectiveCategoryId) {
      toast.error("Please select a category");
      return;
    }
    if (resolvedSubcategories.length > 0 && !selectedSubcategory) {
      toast.error("Please select a subcategory");
      return;
    }
    if (!mrp || Number(mrp) <= 0) {
      toast.error("Retailer MRP must be greater than 0");
      return;
    }
    if (
      !Number.isFinite(Number(sellingPrice)) ||
      Number(sellingPrice) < 0 ||
      Number(sellingPrice) > mrpValue
    ) {
      toast.error("Selling price must be between 0 and MRP.");
      return;
    }
    if (
      !Number.isFinite(offerValue) ||
      offerValue < 0 ||
      (isFixedOffer ? offerValue > mrpValue : offerValue > 100)
    ) {
      toast.error(isFixedOffer ? "Offer amount must be between 0 and MRP." : "Offer percentage must be between 0 and 100.");
      return;
    }
    const allColorImageUrls = product.selectedColors.flatMap((color) => colorImages[color] || []);
    if (!previewImg.length && !allColorImageUrls.length && !isEditMode) {
      toast.error("Please upload general dress images or color-based dress images");
      return;
    }

    setLoading(true);
    try {
      const selectedCategory = Array.isArray(categories)
        ? categories.find((cat) => cat.id === effectiveCategoryId)
        : null;
      const cname = selectedCategory?.cname || product.category || "";

      const variants = product.selectedColors.map((color) => ({
        color,
        colorName: getColorName(color),
        images: colorImages[color] || [],
        sizes: product.selectedSizes,
        sizesStock: Object.fromEntries(product.selectedSizes.map((size) => {
          const quantity = Number(product.quantities?.[`${size}-${color}`] || 0);
          return [size, Number.isSafeInteger(quantity) && quantity >= 0 ? quantity : 0];
        }))
      }));

      const resolvedImages = previewImg.length > 0 ? previewImg : allColorImageUrls.slice(0, 5);

      const finalProduct = {
        ...DEFAULT_PRODUCT,
        ...product,
        washInstructions: Array.isArray(washInstructions)
          ? washInstructions.map((item) => item.trim()).filter(Boolean)
          : [],
        supportInfo: supportInfo || {},
        dispatchTime: dispatchTime || "",
        deliveryTime: deliveryTime || "",
        exchangePolicy: exchangePolicy || "",
        gender,
        categoryId: effectiveCategoryId,
        category: cname,
        subcategory: selectedSubcategory,
        productadminId: user?.user_id || null,
        mrp: Number(mrp) || 0,
        sellingPrice: Number(sellingPrice) || 0,
        offer: offerValue,
        offer_type: product.discountType || "Percentage",
        offer_price: Number(sellingPrice) || 0,
        final_selling_price: Number(sellingPrice) || 0,
        discount: savingsPercent,
        fixed_discount_amount: isFixedOffer ? offerValue : 0,
        total: Number(total) || 0,
        images: resolvedImages,
        colorImages,
        variants,
        sizeImg: imageUrl,
        isVisiable: false
      };

      if (isEditMode && id) {
        await api.put(`/products/${id}`, finalProduct);
        toast.success("Dress updated successfully");
      } else {
        await api.post("/products", finalProduct);
        toast.success("Dress added successfully");
      }

      navigate("/admin/products/all");
    } catch (err) {
      console.error("Save product error:", err);
      toast.error(err.response?.data?.message || "Failed to save dress");
    } finally {
      setLoading(false);
    }
  };

  if (fetching) {
    return (
      <AdminFormSkeleton fields={8} />
    );
  }

  const mrpNum = mrpValue;
  const sellingNum = Number(sellingPrice) || 0;
  const savingsAmount = mrpNum > sellingNum && sellingNum > 0 ? mrpNum - sellingNum : 0;
  const savingsPercent = mrpNum > 0 && savingsAmount > 0 ? Math.round((savingsAmount / mrpNum) * 100) : 0;

  return (
    <div className="space-y-5 pb-12">
      <Toaster position="top-right" />

      {/* Header Banner */}
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-5 text-[var(--brand-surface)] shadow-[0_16px_36px_rgba(var(--brand-primary-rgb),0.2)] sm:px-7 sm:py-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border-[28px] border-[var(--brand-surface)]/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-36 h-48 w-48 rounded-full bg-[var(--brand-gold)]/10 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 text-[var(--brand-surface)] transition hover:bg-[var(--brand-surface)]/20"
            >
              <FiArrowLeft size={19} />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-[var(--brand-gold-light)]">
                Dress studio catalog
              </p>
              <h1 className="mt-1 text-xl font-black tracking-tight sm:text-2xl">
                {isEditMode ? "Edit Dress" : "Add New Dress"}
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[var(--brand-surface)]/75 sm:text-sm">
                Configure dress details, size &amp; color stock matrix, fabric specifications, and care guidelines.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-surface)]/20 bg-[var(--brand-surface)]/10 px-3 py-2 text-xs font-bold text-[var(--brand-surface)]">
              <Shirt size={14} aria-hidden="true" />
              {isEditMode ? "Dress editor" : "New dress listing"}
            </span>
            <span className="rounded-full bg-[var(--brand-gold)]/15 px-3 py-2 text-xs font-bold text-[var(--brand-gold-light)]">
              6 sections · 2-column view
            </span>
          </div>
        </div>
      </header>

      <form onSubmit={handleSaveProduct} className="space-y-6">
        {/* Two-Column Section Layout */}
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-2">
          {/* Left Column: Sections 1, 3, 5 */}
          <div className="space-y-5">
            <Section
              number="1"
              title="Basic Dress Information"
              subtitle="Name, description, gender & category"
              icon={Shirt}
            >
              <div className="space-y-4">
                <div>
                  <label className={labelClass}>
                    Dress Name <span className="text-[var(--brand-danger)]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Floral Anarkali Kurti"
                    value={product.name}
                    onChange={(e) => handleChange("name", e.target.value)}
                    className={inputClass}
                  />
                </div>

                <div>
                  <label className={labelClass}>
                    Description <span className="text-[var(--brand-danger)]">*</span>
                  </label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Describe fabric feel, silhouette, occasion, and styling notes..."
                    value={product.description?.about || ""}
                    onChange={(e) =>
                      setProduct((prev) => ({
                        ...prev,
                        description: {
                          ...prev.description,
                          about: e.target.value
                        }
                      }))
                    }
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>
                      Gender <span className="text-[var(--brand-danger)]">*</span>
                    </label>
                    <CustomSelect
                      value={gender}
                      onChange={(e) => setGender(e.target.value)}
                      required
                      className={inputClass}
                    >
                      <option value="">Select gender</option>
                      {genders.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </CustomSelect>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Category <span className="text-[var(--brand-danger)]">*</span>
                    </label>
                    <CustomSelect
                      value={effectiveCategoryId}
                      onChange={(e) => {
                        const nextId = e.target.value;
                        setSelectedCategoryId(nextId);
                        const chosen = categories.find((cat) => cat.id === nextId);
                        const subs = chosen?.subcategories || [];
                        setSubcategories(subs);
                        setSelectedSubcategory("");
                      }}
                      disabled={!gender}
                      required
                      className={`${inputClass} disabled:cursor-not-allowed disabled:bg-[var(--brand-surface)]`}
                    >
                      <option value="">Select category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.cname}
                        </option>
                      ))}
                    </CustomSelect>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Subcategory {resolvedSubcategories.length > 0 && <span className="text-[var(--brand-danger)]">*</span>}
                    </label>
                    <CustomSelect
                      value={selectedSubcategory}
                      onChange={(e) => setSelectedSubcategory(e.target.value)}
                      disabled={!effectiveCategoryId}
                      required={resolvedSubcategories.length > 0}
                      className={`${inputClass} disabled:cursor-not-allowed disabled:bg-[var(--brand-surface)]`}
                    >
                      <option value="">Select subcategory</option>
                      {resolvedSubcategories.map((subcat, idx) => (
                        <option key={idx} value={subcat.id || subcat}>
                          {subcat.name || subcat}
                        </option>
                      ))}
                    </CustomSelect>
                  </div>
                </div>
              </div>
            </Section>

            <Section
              number="3"
              title="Pricing, Stock & Rating"
              subtitle="Enter MRP, offer, or selling price to keep pricing synchronized"
              icon={FiTag}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  <div>
                    <label className={labelClass}>
                      MRP (₹) <span className="text-[var(--brand-danger)]">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={mrp}
                      onChange={(e) => handleMrpChange(e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 2499"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Offer</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={isFixedOffer ? mrpValue : 100}
                        step="0.01"
                        value={product.offer}
                        onChange={(e) => handleOfferChange(e.target.value)}
                        className={`${inputClass} pr-10`}
                        placeholder={isFixedOffer ? "e.g. 200" : "e.g. 10"}
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--brand-muted)]">
                        {isFixedOffer ? "₹" : "%"}
                      </span>
                    </div>
                  </div>

                  <div>
                    <label className={labelClass}>Off Type</label>
                    <CustomSelect
                      value={product.discountType}
                      onChange={(e) => handleDiscountTypeChange(e.target.value)}
                      className={inputClass}
                    >
                      {discountTypes.map((discountType) => (
                        <option key={discountType} value={discountType}>
                          {discountType}
                        </option>
                      ))}
                    </CustomSelect>
                  </div>

                  <div>
                    <label className={`${labelClass} whitespace-nowrap`}>Selling Price (AT)</label>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        max={mrpValue || undefined}
                        step="0.01"
                        value={sellingPrice}
                        onChange={(e) => handleSellingPriceChange(e.target.value)}
                        className={`${inputClass} pr-10 font-bold`}
                        placeholder="e.g. 1999"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-[var(--brand-muted)]">
                        ₹
                      </span>
                    </div>
                  </div>
                </div>

                {sellingNum > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--brand-primary)]/25 bg-[var(--brand-primary)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--brand-primary-dark)]">
                    <span>
                      Storefront Price: <strong>{formatCurrency(sellingNum)}</strong>
                    </span>
                    {savingsAmount > 0 && (
                      <span className="rounded-full bg-[var(--brand-surface)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--brand-primary)] shadow-xs">
                        Save {formatCurrency(savingsAmount)} ({savingsPercent}% off)
                      </span>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      Total Stock <span className="text-[var(--brand-danger)]">*</span>
                    </label>
                    <input
                      type="number"
                      value={product.stock}
                      required
                      min="0"
                      placeholder="0"
                      onChange={(e) => handleChange("stock", e.target.value)}
                      className={inputClass}
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Initial Rating (0–5)</label>
                    <input
                      type="number"
                      min="0"
                      max="5"
                      step="0.1"
                      value={product.rating}
                      onChange={(e) => handleChange("rating", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              </div>
            </Section>

            <Section
              number="5"
              title="Fabric Details & Size Fit"
              subtitle="Material specifications and model fit reference"
              icon={FiLayers}
            >
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {Object.entries(product.description.product_details).map(([key, val]) => (
                    <div key={key} className={key === "material" ? "sm:col-span-2" : ""}>
                      <label className={labelClass}>
                        {PRODUCT_DETAIL_LABELS[key] || key}
                      </label>
                      <input
                        type="text"
                        value={val}
                        onChange={(e) => updateProductDetailsField(key, e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  ))}
                </div>

                <div className="border-t border-[var(--brand-surface)] pt-4">
                  <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
                    Size &amp; Model Fit
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Fit Type</label>
                      <input
                        type="text"
                        placeholder="e.g. Regular Fit"
                        value={product.description?.size_fit?.FitType || ""}
                        onChange={(e) => updateSizeFitField("FitType", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Model Height</label>
                      <input
                        type="text"
                        placeholder={`e.g. 5'7"`}
                        value={product.description?.size_fit?.ModelHeight || ""}
                        onChange={(e) => updateSizeFitField("ModelHeight", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Model Wears</label>
                      <input
                        type="text"
                        placeholder="e.g. Size M"
                        value={product.description?.size_fit?.ModelWears || ""}
                        onChange={(e) => updateSizeFitField("ModelWears", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Size on Model</label>
                      <input
                        type="text"
                        placeholder="e.g. M"
                        value={product.description?.size_fit?.SizeOnModel || ""}
                        onChange={(e) => updateSizeFitField("SizeOnModel", e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Section>
          </div>

          {/* Right Column: Sections 2, 4, 6 */}
          <div className="space-y-5">
            <Section
              number="2"
              title="Dress Photos & Size Chart"
              subtitle="Upload general photos, color-based photos & size chart"
              icon={FiImage}
            >
              <div className="space-y-5">
                <div>
                  <label className={`${labelClass} mb-2`}>
                    General Dress Gallery (5 Photos)
                  </label>
                  <label className="group flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--brand-border)] bg-gradient-to-br from-[var(--brand-surface)] to-[var(--brand-surface)] p-4 text-center transition hover:border-[var(--brand-primary)] hover:from-[var(--brand-primary)]/10 hover:to-[var(--brand-surface)]">
                    <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--brand-primary)]/10 text-[var(--brand-primary)] transition group-hover:bg-[var(--brand-primary)] group-hover:text-[var(--brand-surface)]">
                      <FiUploadCloud size={19} />
                    </span>
                    <span className="text-sm font-bold text-[var(--brand-text)]">
                      {uploadingImages ? "Compressing & uploading…" : "Select 5 dress photos"}
                    </span>
                    <span className="mt-1 text-xs text-[var(--brand-muted)]">
                      JPG, PNG or WebP · or upload color-based photos below
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      disabled={uploadingImages}
                      onChange={handleImageUpload}
                      className="sr-only"
                    />
                  </label>

                  {previewImg.length > 0 && (
                    <div className="mt-4 space-y-3">
                      <img
                        src={previewImg[0]}
                        alt="Main dress preview"
                        className="h-52 w-full rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] object-cover"
                      />
                      <div className="grid grid-cols-4 gap-2">
                        {previewImg.slice(1).map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt={`Dress preview ${idx + 2}`}
                            className="h-20 w-full rounded-xl border border-[var(--brand-border)] object-cover"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Color-Based Image Upload */}
                <div className="border-t border-[var(--brand-surface)] pt-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className={labelClass}>Color-Based Dress Images</label>
                      <p className="mt-0.5 text-[11px] text-[var(--brand-muted)]">
                        Add colors and upload specific photos for each color variant
                      </p>
                    </div>
                    <span className="rounded-full bg-[var(--brand-primary)]/10 px-2.5 py-1 text-[10px] font-bold text-[var(--brand-primary-dark)]">
                      {product.selectedColors.length} color{product.selectedColors.length === 1 ? "" : "s"}
                    </span>
                  </div>

                  {/* Quick-add color bar */}
                  <div className="mb-3 flex items-center gap-2">
                    <input
                      type="color"
                      value={selectedColor}
                      onChange={(e) => {
                        setSelectedColor(e.target.value);
                        setInputValue(e.target.value);
                      }}
                      aria-label="Pick color for images"
                      className="h-10 w-11 shrink-0 cursor-pointer rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1"
                    />
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder="Add color (e.g. #7A1F5C or Maroon)"
                      className="min-w-0 flex-1 rounded-xl border border-[var(--brand-border)] px-3 py-2 text-sm text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                    />
                    <button
                      type="button"
                      onClick={() => addColor(inputValue)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--brand-primary-dark)] px-3.5 py-2.5 text-xs font-bold text-[var(--brand-surface)] transition hover:bg-[var(--brand-primary)]"
                    >
                      <FiPlus size={14} /> Add Color
                    </button>
                  </div>

                  {product.selectedColors.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[var(--brand-border)] bg-[var(--brand-surface)]/70 px-4 py-5 text-center text-xs text-[var(--brand-muted)]">
                      Add a color above (or in Section 4) to upload color-specific dress images.
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {product.selectedColors.map((color) => {
                        const imgs = colorImages[color] || [];
                        const isUploadingThisColor = uploadingColor === color;
                        return (
                          <div
                            key={color}
                            className="rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)]/50 p-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="h-5 w-5 shrink-0 rounded-full border border-[var(--brand-border)] shadow-xs"
                                  style={{ backgroundColor: color }}
                                />
                                <span className="text-xs font-extrabold text-[var(--brand-text)]">
                                  {getColorName(color)}
                                </span>
                                <span className="rounded-full bg-[var(--brand-surface)] px-2 py-0.5 text-[10px] font-bold text-[var(--brand-muted)] ring-1 ring-[var(--brand-border)]">
                                  {imgs.length} / 10 photos
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[var(--brand-primary)]/40 bg-[var(--brand-surface)] px-3 py-1.5 text-xs font-bold text-[var(--brand-primary-dark)] shadow-xs transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]">
                                  <FiUploadCloud size={14} />
                                  {isUploadingThisColor ? "Uploading…" : "Upload Photos"}
                                  <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    disabled={isUploadingThisColor}
                                    onChange={(e) => handleColorImageUpload(color, e)}
                                    className="sr-only"
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => removeColor(color)}
                                  aria-label={`Remove ${getColorName(color)}`}
                                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--brand-danger)]/30 bg-[var(--brand-danger)]/10 text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)]"
                                >
                                  <FiX size={13} />
                                </button>
                              </div>
                            </div>

                            {imgs.length > 0 && (
                              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                                {imgs.map((imgUrl, idx) => (
                                  <div key={idx} className="group relative overflow-hidden rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)]">
                                    <img
                                      src={imgUrl}
                                      alt={`${getColorName(color)} dress ${idx + 1}`}
                                      className="h-16 w-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeColorImage(color, idx)}
                                      aria-label={`Remove ${getColorName(color)} image ${idx + 1}`}
                                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--brand-text)]/65 text-[var(--brand-surface)] opacity-90 transition hover:bg-[var(--brand-danger)]"
                                    >
                                      <FiX size={11} />
                                    </button>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="border-t border-[var(--brand-surface)] pt-4">
                  <label className={`${labelClass} mb-2`}>Size Guide Chart</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={uploadingSizeChart}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-xs font-bold text-[var(--brand-text)] transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)] disabled:opacity-60"
                    >
                      <FiUploadCloud size={15} />
                      {uploadingSizeChart ? "Uploading…" : imageUrl ? "Replace Size Chart" : "Upload Size Chart"}
                    </button>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="inline-flex items-center gap-1 rounded-xl border border-[var(--brand-danger)]/30 bg-[var(--brand-danger)]/10 px-3 py-2 text-xs font-bold text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)]"
                      >
                        <FiX size={14} /> Remove
                      </button>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    ref={fileInputRef}
                    onChange={handleSizeChartChange}
                    className="hidden"
                  />
                  {imageUrl && (
                    <img
                      src={imageUrl}
                      alt="Size guide preview"
                      className="mt-3 h-28 w-28 rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] object-cover shadow-xs"
                    />
                  )}
                </div>
              </div>
            </Section>

            <Section
              number="4"
              title="Sizes, Colors & Stock Matrix"
              subtitle="Choose available dress sizes, colors & per-variant stock"
              icon={FiBox}
            >
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label className={`${labelClass} mb-2`}>Select Sizes</label>
                    <div className="flex flex-wrap gap-2">
                      {SIZES.map((size) => {
                        const active = product.selectedSizes.includes(size);
                        return (
                          <button
                            key={size}
                            type="button"
                            onClick={() => toggleSize(size)}
                            className={`rounded-xl border px-3.5 py-2 text-xs font-extrabold transition ${
                              active
                                ? "border-[var(--brand-primary-dark)] bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm"
                                : "border-[var(--brand-border)] bg-[var(--brand-surface)] text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/10 hover:text-[var(--brand-primary-dark)]"
                            }`}
                          >
                            {size}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className={`${labelClass} mb-2`}>Select Colors</label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={selectedColor}
                        onChange={(e) => {
                          setSelectedColor(e.target.value);
                          setInputValue(e.target.value);
                        }}
                        aria-label="Pick dress color"
                        className="h-10 w-11 shrink-0 cursor-pointer rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1"
                      />
                      <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="e.g. #7A1F5C or Maroon"
                        className="min-w-0 flex-1 rounded-xl border border-[var(--brand-border)] px-3 py-2 text-sm text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                      />
                      <button
                        type="button"
                        onClick={() => addColor(inputValue)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[var(--brand-primary-dark)] px-3.5 py-2.5 text-xs font-bold text-[var(--brand-surface)] transition hover:bg-[var(--brand-primary)]"
                      >
                        <FiPlus size={14} /> Add
                      </button>
                    </div>

                    {product.selectedColors.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-2">
                        {product.selectedColors.map((color, idx) => {
                          const photoCount = (colorImages[color] || []).length;
                          return (
                            <span
                              key={idx}
                              className="inline-flex items-center gap-2 rounded-full border border-[var(--brand-border)] px-3 py-1 text-xs font-bold shadow-xs"
                              style={{
                                backgroundColor: color,
                                color: color.toLowerCase() === "white" ? "var(--brand-text)" : "var(--brand-surface)"
                              }}
                            >
                              {getColorName(color)}
                              {photoCount > 0 && (
                                <span className="rounded-full bg-[var(--brand-text)]/20 px-1.5 py-0.5 text-[10px]">
                                  {photoCount}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => removeColor(color)}
                                aria-label={`Remove ${color}`}
                                className="rounded-full bg-[var(--brand-text)]/20 px-1.5 text-[11px] font-bold hover:bg-[var(--brand-text)]/40"
                              >
                                ×
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {product.selectedSizes.length > 0 && product.selectedColors.length > 0 && (
                  <div className="overflow-x-auto rounded-xl border border-[var(--brand-border)]">
                    <table className="w-full min-w-[420px] text-xs">
                      <thead className="bg-gradient-to-r from-[var(--brand-gold-light)] via-[var(--brand-gold)] to-[var(--brand-gold-light)] text-[var(--brand-primary-dark)]">
                        <tr>
                          <th className="px-3.5 py-2.5 text-left font-extrabold uppercase tracking-wider">
                            Size
                          </th>
                          {product.selectedColors.map((color) => (
                            <th
                              key={color}
                              className="px-3.5 py-2.5 text-center font-extrabold uppercase tracking-wider"
                            >
                              {getColorName(color)}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--brand-surface)] bg-[var(--brand-surface)]">
                        {product.selectedSizes.map((size) => (
                          <tr key={size}>
                            <td className="px-3.5 py-2.5 font-extrabold text-[var(--brand-text)]">{size}</td>
                            {product.selectedColors.map((color) => {
                              const key = `${size}-${color}`;
                              return (
                                <td key={key} className="px-3.5 py-2 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="Qty"
                                    className="w-20 rounded-lg border border-[var(--brand-border)] px-2.5 py-1.5 text-center text-xs font-semibold text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                                    value={
                                      product.quantities?.[key] !== undefined &&
                                      product.quantities?.[key] !== ""
                                        ? product.quantities[key]
                                        : ""
                                    }
                                    onChange={(e) =>
                                      handleQuantityChange(
                                        color,
                                        size,
                                        e.target.value === "" ? "" : parseInt(e.target.value, 10)
                                      )
                                    }
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </Section>

            <Section
              number="6"
              title="Wash Care, Shipping & Support"
              subtitle="Delivery timeline, garment care & boutique support info"
              icon={FiTruck}
            >
              <div className="space-y-5">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>Dispatch Time</label>
                    <input
                      type="text"
                      value={dispatchTime}
                      onChange={(e) => setDispatchTime(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Delivery (India)</label>
                    <input
                      type="text"
                      value={deliveryTime}
                      onChange={(e) => setDeliveryTime(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>

                <div>
                  <label className={labelClass}>Exchange Policy</label>
                  <textarea
                    value={exchangePolicy}
                    onChange={(e) => setExchangePolicy(e.target.value)}
                    rows={2}
                    className={inputClass}
                  />
                </div>

                <div>
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <label className={labelClass}>Wash &amp; Care Instructions</label>
                    <button
                      type="button"
                      onClick={() => setWashInstructions((prev) => [...prev, ""])}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[var(--brand-primary)] hover:underline"
                    >
                      <FiPlus size={13} /> Add Instruction
                    </button>
                  </div>
                  <div className="space-y-2">
                    {washInstructions.map((instruction, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input
                          type="text"
                          value={instruction}
                          onChange={(e) => {
                            const val = e.target.value;
                            setWashInstructions((prev) => {
                              const next = [...prev];
                              next[idx] = val;
                              return next;
                            });
                          }}
                          className="w-full rounded-xl border border-[var(--brand-border)] px-3.5 py-2 text-sm text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                          placeholder={`Instruction ${idx + 1}`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setWashInstructions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove instruction"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--brand-danger)]/30 bg-[var(--brand-danger)]/10 text-[var(--brand-danger)] transition hover:bg-[var(--brand-danger)] hover:text-[var(--brand-surface)]"
                        >
                          <FiX size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-[var(--brand-surface)] pt-4">
                  <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[var(--brand-primary)]">
                    Customer Support Details
                  </p>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>Studio / Company</label>
                      <input
                        type="text"
                        value={supportInfo.company || ""}
                        onChange={(e) => handleSupportChange("company", e.target.value)}
                        className={inputClass}
                        placeholder="Company name"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Support Phone</label>
                      <input
                        type="tel"
                        value={supportInfo.phone || ""}
                        onChange={(e) => handleSupportChange("phone", e.target.value)}
                        className={inputClass}
                        placeholder="Phone number"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Support Email</label>
                      <input
                        type="email"
                        value={supportInfo.email || ""}
                        onChange={(e) => handleSupportChange("email", e.target.value)}
                        className={inputClass}
                        placeholder="Email address"
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Studio Address</label>
                      <input
                        type="text"
                        value={supportInfo.address || ""}
                        onChange={(e) => handleSupportChange("address", e.target.value)}
                        className={inputClass}
                        placeholder="Address"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Section>
          </div>
        </div>

        {/* Sticky/Bottom Action Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--brand-border)]/80 bg-[var(--brand-surface)] px-5 py-4 shadow-sm">
          <p className="text-xs font-medium text-[var(--brand-muted)]">
            Fields marked with <span className="font-bold text-[var(--brand-danger)]">*</span> are required to publish this dress.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-surface)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || uploadingImages || Boolean(uploadingColor) || uploadingSizeChart}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-6 py-2.5 text-sm font-extrabold text-[var(--brand-surface)] shadow-md shadow-emerald-900/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <FiSave size={16} />
              {loading ? "Saving…" : isEditMode ? "Update Dress" : "Save Dress"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};

export default AddProducts;
