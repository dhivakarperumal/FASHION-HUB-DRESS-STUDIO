import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileText,
  LayoutGrid,
  List,
  Lock,
  Mail,
  Pencil,
  Phone,
  Plus,
  Search,
  ShoppingBag,
  Trash2,
  UserPlus,
  UserRound,
  X,
  UsersRound
} from "lucide-react";
import api from "../../api.js";
import { toast } from "react-hot-toast";
import CustomSelect from "../../Components/CustomSelect.jsx";
import { useAuth } from "../../PrivateRouter/AuthContext.jsx";
import DateRangeFilter from "../Components/DateRangeFilter.jsx";
import { resolveDatePreset } from "../Components/dateRange.js";
import { AdminSkeletonBlock } from "../Components/AdminSkeletons";

const CATEGORIES = [
  { key: "users", label: "Registered Users", icon: UsersRound },
  { key: "orders", label: "Take Order Customers", icon: ShoppingBag },
  { key: "bills", label: "Billing Customers", icon: FileText }
];

const ALL_CUSTOMERS = { key: "all", label: "All Customers", icon: UsersRound };
const EMPTY_LISTS = { users: [], orders: [], bills: [] };
const PAGE_SIZE = 8;
const EMPTY_USER_FORM = {
  username: "",
  name: "",
  email: "",
  phone: "",
  password: "",
  role: "",
  status: "Active",
};
const CATEGORY_CARD_STYLES = {
  all: {
    gradient: "linear-gradient(135deg, #7A1F5C 0%, #52113C 55%, #340825 100%)",
    glowColor: "#F472B6",
    accentColor: "#F9A8D4",
    borderColor: "rgba(249, 168, 212, 0.28)"
  },
  users: {
    gradient: "linear-gradient(135deg, #047857 0%, #065F46 55%, #023B2B 100%)",
    glowColor: "#34D399",
    accentColor: "#6EE7B7",
    borderColor: "rgba(110, 231, 183, 0.28)"
  },
  orders: {
    gradient: "linear-gradient(135deg, #0F766E 0%, #115E59 55%, #083B38 100%)",
    glowColor: "#2DD4BF",
    accentColor: "#5EEAD4",
    borderColor: "rgba(94, 234, 212, 0.28)"
  },
  bills: {
    gradient: "linear-gradient(135deg, #B45309 0%, #854D0E 55%, #4A2804 100%)",
    glowColor: "#FBBF24",
    accentColor: "#FDE68A",
    borderColor: "rgba(253, 230, 138, 0.30)"
  }
};

function getIdentityKeys(customer) {
  const phone = String(customer.phone || "").replace(/\D/g, "");
  const normalizedPhone = phone.length === 12 && phone.startsWith("91")
    ? phone.slice(2)
    : phone.length === 11 && phone.startsWith("0")
      ? phone.slice(1)
      : phone;
  const email = String(customer.email || "").trim().toLowerCase();
  return [
    normalizedPhone ? `phone:${normalizedPhone}` : "",
    email ? `email:${email}` : ""
  ].filter(Boolean);
}

function getUniqueCustomers(lists) {
  const groups = new Map();
  const identityIndex = new Map();
  let unmatchedIndex = 0;

  Object.entries(lists).forEach(([source, records]) => {
    records.forEach((record) => {
      const identityKeys = getIdentityKeys(record);
      const group = identityKeys
        .map((key) => identityIndex.get(key))
        .find(Boolean);
      const groupId = group?.id || identityKeys[0] || `unmatched:${source}:${unmatchedIndex++}`;
      const customer = group || {
        id: groupId,
        name: "",
        phone: "",
        email: "",
        date: "",
        sources: {}
      };

      if (!group) groups.set(groupId, customer);
      if (!customer.name || customer.name === "Customer" || customer.name === "Guest Customer") {
        customer.name = record.name || customer.name;
      }
      customer.phone ||= record.phone;
      customer.email ||= record.email;
      if (record.date && (!customer.date || new Date(record.date) > new Date(customer.date))) {
        customer.date = record.date;
      }

      const sourceRecords = customer.sources[source] || (customer.sources[source] = {
        count: 0,
        status: [],
        records: [],
        orders: [],
        bills: [],
        users: [],
        userAudit: [],
        totalAmount: 0,
        paidAmount: 0,
        balanceDue: 0,
        completedCount: 0,
        paidCount: 0,
        to: source === "bills" ? "/admin/billings" : record.to
      });
      sourceRecords.count += 1;
      if (record.status && !sourceRecords.status.includes(record.status)) {
        sourceRecords.status.push(record.status);
      }
      if (record.record) sourceRecords.records.push(record.record);
      if (source === "users") {
        sourceRecords.users.push(record.user);
        sourceRecords.userAudit.push({
          record: record.record,
          createdBy: record.createdBy,
          updatedBy: record.updatedBy
        });
      }
      if (source === "orders") {
        sourceRecords.orders.push({
          id: record.id,
          record: record.record,
          status: record.status,
          date: record.date,
          totalAmount: record.totalAmount,
          paidAmount: record.paidAmount,
          balanceDue: record.balanceDue,
          to: record.to
        });
      }
      if (source === "bills") {
        sourceRecords.bills.push({
          id: record.billId,
          record: record.record,
          status: record.status,
          date: record.date,
          totalAmount: record.totalAmount,
          paidAmount: record.paidAmount,
          balanceDue: record.balanceDue,
          paymentType: record.paymentType,
          customerPhone: record.phone,
          customerEmail: record.email,
          to: record.to
        });
      }
      if (source === "orders" || source === "bills") {
        sourceRecords.totalAmount += Number(record.totalAmount) || 0;
        sourceRecords.paidAmount += Number(record.paidAmount) || 0;
        sourceRecords.balanceDue += Number(record.balanceDue) || 0;
        if (record.isCompleted) sourceRecords.completedCount += 1;
        if (record.isPaid) sourceRecords.paidCount += 1;
      }

      identityKeys.forEach((key) => identityIndex.set(key, customer));
    });
  });

  return [...groups.values()];
}

