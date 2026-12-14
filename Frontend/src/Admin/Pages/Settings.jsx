import {
  FiArrowRight,
  FiPrinter,
  FiSettings,
  FiBookOpen,
  FiHash,
  FiLayers,
  FiTag,
  FiUser
} from "react-icons/fi";
import { Link } from "react-router-dom";
import { useAuth } from "../../PrivateRouter/AuthContext";

const settingsLinks = [
  {
    title: "Receipt Settings",
    description: "Configure the studio logo, shop name, contact information, address, and footer printed on bills.",
    path: "/admin/settings/receipt",
    label: "Configure receipt",
    icon: <FiPrinter />
  },
  {
    title: "Code Generation",
    description: "Customize the boutique prefix, record type codes, separators, and sequence length used for new records.",
    path: "/admin/settings/codes",
    label: "Configure codes",
    icon: <FiHash />
  },
  {
    title: "Dress Catalog",
    description: "Browse, filter, and manage your complete dress collection across sizes, colors, and stock levels.",
    path: "/admin/products/all",
    label: "Open dress catalog",
    icon: <FiBookOpen />
  },
  {
    title: "Categories & Collections",
    description: "Organize dress categories, subcategories, and storefront collection imagery.",
    path: "/admin/products/category",
    label: "Manage categories",
    icon: <FiLayers />
  },
  {
    title: "Offers & Banners",
    description: "Manage hero banners and promotional offer visuals displayed on the storefront.",
    path: "/admin/banners",
    label: "Manage banners",
    icon: <FiTag />
  },
  {
    title: "Profile & Security",
    description: "Update your personal details, profile photo, password, and notification preferences.",
    path: "/admin/profile",
    label: "Open profile",
    icon: <FiUser />
  }
];

const Settings = () => {
  const { user } = useAuth();
  const visibleSettingsLinks = ["admin", "superadmin"].includes(String(user?.role || "").toLowerCase())
    ? settingsLinks
    : settingsLinks.filter((setting) => setting.path !== "/admin/settings/codes");

  return (
    <main className="space-y-6">
      <header className="rounded-2xl bg-gradient-to-r from-[#003B3B] via-[#00594f] to-[#087568] px-5 py-6 text-white shadow-lg sm:px-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-emerald-200">Studio preferences</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">All Settings</h1>
        <p className="mt-2 max-w-2xl text-sm text-white/75">
          Access and manage the configuration tools for your Fashion Hub &amp; Dress Studio workspace.
        </p>
      </header>

      <section aria-label="Available settings" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleSettingsLinks.map((setting) => (
          <Link
            key={setting.path}
            to={setting.path}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-emerald-300 hover:shadow-md"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-xl text-[#00695C]">
              {setting.icon || <FiSettings />}
            </span>
            <h2 className="mt-4 text-base font-extrabold text-slate-900">{setting.title}</h2>
            <p className="mt-2 min-h-10 text-sm leading-relaxed text-slate-500">{setting.description}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[#00695C]">
              {setting.label}
              <FiArrowRight className="transition-transform group-hover:translate-x-1" />
            </span>
          </Link>
        ))}
      </section>
    </main>
  );
};

export default Settings;
