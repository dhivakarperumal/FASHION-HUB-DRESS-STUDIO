import React from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import { createHashRouter, RouterProvider } from "react-router-dom";
import { AuthProvider } from "./PrivateRouter/AuthContext.jsx";
import { StoreProvider } from "./PrivateRouter/StoreContext.jsx";
import PrivateRoute from "./PrivateRouter/PrivateRouter.jsx";
import { AdminProvider } from "./PrivateRouter/AdminContext.jsx";
import { Toaster } from "react-hot-toast";
import Loader from "./Components/CommenComponents/Loader.jsx";

if ("serviceWorker" in navigator) {
  navigator.serviceWorker.register("/service-worker.js").catch((error) => {
    console.error("Service worker registration failed:", error);
  });
}

const Login = React.lazy(() => import("./Components/Auth/Login.jsx"));
const Register = React.lazy(() => import("./Components/Auth/Register.jsx"));
const Storefront = React.lazy(() => import("./App.jsx"));
const Home = React.lazy(() => import("./Components/Home/Home.jsx"));
const Shop = React.lazy(() => import("./Components/Shop/Shop.jsx"));
const OffersPage = React.lazy(() => import("./Components/Shop/OffersPage.jsx"));
const ProductDetail = React.lazy(() => import("./Components/Shop/ProductDetail.jsx"));
const Checkout = React.lazy(() => import("./Components/Shop/Checkout.jsx"));
const AboutPage = React.lazy(() => import("./Components/Home/AboutPage.jsx"));
const ContactPage = React.lazy(() => import("./Components/Home/ContactPage.jsx"));
const PrivacyPolicy = React.lazy(() => import("./Components/CommenComponents/PrivacyPolicy.jsx"));
const CustomerProfile = React.lazy(() => import("./Components/Account/ProfilePage.jsx"));

// Lazy Load Admin Components
const AdminPanel = React.lazy(() => import("./Admin/AdminPanel.jsx"));
const Dashboard = React.lazy(() => import("./Admin/Dashboard.jsx"));
const AddProducts = React.lazy(() => import("./Admin/Products/AddProducts.jsx"));
const DressCatalog = React.lazy(() => import("./Admin/Products/DressCatalog.jsx"));
const AdminProductDetail = React.lazy(() => import("./Admin/Products/ProductDetail.jsx"));
const StockDetails = React.lazy(() => import("./Admin/Products/StockDetails.jsx"));
const AddStock = React.lazy(() => import("./Admin/Products/AddStock.jsx"));
const Category = React.lazy(() => import("./Admin/Categery/Category.jsx"));
const BannerManagement = React.lazy(() => import("./Admin/Marketing/BannerManagement.jsx"));
const VideoManagement = React.lazy(() => import("./Admin/Marketing/VideoManagement.jsx"));
const Reviews = React.lazy(() => import("./Admin/Reviews/Reviews.jsx"));
const BillingManagement = React.lazy(() => import("./Admin/Billing/BillingManagement.jsx"));
const Profile = React.lazy(() => import("./Admin/AllSettings/Profile.jsx"));
const Settings = React.lazy(() => import("./Admin/AllSettings/Settings.jsx"));
const ReceiptSettings = React.lazy(() => import("./Admin/AllSettings/ReceiptSettings.jsx"));
const CodeSettings = React.lazy(() => import("./Admin/AllSettings/CodeSettings.jsx"));
const TaxSettings = React.lazy(() => import("./Admin/AllSettings/TaxSettings.jsx"));
const DeliverySettings = React.lazy(() => import("./Admin/AllSettings/DeliverySettings.jsx"));
const HomeSectionSettings = React.lazy(() => import("./Admin/AllSettings/HomeSectionSettings.jsx"));
const Orders = React.lazy(() => import("./Admin/Orders/Orders.jsx"));
const OrderDetails = React.lazy(() => import("./Admin/Orders/OrderDetails.jsx"));
const UserManagement = React.lazy(() => import("./Admin/Usermanagement/UserManagement.jsx"));
const UserManagementDetails = React.lazy(() => import("./Admin/Usermanagement/UserManagementDetails.jsx"));
const Users = React.lazy(() => import("./Admin/Usermanagement/Users.jsx"));
const Reports = React.lazy(() => import("./Admin/Report/Reports.jsx"));
const Coupons = React.lazy(() => import("./Admin/Marketing/Coupons.jsx"));
const OffersManagement = React.lazy(() => import("./Admin/Marketing/Offers.jsx"));