function belongsToCategory(customer, category) {
  return Boolean(customer.sources[category]);
}

function getRecords(data, label) {
  const records = Array.isArray(data)
    ? data
    : label === "Registered users" && Array.isArray(data?.users)
      ? data.users
      : label === "Registered users" && Array.isArray(data?.data)
        ? data.data
        : null;

  if (!records) throw new Error(`The server returned an invalid ${label.toLowerCase()} list.`);
  return records;
}

function parseObject(value, label) {
  const parsed = typeof value === "string" ? JSON.parse(value) : value;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new TypeError(`${label} contains invalid customer details.`);
  }
  return parsed;
}

function parseCustomers(value) {
  const customers = typeof value === "string" ? JSON.parse(value) : value;
  if (customers == null || customers === "") return [];
  if (!Array.isArray(customers)) throw new TypeError("A bill contains an invalid customers list.");
  return customers;
}

function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN");
}

function normalizeUsers(data) {
  return getRecords(data, "Registered users").map((user) => ({
    id: user.id ?? user.user_id,
    name: user.name || user.username || "Customer",
    phone: user.phone || "",
    email: user.email || "",
    record: `User #${user.id ?? user.user_id ?? "—"}`,
    status: String(user.status || "Active").toLowerCase() === "inactive" ? "Inactive" : "Active",
    date: user.created_at,
    createdBy: user.created_by || "",
    updatedBy: user.updated_by || "",
    user: {
      id: user.id,
      username: user.username || user.name || "",
      name: user.name || user.username || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "user",
      status: String(user.status || "Active").toLowerCase() === "inactive" ? "Inactive" : "Active",
      created_at: user.created_at,
    },
    to: "/admin/users/all"
  }));
}

