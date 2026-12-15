import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL
});

export const getPrivateFile = (reference, config) => {
  const apiPath = reference.startsWith("/api/") ? reference.slice(4) : reference;
  return api.get(apiPath, config);
};

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

const authenticationErrors = new Set([
  "Please log in to access the admin dashboard.",
  "Please log in to access your cart or wishlist.",
  "Please log in to continue.",
  "Your session has expired. Please log in again.",
]);

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (
      error.response?.status === 401 &&
      authenticationErrors.has(error.response.data?.message)
    ) {
      window.dispatchEvent(new Event("auth:session-expired"));
    }
    return Promise.reject(error);
  },
);

export default api;