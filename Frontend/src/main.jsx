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
const SuperAdminPanel = React.lazy(() => import("./SuperAdmin/SuperAdminPanel.jsx"));
const SuperDashboard = React.lazy(() => import("./SuperAdmin/SuperDashboard.jsx"));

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