function normalizeOrders(data) {
  return getRecords(data, "Take orders").map((order) => {
    const customer = parseObject(order.customer, `Take order ${order.order_no || `#${order.id}`}`);
    const totalAmount = Math.max(0, Number(order.total_amount) || 0);
    const hasBalanceDue = order.balance_due != null && order.balance_due !== "" && Number.isFinite(Number(order.balance_due));
    const hasPaidAmount = order.paid_amount != null && order.paid_amount !== "" && Number.isFinite(Number(order.paid_amount));
    const hasAdvanceAmount = order.advance_amount != null && order.advance_amount !== "" && Number.isFinite(Number(order.advance_amount));
    const paidAmount = hasPaidAmount
      ? Math.max(0, Number(order.paid_amount))
      : hasAdvanceAmount
        ? Math.max(0, Number(order.advance_amount))
        : hasBalanceDue
          ? Math.max(0, totalAmount - Number(order.balance_due))
          : 0;
    const balanceDue = hasBalanceDue
      ? Math.max(0, Number(order.balance_due))
      : Math.max(0, totalAmount - paidAmount);
    const status = order.order_status === "Bill Completed"
      ? "Completed"
      : order.order_status || "Order Placed";
    return {
      id: order.id,
      name: customer.name || "Customer",
      phone: customer.phone || "",
      email: customer.email || "",
      record: order.order_no || `Order #${order.id ?? "—"}`,
      status,
      totalAmount,
      paidAmount,
      balanceDue,
      isCompleted: status === "Completed",
      date: order.created_at,
      to: order.id ? `/admin/tackAllOrders/${order.id}` : "/admin/tackAllOrders"
    };
  });
}

function normalizeBills(data) {
  return getRecords(data, "Billing").flatMap((bill) => {
    const customers = parseCustomers(bill.customers);
    const billCustomers = customers.length ? customers : [{ name: "Guest Customer" }];
    const totalAmount = Math.max(0, Number(bill.total_amount) || 0);
    const paidAmount = Math.max(0, Math.min(Number(bill.paid_amount) || 0, totalAmount));
    const balanceDue = Math.max(0, totalAmount - paidAmount);
    const paymentStatus = bill.payment_status
      || (balanceDue <= 0 ? "Paid" : paidAmount > 0 ? "Partially Paid" : "Unpaid");

    return billCustomers.map((customer, index) => ({
      id: `${bill.id ?? bill.invoice_no ?? "bill"}-${index}`,
      billId: bill.id,
      name: customer.name || "Customer",
      phone: customer.phone || "",
      email: customer.email || "",
      record: bill.invoice_no || `Bill #${bill.id ?? "—"}`,
      status: paymentStatus,
      totalAmount,
      paidAmount,
      balanceDue,
      isPaid: balanceDue <= 0,
      paymentType: bill.payment_type === "EXCHANGE_GOLD" ? "Exchange Gold" : "Full Payment",
      date: bill.created_at,
      to: bill.id
        ? `/admin/billings?billId=${encodeURIComponent(String(bill.id))}`
        : "/admin/billings"
    }));
  });
}

const LIST_LOADERS = [
  ["users", "/auth/users", normalizeUsers, "Registered users"],
  ["orders", "/tack-orders", normalizeOrders, "Take orders"],
  ["bills", "/billings", normalizeBills, "Billing"]
];

export default function UserManagement() {
  const { user: authUser } = useAuth();
  const canAssignAdminRole = String(authUser?.role || "").toLowerCase() === "superadmin";
  const [lists, setLists] = useState(EMPTY_LISTS);
  const [errors, setErrors] = useState({});
  const [dateRange, setDateRange] = useState(() => resolveDatePreset("all"));
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [viewingCustomer, setViewingCustomer] = useState(null);
  const [userFormOpen, setUserFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState(EMPTY_USER_FORM);
  const [showPassword, setShowPassword] = useState(false);
  const [savingUser, setSavingUser] = useState(false);

  const loadCustomers = useCallback(async () => {
    await Promise.all(LIST_LOADERS.map(async ([key, path, normalize, label]) => {
      try {
        const { data } = await api.get(path, {
          params: {
            startDate: dateRange.startDate,
            endDate: dateRange.endDate,
            ...(key === "users"
              ? { excludeLoanCustomers: true, includeCurrentAdmin: true }
              : {})
          }
        });
        const records = normalize(data);
        setLists((current) => ({ ...current, [key]: records }));
        setErrors((current) => {
          if (!current[key]) return current;
          const next = { ...current };
          delete next[key];
          return next;
        });
      } catch (error) {
        console.error(`Failed to load ${label.toLowerCase()}:`, error);
        setErrors((current) => ({
          ...current,
          [key]: error.response?.data?.message || error.message || `Could not load ${label.toLowerCase()}.`
        }));
      }
    }));

    setLoading(false);
  }, [dateRange]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const openAddUser = () => {
    setEditingUser(null);
    setUserForm({
      ...EMPTY_USER_FORM,
      role: canAssignAdminRole ? "" : "user",
    });
    setShowPassword(false);
    setUserFormOpen(true);
  };

  const openEditUser = (user) => {
    if (!user?.id) return;
    setEditingUser(user);
    setUserForm({
      username: user.username || user.name || "",
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      password: "",
      role: user.role || "user",
      status: user.status || "Active",
    });
    setShowPassword(false);
    setViewingCustomer(null);
    setUserFormOpen(true);
  };

  useEffect(() => {
    if (!userFormOpen && !viewingCustomer) return undefined;
    const handleKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (userFormOpen && !savingUser) setUserFormOpen(false);
      else if (viewingCustomer) setViewingCustomer(null);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [savingUser, userFormOpen, viewingCustomer]);

  const handleSaveUser = async (event) => {
    event.preventDefault();
    if (savingUser) return;
    const username = userForm.username.trim();
    const email = userForm.email.trim();
    if (
      username.length < 2 ||
      !email ||
      !userForm.role ||
      (!editingUser && userForm.password.length < 8)
    ) {
      toast.error(editingUser
        ? "Enter a username, valid email address, and role."
        : "Enter a username, email, role, and password with at least 8 characters.");
      return;
    }

    setSavingUser(true);
    try {
      const payload = {
        username,
        name: userForm.name.trim() || username,
        email,
        phone: userForm.phone.trim(),
        ...(canAssignAdminRole ? { role: userForm.role } : {}),
        ...(editingUser
          ? { status: userForm.status.toLowerCase() }
          : { password: userForm.password, ...(!canAssignAdminRole ? { role: "user" } : {}) }),
      };
      if (editingUser) {
        await api.put(`/auth/users/${editingUser.id}`, payload);
        toast.success("User updated.");
      } else {
        await api.post("/auth/users", payload);
        toast.success("User added.");
      }
      setUserFormOpen(false);
      setLoading(true);
      await loadCustomers();
    } catch (error) {
      console.error("Could not save managed user:", error);
      toast.error(error.response?.data?.message || "Could not save this user.");
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (user) => {
    if (!user?.id || loading) return;
    if (!window.confirm(`Delete ${user.name || user.username} permanently? This cannot be undone.`)) return;
    try {
      await api.delete(`/auth/users/${user.id}`);
      toast.success("User deleted.");
      setViewingCustomer(null);
      setLoading(true);
      await loadCustomers();
    } catch (error) {
      console.error("Could not delete managed user:", error);
      toast.error(error.response?.data?.message || "Could not delete this user.");
    }
  };

  const uniqueCustomers = useMemo(() => getUniqueCustomers(lists), [lists]);
  const currentCategory = activeCategory === "all"
    ? ALL_CUSTOMERS
    : CATEGORIES.find((category) => category.key === activeCategory) || ALL_CUSTOMERS;
  const statusOptions = useMemo(() => [...new Set(uniqueCustomers.flatMap((customer) =>
    Object.values(customer.sources).flatMap((source) => source.status)
  ))].sort((a, b) => a.localeCompare(b)), [uniqueCustomers]);
  const filteredCustomers = useMemo(() => {
    const query = search.trim().toLowerCase();
    return uniqueCustomers.filter((customer) => {
      const matchesCategory = activeCategory === "all" || belongsToCategory(customer, activeCategory);
      const hasStatus = statusFilter === "all" || Object.values(customer.sources)
        .some((source) => source.status.includes(statusFilter));
      const matchesSearch = !query || [
        customer.name,
        customer.phone,
        customer.email,
        ...Object.entries(customer.sources).flatMap(([source, details]) => [
          CATEGORIES.find((category) => category.key === source)?.label,
          ...details.status
        ])
      ].some((value) => String(value || "").toLowerCase().includes(query));
      return matchesCategory && hasStatus && matchesSearch;
    });
  }, [activeCategory, search, statusFilter, uniqueCustomers]);
  const totalPages = Math.ceil(filteredCustomers.length / PAGE_SIZE);
  const safePage = Math.min(currentPage, Math.max(totalPages, 1));
  const visibleCustomers = filteredCustomers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const customerCount = (key) => uniqueCustomers.filter((customer) => belongsToCategory(customer, key)).length;

  return (
    <section className="min-h-full space-y-5 bg-[var(--brand-surface)]/70 p-2 sm:p-2">
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
        {[ALL_CUSTOMERS, ...CATEGORIES].map((category) => {
          const Icon = category.icon;
          const style = CATEGORY_CARD_STYLES[category.key];
          const count = loading && uniqueCustomers.length === 0
            ? "—"
            : category.key === "all" ? uniqueCustomers.length : customerCount(category.key);
          const note = category.key === "all"
            ? "Unique customers across all sources"
            : `Customers with ${category.label.toLowerCase()}`;
          return (
            <button
              key={category.key}
              type="button"
              onClick={() => {
                setActiveCategory(category.key);
                setSearch("");
                setCurrentPage(1);
              }}
              aria-pressed={activeCategory === category.key}
              style={{ background: style.gradient, borderColor: style.borderColor, color: "#fff" }}
              className={`group relative flex min-h-[188px] min-w-0 w-full flex-col justify-between overflow-hidden rounded-[22px] border p-4 text-left text-white shadow-[0_14px_30px_rgba(var(--brand-text-rgb),0.16)] transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_22px_42px_rgba(var(--brand-text-rgb),0.26)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-gold-light)] sm:p-5 ${
                activeCategory === category.key ? "ring-2 ring-[var(--brand-gold-light)]" : ""
              }`}
            >
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-6 top-0 h-px bg-gradient-to-r from-transparent via-white/55 to-transparent" />
              <span
                aria-hidden="true"
                style={{ background: `radial-gradient(circle, ${style.glowColor} 0%, transparent 70%)` }}
                className="pointer-events-none absolute -right-10 -top-10 h-36 w-36 opacity-35 blur-2xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-55"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-3 -right-2 text-[74px] leading-none text-white/[0.08] transition-transform duration-500 group-hover:scale-110"
              >
                <Icon size={74} aria-hidden="true" />
              </div>

              <div className="relative z-10 flex min-w-0 w-full items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-white/25 bg-white/[0.15] text-lg text-white shadow-inner shadow-white/15 backdrop-blur-md transition-transform duration-300 group-hover:scale-105">
                    <Icon size={21} aria-hidden="true" />
                  </span>
                  <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.13em] text-white/90">{category.label}</p>
                </div>
                <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/[0.12] text-sm text-white/90 backdrop-blur-sm transition-all group-hover:translate-x-0.5 group-hover:bg-white/25">›</span>
              </div>

              <div className="relative z-10 mt-5 min-w-0 w-full">
                <p className="truncate text-[32px] font-black leading-none tracking-tight text-white tabular-nums drop-shadow-sm">
                  {loading && uniqueCustomers.length === 0
                    ? <AdminSkeletonBlock className="h-8 w-28 bg-white/25" />
                    : count}
                </p>
                <div className="mt-3 inline-flex max-w-full items-center gap-1.5 rounded-full border border-white/15 bg-black/25 px-2.5 py-1 text-[10px] font-bold text-white/95 backdrop-blur-sm">
                  <span
                    style={{ backgroundColor: style.accentColor }}
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${loading ? "" : "animate-pulse"}`}
                  />
                  <span className="truncate text-white">{note}</span>
                </div>
              </div>

              <div className="relative z-10 mt-4 flex w-full items-center justify-between border-t border-white/15 pt-2.5 text-[10px] font-medium text-white/75">
                <span>{activeCategory === category.key ? "Currently selected" : "Filter customer list"}</span>
                <span style={{ color: style.accentColor }} className="font-bold opacity-100 transition-opacity">View →</span>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-2 shadow-sm xl:flex-row xl:flex-nowrap xl:items-end">
        <label className="relative min-w-[180px] w-full xl:w-[280px] xl:flex-none">
          <Search size={17} aria-hidden="true" className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
          <input
            type="search"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setCurrentPage(1);
            }}
            placeholder={`Search ${currentCategory.label.toLowerCase()}...`}
            aria-label={`Search ${currentCategory.label.toLowerCase()}`}
            className="h-11 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] pl-10 pr-3 text-sm outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
          />
        </label>
        <div className="grid gap-2 sm:grid-cols-2 xl:ml-auto xl:flex xl:flex-nowrap">
          <label>
            <span className="sr-only">Filter by status</span>
            <CustomSelect
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by status"
              className="h-12 min-h-12 w-full min-w-[165px] px-4 py-0 text-sm font-semibold text-[var(--brand-text)] shadow-sm"
            >
              <option value="all">All Statuses</option>
              {statusOptions.map((status) => <option key={status} value={status}>{status}</option>)}
            </CustomSelect>
          </label>
          <DateRangeFilter
            initialValue={dateRange}
            onApply={(range) => {
              setDateRange(range);
              setCurrentPage(1);
            }}
            compact
            className="w-full xl:w-auto"
            controlClassName="h-12 min-h-12"
          />
        </div>
        <div className="flex items-center justify-between gap-2 xl:justify-end">
          <button
            type="button"
            onClick={openAddUser}
            className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--brand-primary-dark)] px-4 text-sm font-bold text-[var(--brand-surface)] shadow-sm transition hover:bg-[var(--brand-primary)]"
          >
            <Plus size={16} aria-hidden="true" /> Add User
          </button>
          <div className="flex h-12 shrink-0 items-center rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1" role="group" aria-label="Customer view options">
            <button
              type="button"
              onClick={() => setViewMode("table")}
              aria-label="Show customers in table view"
              aria-pressed={viewMode === "table"}
              title="Table view"
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${viewMode === "table" ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)]"}`}
            >
              <List size={18} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode("cards")}
              aria-label="Show customers in card view"
              aria-pressed={viewMode === "cards"}
              title="Card view"
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition ${viewMode === "cards" ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-muted)] hover:bg-[var(--brand-surface)]"}`}
            >
              <LayoutGrid size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <section className="overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-sm">
        {errors[activeCategory] && (
          <div role="alert" className="m-4 rounded-xl border border-[var(--brand-danger)] bg-[var(--brand-danger)] px-4 py-3 text-sm text-[var(--brand-danger)]">
            Could not load {currentCategory.label.toLowerCase()}: {errors[activeCategory]}
          </div>
        )}

        {viewMode === "table" ? (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[800px] text-left text-sm">
              <thead className="bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary)] to-[var(--brand-primary)] text-[11px] font-extrabold uppercase tracking-[0.14em] text-[var(--brand-surface)]">
                <tr>
                  <th className="rounded-tl-xl border-b border-[var(--brand-surface)]/15 px-4 py-4">S No</th>
                  <th className="border-b border-[var(--brand-surface)]/15 px-4 py-4">Customer</th>
                  <th className="border-b border-[var(--brand-surface)]/15 px-4 py-4">Contact</th>
                  <th className="border-b border-[var(--brand-surface)]/15 px-4 py-4">Latest Activity</th>
                  <th className="rounded-tr-xl border-b border-[var(--brand-surface)]/15 px-4 py-4 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-surface)]">
                {loading ? Array.from({ length: 6 }, (_, index) => (
                  <tr key={`customer-skeleton-${index}`} aria-hidden="true">
                    <td className="px-5 py-4"><AdminSkeletonBlock className="h-3 w-6" /></td>
                    <td className="px-5 py-4"><AdminSkeletonBlock className="h-4 w-40" /><AdminSkeletonBlock className="mt-2 h-3 w-28" /></td>
                    <td className="px-5 py-4"><AdminSkeletonBlock className="h-3 w-24" /></td>
                    <td className="px-5 py-4"><AdminSkeletonBlock className="h-3 w-28" /></td>
                    <td className="px-5 py-4"><div className="flex justify-end"><AdminSkeletonBlock className="h-8 w-24 rounded-lg" /></div></td>
                  </tr>
                )) : visibleCustomers.map((customer, index) => (
                  <tr key={customer.id} className="transition hover:bg-[var(--brand-primary)]/5">
                    <td className="px-5 py-4 font-semibold text-[var(--brand-muted)]">{(safePage - 1) * PAGE_SIZE + index + 1}</td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-[var(--brand-text)]">{customer.name}</p>
                      {customer.email && <p className="mt-0.5 text-xs text-[var(--brand-muted)]">{customer.email}</p>}
                    </td>
                    <td className="px-5 py-4 text-[var(--brand-text)]">{customer.phone || "—"}</td>
                    <td className="px-5 py-4 text-[var(--brand-text)]">{formatDate(customer.date)}</td>
                    <td className="px-5 py-4 text-right">
                      <CustomerLinks
                        customer={customer}
                        onView={setViewingCustomer}
                        onEdit={openEditUser}
                        onDelete={handleDeleteUser}
                        disabled={loading}
                      />
                    </td>
                  </tr>
                ))}
                {!loading && filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={5} className="px-5 py-12 text-center">
                      <EmptyState category={currentCategory.label} search={search} />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {loading ? [0, 1, 2, 3, 4, 5].map((item) => (
              <article key={item} aria-hidden="true" className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 shadow-sm">
                <AdminSkeletonBlock className="h-4 w-2/3" />
                <AdminSkeletonBlock className="mt-3 h-3 w-4/5" />
                <AdminSkeletonBlock className="mt-2 h-3 w-1/2" />
                <AdminSkeletonBlock className="mt-5 h-8 w-24 rounded-lg" />
              </article>
            )) : visibleCustomers.map((customer) => (
              <article key={customer.id} className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-4 shadow-sm transition hover:border-[var(--brand-primary)] hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate font-bold text-[var(--brand-text)]">{customer.name}</h3>
                    <p className="mt-1 break-all text-xs text-[var(--brand-muted)]">{customer.email || customer.phone || "No contact details"}</p>
                  </div>
                  <span className="shrink-0 rounded-lg bg-[var(--brand-primary)] px-2 py-1 text-xs font-semibold text-[var(--brand-primary)]">
                    {formatDate(customer.date)}
                  </span>
                </div>
                {customer.phone && customer.email && (
                  <p className="mt-1 text-xs text-[var(--brand-muted)]">{customer.phone}</p>
                )}
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {Object.entries(customer.sources).flatMap(([source, details]) => (
                    details.status.map((status) => (
                      <span key={`${source}-${status}`} className="rounded-full bg-[var(--brand-surface)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-text)]">
                        {status}
                      </span>
                    ))
                  ))}
                </div>
                <div className="mt-4 flex justify-end border-t border-[var(--brand-surface)] pt-2">
                  <CustomerLinks
                    customer={customer}
                    onView={setViewingCustomer}
                    onEdit={openEditUser}
                    onDelete={handleDeleteUser}
                    disabled={loading}
                  />
                </div>
              </article>
            ))}
            {!loading && filteredCustomers.length === 0 && (
              <div className="col-span-full py-8 text-center">
                <EmptyState category={currentCategory.label} search={search} />
              </div>
            )}
          </div>
        )}
        <div className="flex flex-col gap-3 border-t border-[var(--brand-surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--brand-muted)]">
            Showing {filteredCustomers.length ? (safePage - 1) * PAGE_SIZE + 1 : 0} to {Math.min(safePage * PAGE_SIZE, filteredCustomers.length)} of {filteredCustomers.length} customers
          </p>
          <div className="flex items-center justify-end gap-1">
            <button
              type="button"
              onClick={() => setCurrentPage(Math.max(1, safePage - 1))}
              disabled={safePage <= 1 || loading}
              aria-label="Previous page"
              className="rounded-md border border-[var(--brand-border)] p-2 text-[var(--brand-muted)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </button>
            <span className="min-w-9 rounded-md bg-[var(--brand-primary)] px-2.5 py-2 text-center text-xs font-bold text-[var(--brand-surface)]">{safePage}</span>
            <span className="px-1 text-xs text-[var(--brand-muted)]">of {Math.max(totalPages, 1)}</span>
            <button
              type="button"
              onClick={() => setCurrentPage(Math.min(Math.max(totalPages, 1), safePage + 1))}
              disabled={safePage >= totalPages || loading}
              aria-label="Next page"
              className="rounded-md border border-[var(--brand-border)] p-2 text-[var(--brand-muted)] transition hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {viewingCustomer && createPortal(
        <div
          className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto overscroll-contain bg-[var(--brand-text)]/60 p-2 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setViewingCustomer(null);
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="managed-customer-title"
            className="my-auto flex max-h-[calc(100dvh-1rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-2xl"
          >
            <header className="relative flex shrink-0 items-start justify-between gap-4 overflow-hidden border-b border-white/10 bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C] px-5 py-4 text-white">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/60 to-transparent" />
              <div className="relative z-10 flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-[var(--brand-gold-light)]">
                  <UserRound size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">Customer Profile</p>
                  <h2 id="managed-customer-title" className="mt-0.5 text-lg font-black text-white">{viewingCustomer.name}</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                aria-label="Close customer details"
                className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white"
              >
                <X size={18} />
              </button>
            </header>
            <dl className="grid min-h-0 flex-1 grid-cols-1 gap-3.5 overflow-y-auto overscroll-contain p-5 sm:grid-cols-2">
              <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/50 p-3">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Name</dt>
                <dd className="mt-1 break-words text-sm font-semibold text-[var(--brand-text)]">{viewingCustomer.name || "—"}</dd>
              </div>
              <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/50 p-3">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Phone</dt>
                <dd className="mt-1 break-words text-sm font-semibold text-[var(--brand-text)]">{viewingCustomer.phone || "Not provided"}</dd>
              </div>
              <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/50 p-3 sm:col-span-2">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Email</dt>
                <dd className="mt-1 break-all text-sm font-semibold text-[var(--brand-text)]">{viewingCustomer.email || "Not provided"}</dd>
              </div>
              {viewingCustomer.sources.users?.users?.length === 1 && (
                <>
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/50 p-3">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Username</dt>
                    <dd className="mt-1 break-words text-sm font-semibold text-[var(--brand-text)]">{viewingCustomer.sources.users.users[0].username || "—"}</dd>
                  </div>
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/50 p-3">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Role</dt>
                    <dd className="mt-1 text-sm font-semibold capitalize text-[var(--brand-text)]">{viewingCustomer.sources.users.users[0].role || "User"}</dd>
                  </div>
                  <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/50 p-3">
                    <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Account status</dt>
                    <dd className="mt-1 text-sm font-semibold text-[var(--brand-text)]">{viewingCustomer.sources.users.users[0].status}</dd>
                  </div>
                </>
              )}
              <div className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/50 p-3 sm:col-span-2">
                <dt className="text-[10px] font-bold uppercase tracking-wider text-[var(--brand-muted)]">Latest activity</dt>
                <dd className="mt-1 text-sm font-semibold text-[var(--brand-text)]">{formatDate(viewingCustomer.date)}</dd>
              </div>
            </dl>
            <footer className="flex shrink-0 justify-end gap-2 border-t border-[var(--brand-border)] bg-[var(--brand-background)]/50 px-5 py-4">
              <button
                type="button"
                onClick={() => setViewingCustomer(null)}
                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] hover:bg-[var(--brand-background)]"
              >
                Close
              </button>
              {viewingCustomer.sources.users?.users?.length === 1 && (
                <button
                  type="button"
                  onClick={() => openEditUser(viewingCustomer.sources.users.users[0])}
                  className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-4 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110"
                >
                  <Pencil size={15} aria-hidden="true" /> Edit User
                </button>
              )}
            </footer>
          </section>
        </div>,
        document.body
      )}

      {userFormOpen && createPortal(
        <div
          className="fixed inset-0 z-[10000] flex items-start justify-center overflow-y-auto overscroll-contain bg-[var(--brand-text)]/60 p-2 backdrop-blur-sm sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !savingUser) setUserFormOpen(false);
          }}
        >
          <form
            onSubmit={handleSaveUser}
            role="dialog"
            aria-modal="true"
            aria-labelledby="user-form-modal-title"
            className="my-auto flex max-h-[calc(100dvh-1rem)] w-full max-w-lg flex-col overflow-hidden rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] shadow-2xl"
          >
            <header className="relative flex shrink-0 items-start justify-between gap-4 overflow-hidden border-b border-white/10 bg-gradient-to-b from-[var(--brand-primary-dark)] via-[#3B0A2A] to-[#27061C] px-5 py-4 text-white sm:px-6">
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-8 top-0 h-px bg-gradient-to-r from-transparent via-[var(--brand-gold-light)]/60 to-transparent" />
              <div className="relative z-10 flex items-center gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-white/10 text-[var(--brand-gold-light)]">
                  {editingUser ? <Pencil size={18} aria-hidden="true" /> : <UserPlus size={18} aria-hidden="true" />}
                </span>
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.18em] text-[var(--brand-gold-light)]">User Management</p>
                  <h2 id="user-form-modal-title" className="mt-0.5 text-xl font-black text-white">
                    {editingUser ? "Edit User" : "Add User"}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-white/75">
                    {editingUser ? "Update account details and status." : "Create a new customer account with login access."}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setUserFormOpen(false)}
                disabled={savingUser}
                aria-label="Close user form"
                className="relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/20 bg-white/10 text-white/85 transition hover:bg-white/20 hover:text-white disabled:opacity-50"
              >
                <X size={18} />
              </button>
            </header>

            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5 sm:p-6">
              <div className="grid gap-4 sm:grid-cols-2">
              {[
                {
                  name: "username",
                  label: "Username",
                  required: true,
                  placeholder: "e.g. ananya_sharma",
                  icon: UserRound,
                  autoComplete: "username",
                },
                {
                  name: "name",
                  label: "Full Name",
                  placeholder: "e.g. Ananya Sharma",
                  icon: UserRound,
                  autoComplete: "name",
                },
                {
                  name: "email",
                  label: "Email Address",
                  required: true,
                  type: "email",
                  placeholder: "name@example.com",
                  icon: Mail,
                  autoComplete: "email",
                },
                {
                  name: "phone",
                  label: "Phone Number",
                  type: "tel",
                  placeholder: "e.g. 9876543210",
                  icon: Phone,
                  autoComplete: "tel",
                },
              ].map((field) => {
                const FieldIcon = field.icon;
                return (
                  <label key={field.name} className="block text-xs font-bold text-[var(--brand-text)]">
                    <span>
                      {field.label}
                      {field.required && <span className="ml-0.5 text-rose-600">*</span>}
                    </span>
                    <span className="relative mt-1.5 block">
                      <FieldIcon
                        size={15}
                        aria-hidden="true"
                        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]"
                      />
                      <input
                        type={field.type || "text"}
                        required={field.required}
                        autoComplete={field.autoComplete}
                        placeholder={field.placeholder}
                        value={userForm[field.name]}
                        onChange={(event) => setUserForm((current) => ({ ...current, [field.name]: event.target.value }))}
                        className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 py-2.5 pl-10 pr-3.5 text-sm font-medium text-[var(--brand-text)] placeholder:font-normal placeholder:text-[var(--brand-muted)]/70 outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                      />
                    </span>
                  </label>
                );
              })}

              <label className="block text-xs font-bold text-[var(--brand-text)]">
                Role <span className="ml-0.5 text-rose-600">*</span>
                <CustomSelect
                  required
                  value={userForm.role}
                  disabled={!canAssignAdminRole}
                  onChange={(event) => setUserForm((current) => ({ ...current, role: event.target.value }))}
                  className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 px-3.5 py-2.5 text-sm font-semibold text-[var(--brand-text)] outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10 disabled:cursor-not-allowed disabled:opacity-70"
                >
                  {canAssignAdminRole && <option value="">Select a role</option>}
                  <option value="user">User</option>
                  {canAssignAdminRole && <option value="admin">Admin</option>}
                  {canAssignAdminRole && editingUser?.role === "superadmin" && (
                    <option value="superadmin" disabled>Super Admin (current)</option>
                  )}
                  {!canAssignAdminRole && editingUser?.role && editingUser.role !== "user" && (
                    <option value={editingUser.role} disabled>
                      {editingUser.role.charAt(0).toUpperCase() + editingUser.role.slice(1)} (current)
                    </option>
                  )}
                </CustomSelect>
                <span className="mt-1.5 block text-[11px] font-medium text-[var(--brand-muted)]">
                  {!canAssignAdminRole
                    ? "Only a super admin can change account roles."
                    : "Choose the access level for this account."}
                </span>
              </label>

              {editingUser ? (
                <label className="block text-xs font-bold text-[var(--brand-text)] sm:col-span-2">
                  Account Status
                  <CustomSelect
                    value={userForm.status}
                    onChange={(event) => setUserForm((current) => ({ ...current, status: event.target.value }))}
                    className="mt-1.5 w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 px-3.5 py-2.5 text-sm font-semibold text-[var(--brand-text)] outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                  >
                    <option value="Active">Active</option>
                    <option value="Inactive">Inactive</option>
                  </CustomSelect>
                </label>
              ) : (
                <label className="block text-xs font-bold text-[var(--brand-text)] sm:col-span-2">
                  <span>
                    Password <span className="text-rose-600">*</span>
                  </span>
                  <span className="relative mt-1.5 block">
                    <Lock
                      size={15}
                      aria-hidden="true"
                      className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]"
                    />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      autoComplete="new-password"
                      placeholder="Minimum 8 characters"
                      value={userForm.password}
                      onChange={(event) => setUserForm((current) => ({ ...current, password: event.target.value }))}
                      className="w-full rounded-xl border border-[var(--brand-border)] bg-[var(--brand-background)]/40 py-2.5 pl-10 pr-11 text-sm font-medium text-[var(--brand-text)] placeholder:font-normal placeholder:text-[var(--brand-muted)]/70 outline-none transition focus:border-[var(--brand-primary)] focus:bg-[var(--brand-surface)] focus:ring-4 focus:ring-[var(--brand-primary)]/10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((visible) => !visible)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2.5 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[var(--brand-muted)] transition hover:bg-[var(--brand-border)]/40 hover:text-[var(--brand-text)]"
                    >
                      {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </span>
                  <span className="mt-1.5 block text-[11px] font-medium text-[var(--brand-muted)]">
                    Use at least 8 characters for customer sign-in security.
                  </span>
                </label>
              )}
              </div>
            </div>

            <footer className="flex shrink-0 justify-end gap-2.5 border-t border-[var(--brand-border)] bg-[var(--brand-background)]/60 px-5 py-4 sm:px-6">
              <button
                type="button"
                onClick={() => setUserFormOpen(false)}
                disabled={savingUser}
                className="rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] px-4 py-2.5 text-sm font-bold text-[var(--brand-text)] transition hover:bg-[var(--brand-background)] disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={savingUser}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-2.5 text-sm font-bold text-white shadow-sm transition hover:brightness-110 disabled:cursor-wait disabled:opacity-60"
              >
                {editingUser ? <Pencil size={15} aria-hidden="true" /> : <UserPlus size={15} aria-hidden="true" />}
                {savingUser ? "Saving..." : editingUser ? "Save Changes" : "Add User"}
              </button>
            </footer>
          </form>
        </div>,
        document.body
      )}
    </section>
  );
}

