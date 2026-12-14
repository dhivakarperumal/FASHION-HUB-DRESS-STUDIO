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


// Lazy Load Admin Components
const AdminPanel = React.lazy(() => import("./Admin/AdminPanel.jsx"));
const Dashboard = React.lazy(() => import("./Admin/Dashboard.jsx"));
<<<<<<< Updated upstream
const SuperAdminPanel = React.lazy(() => import("./SuperAdmin/SuperAdminPanel.jsx"));
const SuperDashboard = React.lazy(() => import("./SuperAdmin/SuperDashboard.jsx"));
=======
const AddProducts = React.lazy(() => import("./Admin/Products/AddProducts.jsx"));
const DressCatalog = React.lazy(() => import("./Admin/Products/DressCatalog.jsx"));
const StockDetails = React.lazy(() => import("./Admin/Pages/StockDetails.jsx"));
const AddStock = React.lazy(() => import("./Admin/Products/AddStock.jsx"));
const Category = React.lazy(() => import("./Admin/Categery/Category.jsx"));
const BannerManagement = React.lazy(() => import("./Admin/Marketing/BannerManagement.jsx"));
const VideoManagement = React.lazy(() => import("./Admin/Marketing/VideoManagement.jsx"));

>>>>>>> Stashed changes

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
      
    ],
  },
  { path: "/login", element: <Login /> },
  { path: "/register", element: <Register /> },

   {
    path: "/superadmin",
    element: (
      <PrivateRoute allowedRoles={["superadmin"]}>
        <AdminProvider>
          <SuperAdminPanel />
        </AdminProvider>
      </PrivateRoute>
    ),
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <SuperDashboard /> },

    ],
  },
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
<<<<<<< Updated upstream
      
=======
      { path: "products/all", element: <DressCatalog /> },
      { path: "products/add", element: <AddProducts /> },
      { path: "products/edit/:id", element: <AddProducts /> },
      { path: "products/stock", element: <StockDetails /> },
      { path: "products/stock/add", element: <AddStock /> },
      { path: "products/category", element: <Category /> },
      { path: "banners", element: <BannerManagement /> },
      { path: "videos", element: <VideoManagement /> },
>>>>>>> Stashed changes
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
