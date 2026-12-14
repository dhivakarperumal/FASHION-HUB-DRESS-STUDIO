import api from "../../api";

export const DEFAULT_RECEIPT_SETTINGS = {
  shopName: "Fashion Hub & Dress Studio",
  logoUrl: "/Images/logo.png",
  address: "145, Park Road, Erode - 638003, Tamil Nadu, India",
  gstNumber: "",
  phone: "",
  email: "",
  footerMessage: "Thank you for shopping with Fashion Hub & Dress Studio. We look forward to styling you again!"
};

export async function getReceiptSettings() {
  try {
    const response = await api.get("/receipt-settings");
    if (!response.data || typeof response.data !== "object" || Array.isArray(response.data)) {
      return { ...DEFAULT_RECEIPT_SETTINGS };
    }
    return { ...DEFAULT_RECEIPT_SETTINGS, ...response.data };
  } catch (error) {
    if (error.response?.status === 404) {
      return { ...DEFAULT_RECEIPT_SETTINGS };
    }
    throw error;
  }
}

export async function saveReceiptSettings(settings) {
  const response = await api.put("/receipt-settings", settings);
  if (!response.data || typeof response.data !== "object" || Array.isArray(response.data)) {
    throw new Error("The server returned invalid receipt settings.");
  }
  return { ...DEFAULT_RECEIPT_SETTINGS, ...response.data };
}