function CustomerLinks({ customer, onView, onEdit, onDelete, disabled }) {
  const account = customer.sources.users?.users?.length === 1
    ? customer.sources.users.users[0]
    : null;
  return (
    <div className="flex justify-end gap-1">
      <button
        type="button"
        onClick={() => onView(customer)}
        aria-label={`View details for ${customer.name}`}
        title="View customer details"
        className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-[var(--brand-primary)] transition-colors hover:bg-[var(--brand-primary)] hover:text-[var(--brand-surface)]"
      >
        <Eye size={16} aria-hidden="true" /> View
      </button>
      {account && (
        <>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onEdit(account)}
            aria-label={`Edit ${customer.name}`}
            title="Edit user"
            className="rounded-lg p-2 text-[var(--brand-gold-dark)] transition-colors hover:bg-[var(--brand-gold)]/15 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Pencil size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onDelete(account)}
            aria-label={`Delete ${customer.name}`}
            title="Delete user"
            className="rounded-lg p-2 text-[var(--brand-danger)] transition-colors hover:bg-[var(--brand-danger)]/10 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
}

function EmptyState({ category, search }) {
  return (
    <>
      <p className="font-semibold text-[var(--brand-text)]">No {category.toLowerCase()} found</p>
      <p className="mt-1 text-xs text-[var(--brand-muted)]">
        {search ? "Try another search term." : "Records will appear here when they are available."}
      </p>
    </>
  );
}