const ErrorPage = React.lazy(() => import("./Admin/Pages/ErrorPage.jsx"));

if (window.location.pathname !== "/" && !window.location.hash) {
  window.location.replace(
    `${window.location.origin}/#${window.location.pathname}${window.location.search}`
  );
}

const router = createHashRouter([
  {
    path: "/",
    element: <Storefront />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Home /> },
      { path: "explore", element: <Shop /> },
      { path: "shop", element: <Shop /> },
      { path: "offers", element: <OffersPage /> },
      { path: "product/:id", element: <ProductDetail /> },
      {
        path: "checkout",
        element: (
          <PrivateRoute>
            <Checkout />
          </PrivateRoute>
        ),
      },
      { path: "about", element: <AboutPage /> },
      { path: "contactus", element: <ContactPage /> },
      { path: "privacy-policy", element: <PrivacyPolicy /> },
      {
        path: "profile",
        element: (
          <PrivateRoute>
            <CustomerProfile />
          </PrivateRoute>
        ),
      },
    ],
  },
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },

  {
    path: "/admin",
    element: (
      <PrivateRoute allowedRoles={["admin", "superadmin"]}>
        <AdminProvider>
          <AdminPanel />
        </AdminProvider>
      </PrivateRoute>
    ),
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Dashboard /> },
      { path: "products/all", element: <DressCatalog /> },
      { path: "products/add", element: <AddProducts /> },
      { path: "products/:id", element: <AdminProductDetail /> },
      { path: "products/edit/:id", element: <AddProducts /> },
      { path: "products/stock", element: <StockDetails /> },
      { path: "products/stock/add", element: <AddStock /> },
      { path: "products/category", element: <Category /> },
      { path: "banners", element: <BannerManagement /> },
      { path: "videos", element: <VideoManagement /> },
      { path: "reviews", element: <Reviews /> },
      { path: "billings", element: <BillingManagement /> },
      { path: "orders/shop-create", element: <BillingManagement /> },
      { path: "orders/new", element: <Orders view="new" /> },
      { path: "orders/all", element: <Orders view="all" /> },
      { path: "orders/:id", element: <OrderDetails /> },
      { path: "orders/delivered", element: <Orders view="delivered" /> },
      { path: "orders/cancelled", element: <Orders view="cancelled" /> },
      { path: "tack-orders", element: <Orders view="new" /> },
      { path: "tackAllOrders", element: <Orders view="all" /> },
      { path: "tackAllOrders/:id", element: <Orders view="all" /> },
      { path: "profile", element: <Profile /> },
      { path: "settings", element: <Settings /> },
      { path: "settings/profile", element: <Profile /> },
      { path: "settings/receipt", element: <ReceiptSettings /> },
      { path: "settings/codes", element: <CodeSettings /> },
      { path: "settings/tax", element: <TaxSettings /> },
      { path: "settings/delivery", element: <DeliverySettings /> },
      { path: "settings/home-sections", element: <HomeSectionSettings /> },
      { path: "coupons", element: <Coupons /> },
      { path: "offers", element: <OffersManagement /> },
      { path: "users/management", element: <UserManagement /> },
      { path: "users/management/details", element: <UserManagementDetails /> },
      { path: "users/all", element: <Users /> },
      { path: "users/new", element: <Users /> },
      { path: "reports", element: <Reports /> },
      { path: "catalog", element: <DressCatalog /> },
    ],
  },
]);

createRoot(document.getElementById("root")).render(
  <AuthProvider>
    <StoreProvider>
      <Toaster position="top-left" reverseOrder={false} />
      <React.Suspense fallback={<Loader />}>
        <RouterProvider router={router} />
      </React.Suspense>
    </StoreProvider>
  </AuthProvider>
);
