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
import { useAuth } from "../../PrivateRouter/AuthContext";
import { formatCurrency } from "../../utils/currency";

const SIZES = ["XS", "S", "M", "L", "XL", "XXL"];

const DEFAULT_PRODUCT = {
  name: "",
  gender: "",
  stock: "",
  discountType: "",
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
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-800 shadow-[0_1px_2px_rgba(15,23,42,0.05)] outline-none transition placeholder:font-normal placeholder:text-slate-400 hover:border-slate-300 focus:border-[#008577] focus:ring-4 focus:ring-[#008577]/10";
const labelClass =
  "block text-[11px] font-extrabold uppercase tracking-[0.12em] text-slate-500";

const Section = ({ number, title, subtitle, icon: Icon, children }) => (
  <section className="rounded-[22px] border border-slate-200/80 bg-white shadow-[0_8px_24px_rgba(15,23,42,0.045)] transition-shadow hover:shadow-md">
    <div className="flex items-center justify-between gap-3 rounded-t-[21px] border-b border-slate-100 bg-gradient-to-r from-emerald-50/90 via-white to-amber-50/40 px-5 py-4 sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#064E3B] to-[#0D9488] text-sm font-black text-white shadow-md shadow-emerald-900/15 ring-1 ring-white/80">
          {number || (Icon ? <Icon size={17} /> : <FiBox aria-hidden="true" />)}
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
            {title}
          </h2>
          {subtitle && (
            <p className="truncate text-[11px] font-medium text-slate-500">
              {subtitle}
            </p>
          )}
        </div>
      </div>
      {number && (
        <span className="hidden shrink-0 text-[10px] font-extrabold uppercase tracking-[0.16em] text-slate-400 sm:inline">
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

  const [selectedColor, setSelectedColor] = useState("#194494");
  const [inputValue, setInputValue] = useState("");

  const [mrp, setMrp] = useState("");
  const [sellingPrice, setSellingPrice] = useState("");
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
        setMrp(String(data.mrp || ""));
        setSellingPrice(String(data.sellingPrice || data.finalPrice || ""));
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
      <div className="py-20 text-center text-sm font-semibold text-slate-500">
        Loading dress details…
      </div>
    );
  }

  const mrpNum = Number(mrp) || 0;
  const sellingNum = Number(sellingPrice) || 0;
  const savingsAmount = mrpNum > sellingNum && sellingNum > 0 ? mrpNum - sellingNum : 0;
  const savingsPercent = mrpNum > 0 && savingsAmount > 0 ? Math.round((savingsAmount / mrpNum) * 100) : 0;

  return (
    <div className="space-y-5 pb-12">
      <Toaster position="top-right" />

      {/* Header Banner */}
      <header className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#063f36] via-[#075348] to-[#0b6b5b] px-5 py-5 text-white shadow-[0_16px_36px_rgba(6,63,54,0.2)] sm:px-7 sm:py-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border-[28px] border-white/5"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 right-36 h-48 w-48 rounded-full bg-amber-300/10 blur-2xl"
        />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex min-w-0 items-center gap-4">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="Go back"
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-white transition hover:bg-white/20"
            >
              <FiArrowLeft size={19} />
            </button>
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.2em] text-emerald-200">
                Dress studio catalog
              </p>
              <h1 className="mt-1 text-xl font-black tracking-tight sm:text-2xl">
                {isEditMode ? "Edit Dress" : "Add New Dress"}
              </h1>
              <p className="mt-1 max-w-2xl text-xs leading-relaxed text-white/75 sm:text-sm">
                Configure dress details, size &amp; color stock matrix, fabric specifications, and care guidelines.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white">
              <Shirt size={14} aria-hidden="true" />
              {isEditMode ? "Dress editor" : "New dress listing"}
            </span>
            <span className="rounded-full bg-amber-300/15 px-3 py-2 text-xs font-bold text-amber-100">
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
                    Dress Name <span className="text-red-500">*</span>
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
                    Description <span className="text-red-500">*</span>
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
                      Gender <span className="text-red-500">*</span>
                    </label>
                    <select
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
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Category <span className="text-red-500">*</span>
                    </label>
                    <select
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
                      className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-50`}
                    >
                      <option value="">Select category</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.cname}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className={labelClass}>
                      Subcategory {resolvedSubcategories.length > 0 && <span className="text-red-500">*</span>}
                    </label>
                    <select
                      value={selectedSubcategory}
                      onChange={(e) => setSelectedSubcategory(e.target.value)}
                      disabled={!effectiveCategoryId}
                      required={resolvedSubcategories.length > 0}
                      className={`${inputClass} disabled:cursor-not-allowed disabled:bg-slate-50`}
                    >
                      <option value="">Select subcategory</option>
                      {resolvedSubcategories.map((subcat, idx) => (
                        <option key={idx} value={subcat.id || subcat}>
                          {subcat.name || subcat}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </Section>

            <Section
              number="3"
              title="Pricing, Stock & Rating"
              subtitle="Retail MRP, selling price, discount & inventory count"
              icon={FiTag}
            >
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className={labelClass}>
                      MRP (₹) <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="number"
                      min="1"
                      step="0.01"
                      required
                      value={mrp}
                      onChange={(e) => setMrp(e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 2499"
                    />
                  </div>

                  <div>
                    <label className={labelClass}>Selling Price (₹)</label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={sellingPrice}
                      onChange={(e) => setSellingPrice(e.target.value)}
                      className={inputClass}
                      placeholder="e.g. 1899"
                    />
                  </div>
                </div>

                {sellingNum > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-100 bg-emerald-50/70 px-4 py-2.5 text-xs font-semibold text-emerald-900">
                    <span>
                      Storefront Price: <strong>{formatCurrency(sellingNum)}</strong>
                    </span>
                    {savingsAmount > 0 && (
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 shadow-xs">
                        Save {formatCurrency(savingsAmount)} ({savingsPercent}% off)
                      </span>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className={labelClass}>
                      Total Stock <span className="text-red-500">*</span>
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
                    <label className={labelClass}>Discount Type</label>
                    <select
                      value={product.discountType}
                      onChange={(e) => handleChange("discountType", e.target.value)}
                      className={inputClass}
                    >
                      <option value="">Select discount type</option>
                      {discountTypes.map((dt, idx) => (
                        <option key={idx} value={dt}>
                          {dt}
                        </option>
                      ))}
                    </select>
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

                <div className="border-t border-slate-100 pt-4">
                  <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[#08796B]">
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
                  <label className="group flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-300 bg-gradient-to-br from-slate-50 to-white p-4 text-center transition hover:border-[#008577] hover:from-emerald-50/70 hover:to-white">
                    <span className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 transition group-hover:bg-[#008577] group-hover:text-white">
                      <FiUploadCloud size={19} />
                    </span>
                    <span className="text-sm font-bold text-slate-700">
                      {uploadingImages ? "Compressing & uploading…" : "Select 5 dress photos"}
                    </span>
                    <span className="mt-1 text-xs text-slate-500">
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
                        className="h-52 w-full rounded-2xl border border-slate-200 bg-slate-50 object-cover"
                      />
                      <div className="grid grid-cols-4 gap-2">
                        {previewImg.slice(1).map((img, idx) => (
                          <img
                            key={idx}
                            src={img}
                            alt={`Dress preview ${idx + 2}`}
                            className="h-20 w-full rounded-xl border border-slate-200 object-cover"
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Color-Based Image Upload */}
                <div className="border-t border-slate-100 pt-4">
                  <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <label className={labelClass}>Color-Based Dress Images</label>
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        Add colors and upload specific photos for each color variant
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-bold text-[#064E3B]">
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
                      className="h-10 w-11 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                    />
                    <input
                      type="text"
                      value={inputValue}
                      onChange={(e) => setInputValue(e.target.value)}
                      placeholder="Add color (#194494 or Maroon)"
                      className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#008577]"
                    />
                    <button
                      type="button"
                      onClick={() => addColor(inputValue)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#064E3B] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#008577]"
                    >
                      <FiPlus size={14} /> Add Color
                    </button>
                  </div>

                  {product.selectedColors.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-4 py-5 text-center text-xs text-slate-500">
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
                            className="rounded-2xl border border-slate-200 bg-slate-50/50 p-3.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2.5">
                                <span
                                  className="h-5 w-5 shrink-0 rounded-full border border-slate-300 shadow-xs"
                                  style={{ backgroundColor: color }}
                                />
                                <span className="text-xs font-extrabold text-slate-800">
                                  {getColorName(color)}
                                </span>
                                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-bold text-slate-500 ring-1 ring-slate-200">
                                  {imgs.length} / 10 photos
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-emerald-200 bg-white px-3 py-1.5 text-xs font-bold text-[#064E3B] shadow-xs transition hover:border-[#008577] hover:bg-emerald-50">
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
                                  className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                                >
                                  <FiX size={13} />
                                </button>
                              </div>
                            </div>

                            {imgs.length > 0 && (
                              <div className="mt-3 grid grid-cols-4 gap-2 sm:grid-cols-5">
                                {imgs.map((imgUrl, idx) => (
                                  <div key={idx} className="group relative overflow-hidden rounded-xl border border-slate-200 bg-white">
                                    <img
                                      src={imgUrl}
                                      alt={`${getColorName(color)} dress ${idx + 1}`}
                                      className="h-16 w-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => removeColorImage(color, idx)}
                                      aria-label={`Remove ${getColorName(color)} image ${idx + 1}`}
                                      className="absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/65 text-white opacity-90 transition hover:bg-rose-600"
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

                <div className="border-t border-slate-100 pt-4">
                  <label className={`${labelClass} mb-2`}>Size Guide Chart</label>
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={uploadingSizeChart}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-bold text-slate-700 transition hover:border-[#008577] hover:bg-emerald-50 hover:text-[#008577] disabled:opacity-60"
                    >
                      <FiUploadCloud size={15} />
                      {uploadingSizeChart ? "Uploading…" : imageUrl ? "Replace Size Chart" : "Upload Size Chart"}
                    </button>
                    {imageUrl && (
                      <button
                        type="button"
                        onClick={() => setImageUrl("")}
                        className="inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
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
                      className="mt-3 h-28 w-28 rounded-xl border border-slate-200 bg-white object-cover shadow-xs"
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
                                ? "border-[#064E3B] bg-[#064E3B] text-white shadow-sm"
                                : "border-slate-200 bg-white text-slate-700 hover:border-emerald-300 hover:bg-emerald-50"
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
                        className="h-10 w-11 shrink-0 cursor-pointer rounded-xl border border-slate-200 bg-white p-1"
                      />
                      <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        placeholder="#194494 or Maroon"
                        className="min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 outline-none focus:border-[#008577]"
                      />
                      <button
                        type="button"
                        onClick={() => addColor(inputValue)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#064E3B] px-3.5 py-2.5 text-xs font-bold text-white transition hover:bg-[#008577]"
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
                              className="inline-flex items-center gap-2 rounded-full border border-slate-200 px-3 py-1 text-xs font-bold shadow-xs"
                              style={{
                                backgroundColor: color,
                                color: color.toLowerCase() === "white" ? "#000" : "#fff"
                              }}
                            >
                              {getColorName(color)}
                              {photoCount > 0 && (
                                <span className="rounded-full bg-black/20 px-1.5 py-0.5 text-[10px]">
                                  {photoCount}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={() => removeColor(color)}
                                aria-label={`Remove ${color}`}
                                className="rounded-full bg-black/20 px-1.5 text-[11px] font-bold hover:bg-black/40"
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
                  <div className="overflow-x-auto rounded-xl border border-slate-200">
                    <table className="w-full min-w-[420px] text-xs">
                      <thead className="bg-emerald-50 text-[#064E3B]">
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
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {product.selectedSizes.map((size) => (
                          <tr key={size}>
                            <td className="px-3.5 py-2.5 font-extrabold text-slate-800">{size}</td>
                            {product.selectedColors.map((color) => {
                              const key = `${size}-${color}`;
                              return (
                                <td key={key} className="px-3.5 py-2 text-center">
                                  <input
                                    type="number"
                                    min="0"
                                    placeholder="Qty"
                                    className="w-20 rounded-lg border border-slate-300 px-2.5 py-1.5 text-center text-xs font-semibold text-slate-800 outline-none focus:border-[#008577]"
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
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#08796B] hover:underline"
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
                          className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 outline-none focus:border-[#008577]"
                          placeholder={`Instruction ${idx + 1}`}
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setWashInstructions((prev) => prev.filter((_, i) => i !== idx))
                          }
                          aria-label="Remove instruction"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600 transition hover:bg-rose-100"
                        >
                          <FiX size={15} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-4">
                  <p className="mb-3 text-xs font-extrabold uppercase tracking-[0.14em] text-[#08796B]">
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-5 py-4 shadow-sm">
          <p className="text-xs font-medium text-slate-500">
            Fields marked with <span className="font-bold text-red-500">*</span> are required to publish this dress.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => navigate("/admin/products/all")}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || uploadingImages || Boolean(uploadingColor) || uploadingSizeChart}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#064E3B] to-[#0D9488] px-6 py-2.5 text-sm font-extrabold text-white shadow-md shadow-emerald-900/15 transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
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
