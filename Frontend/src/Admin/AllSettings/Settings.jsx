import {
  FiArrowRight,
  FiPrinter,
  FiSettings,
  FiBookOpen,
  FiHash,
  FiLayers,
  FiPercent,
  FiTag,
  FiUser,
  FiTruck,
  FiGrid
} from "react-icons/fi";
import { Link } from "react-router-dom";
import { useAuth } from "../../PrivateRouter/AuthContext";

const settingsLinks = [
  {
    title: "Home Page Sections",
    description: "Choose which product sections appear on the homepage and set their display order.",
    path: "/admin/settings/home-sections",
    label: "Configure home sections",
    icon: <FiGrid />
  },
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
    title: "Tax Settings",
    description: "Configure GST status, percentage, and inclusive or exclusive tax calculation for checkout.",
    path: "/admin/settings/tax",
    label: "Configure tax",
    icon: <FiPercent />
  },
  {
    title: "Delivery Charges",
    description: "Set delivery charges, the optional free-delivery minimum, and estimated arrival time.",
    path: "/admin/settings/delivery",
    label: "Configure delivery",
    icon: <FiTruck />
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
    title: "Coupon Management",
    description: "Create and manage discount codes, validity periods, usage limits, and product eligibility.",
    path: "/admin/coupons",
    label: "Manage coupons",
    icon: <FiTag />
  },
  {
    title: "Topbar Offer",
    description: "Create promotions, set discount percentages, and choose which offers appear in the website top bar.",
    path: "/admin/offers",
    label: "Manage topbar offer",
    icon: <FiPercent />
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
      <header className="rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-6 text-[var(--brand-surface)] shadow-lg sm:px-7">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">Studio preferences</p>
        <h1 className="mt-1 text-2xl font-black sm:text-3xl">All Settings</h1>
        <p className="mt-2 max-w-2xl text-sm text-[var(--brand-surface)]/75">
          Access and manage the configuration tools for your Fashion Hub &amp; Dress Studio workspace.
        </p>
      </header>

      <section aria-label="Available settings" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {visibleSettingsLinks.map((setting) => (
          <Link
            key={setting.path}
            to={setting.path}
            className="group rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-[var(--brand-gold)] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2"
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--brand-primary-dark)] text-xl text-[var(--brand-gold-light)]">
              {setting.icon || <FiSettings />}
            </span>
            <h2 className="mt-4 text-base font-extrabold text-[var(--brand-text)]">{setting.title}</h2>
            <p className="mt-2 min-h-10 text-sm leading-relaxed text-[var(--brand-muted)]">{setting.description}</p>
            <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-[var(--brand-primary)] transition-colors group-hover:text-[var(--brand-primary-dark)]">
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
