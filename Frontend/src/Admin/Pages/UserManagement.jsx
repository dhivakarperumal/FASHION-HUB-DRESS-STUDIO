import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  FileText,
  Gem,
  Eye,
  LayoutGrid,
  List,
  RefreshCw,
  Search,
  ShoppingBag,
  UsersRound
} from "lucide-react";
import api from "../../api";
import CustomSelect from "../../Components/CustomSelect.jsx";
import DateRangeFilter from "../Components/DateRangeFilter";
import { resolveDatePreset } from "../Components/dateRange";

const CATEGORIES = [
  { key: "users", label: "Registered Users", icon: UsersRound },
  { key: "loans", label: "Loan Customers", icon: Gem },
  { key: "orders", label: "Take Order Customers", icon: ShoppingBag },
  { key: "bills", label: "Billing Customers", icon: FileText }
];

const ALL_CUSTOMERS = { key: "all", label: "All Customers", icon: UsersRound };
const EMPTY_LISTS = { users: [], loans: [], orders: [], bills: [] };
const PAGE_SIZE = 8;
const CATEGORY_CARD_THEMES = {
  all: {
    card: "border-[var(--brand-primary)] border-t-teal-500 from-[var(--brand-primary)]/80",
    icon: "bg-[var(--brand-primary)] shadow-teal-600/20",
    note: "text-[var(--brand-primary)]",
    dot: "bg-[var(--brand-primary)]"
  },
  users: {
    card: "border-[var(--brand-primary)] border-t-emerald-500 from-[var(--brand-primary)]/80",
    icon: "bg-[var(--brand-primary)] shadow-emerald-600/20",
    note: "text-[var(--brand-primary)]",
    dot: "bg-[var(--brand-primary)]"
  },
  loans: {
    card: "border-[var(--brand-primary)] border-t-sky-500 from-[var(--brand-primary)]/80",
    icon: "bg-[var(--brand-primary)] shadow-sky-600/20",
    note: "text-[var(--brand-primary)]",
    dot: "bg-[var(--brand-primary)]"
  },
  orders: {
    card: "border-[var(--brand-primary)] border-t-cyan-500 from-[var(--brand-primary)]/80",
    icon: "bg-[var(--brand-primary)] shadow-cyan-600/20",
    note: "text-[var(--brand-primary)]",
    dot: "bg-[var(--brand-primary)]"
  },
  bills: {
    card: "border-[var(--brand-gold)] border-t-amber-500 from-[var(--brand-gold)]/80",
    icon: "bg-[var(--brand-gold)] shadow-amber-500/20",
    note: "text-[var(--brand-gold)]",
    dot: "bg-[var(--brand-gold)]"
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
        userAudit: [],
        customerIds: [],
        totalAmount: 0,
        paidAmount: 0,
        balanceDue: 0,
        completedCount: 0,
        paidCount: 0,
        to: source === "bills" ? "/admin/billings" : record.to
      });
      sourceRecords.count += 1;
      if (source === "loans" && record.id != null && !sourceRecords.customerIds.includes(record.id)) {
        sourceRecords.customerIds.push(record.id);
      }
      if (record.status && !sourceRecords.status.includes(record.status)) {
        sourceRecords.status.push(record.status);
      }
      if (record.record) sourceRecords.records.push(record.record);
      if (source === "users") {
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
  return Boolean(customer.sources[category])
    && !(["orders", "bills"].includes(category) && Boolean(customer.sources.loans));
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
    to: "/admin/users/all"
  }));
}

function normalizeLoans(data) {
  return getRecords(data, "Loan customers").map((customer) => ({
    id: customer.id,
    name: customer.full_name || "Customer",
    phone: customer.mobile || "",
    email: customer.email || "",
    record: customer.customer_code || `Customer #${customer.id ?? "—"}`,
    status: customer.kyc_status || "Pending KYC",
    date: customer.created_at,
    to: customer.id ? `/admin/loans/customers/${customer.id}` : "/admin/loans/customermanagement"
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
  ["loans", "/loan-customers", normalizeLoans, "Loan customers"],
  ["orders", "/tack-orders", normalizeOrders, "Take orders"],
  ["bills", "/billings", normalizeBills, "Billing"]
];

export default function UserManagement() {
  const [lists, setLists] = useState(EMPTY_LISTS);
  const [errors, setErrors] = useState({});
  const [dateRange, setDateRange] = useState(() => resolveDatePreset("all"));
  const [activeCategory, setActiveCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [viewMode, setViewMode] = useState("table");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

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
    setRefreshing(false);
  }, [dateRange]);

  useEffect(() => {
    void loadCustomers();
  }, [loadCustomers]);

  const refreshCustomers = () => {
    setErrors({});
    setRefreshing(true);
    void loadCustomers();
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
    <section className="min-h-full space-y-5 bg-[var(--brand-surface)]/70 p-3 sm:p-5">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[var(--brand-primary-dark)] via-[var(--brand-primary-dark)] to-[var(--brand-primary)] px-5 py-6 text-[var(--brand-surface)] shadow-lg sm:px-7">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--brand-primary)]">Customer directory</p>
          <h1 className="mt-1 text-2xl font-black sm:text-3xl">Users Management</h1>
          <p className="mt-2 text-sm text-[var(--brand-surface)]/75">View registered users and customers from loans, take orders, and billing.</p>
        </div>
        <button
          type="button"
          onClick={refreshCustomers}
          disabled={refreshing}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-[var(--brand-surface)] px-4 text-sm font-bold text-[var(--brand-primary-dark)] transition hover:bg-[var(--brand-primary)] disabled:cursor-wait disabled:opacity-70"
        >
          <RefreshCw size={17} className={refreshing ? "animate-spin" : ""} aria-hidden="true" />
          {refreshing ? "Refreshing..." : "Refresh"}
        </button>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
        {[ALL_CUSTOMERS, ...CATEGORIES].map((category) => {
          const Icon = category.icon;
          const theme = CATEGORY_CARD_THEMES[category.key];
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
              className={`relative flex min-h-[142px] min-w-0 items-center justify-between overflow-hidden rounded-2xl border border-t-4 bg-gradient-to-br to-[var(--brand-surface)] px-5 py-5 text-left shadow-sm transition duration-300 hover:-translate-y-1 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-primary)] focus-visible:ring-offset-2 ${theme.card} ${
                activeCategory === category.key ? "ring-2 ring-[var(--brand-primary)]" : ""
              }`}
            >
              <span className="min-w-0">
                <span className="block truncate text-xs font-black uppercase tracking-[0.12em] text-[var(--brand-muted)]">{category.label}</span>
                <span className="mt-2 block text-3xl font-black tracking-tight text-[var(--brand-text)]">{count}</span>
                <span className={`mt-3 inline-flex items-center gap-2 text-[11px] font-bold leading-snug ${theme.note}`}>
                  <span className={`h-2 w-2 shrink-0 rounded-full ${theme.dot}`} />
                  {note}
                </span>
              </span>
              <span className={`ml-3 flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-[var(--brand-surface)] shadow-lg ${theme.icon}`}>
                <Icon size={22} aria-hidden="true" />
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-3 shadow-sm xl:flex-row xl:flex-nowrap xl:items-end">
        <label className="relative min-w-[220px] flex-1">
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
        <div className="grid gap-2 sm:grid-cols-2 xl:flex xl:flex-nowrap">
          <label>
            <span className="sr-only">Filter by source</span>
            <CustomSelect
              value={activeCategory}
              onChange={(event) => {
                setActiveCategory(event.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by source"
              className="min-h-12 w-full min-w-[165px] px-4 py-3 text-sm font-semibold text-[var(--brand-text)] shadow-sm"
            >
              <option value="all">All Sources</option>
              {CATEGORIES.map((category) => <option key={category.key} value={category.key}>{category.label}</option>)}
            </CustomSelect>
          </label>
          <label>
            <span className="sr-only">Filter by status</span>
            <CustomSelect
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setCurrentPage(1);
              }}
              aria-label="Filter by status"
              className="min-h-12 w-full min-w-[165px] px-4 py-3 text-sm font-semibold text-[var(--brand-text)] shadow-sm"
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
          />
        </div>
        <div className="flex items-center justify-between gap-2 xl:justify-end">
          <div className="flex h-11 shrink-0 items-center rounded-xl border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1" role="group" aria-label="Customer view options">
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
              <thead className="bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[10px] font-bold uppercase tracking-wide text-[var(--brand-surface)]">
                <tr>
                  <th className="rounded-tl-xl px-4 py-4">S No</th>
                  <th className="px-4 py-4">Customer</th>
                  <th className="px-4 py-4">Contact</th>
                  <th className="px-4 py-4">Customer Type</th>
                  <th className="px-4 py-4">Latest Activity</th>
                  <th className="rounded-tr-xl px-4 py-4 text-right">Open</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--brand-surface)]">
                {visibleCustomers.map((customer, index) => (
                  <tr key={customer.id} className="transition hover:bg-[var(--brand-primary)]/30">
                    <td className="px-5 py-4 font-semibold text-[var(--brand-muted)]">{(safePage - 1) * PAGE_SIZE + index + 1}</td>
                    <td className="px-5 py-4">
                      <p className="font-bold text-[var(--brand-text)]">{customer.name}</p>
                      {customer.email && <p className="mt-0.5 text-xs text-[var(--brand-muted)]">{customer.email}</p>}
                    </td>
                    <td className="px-5 py-4 text-[var(--brand-text)]">{customer.phone || "—"}</td>
                    <td className="px-5 py-4">
                      <div className="flex flex-wrap gap-1.5">
                        {CATEGORIES.filter((category) => customer.sources[category.key]).map((category) => (
                          <span key={category.key} className="inline-flex rounded-full bg-[var(--brand-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--brand-primary)]">
                            {category.label.replace(/s$/, "")}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-5 py-4 text-[var(--brand-text)]">{formatDate(customer.date)}</td>
                    <td className="px-5 py-4 text-right">
                      <CustomerLinks customer={customer} />
                    </td>
                  </tr>
                ))}
                {!loading && filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <EmptyState category={currentCategory.label} search={search} />
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-3">
            {visibleCustomers.map((customer) => (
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
                  <CustomerLinks customer={customer} />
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
    </section>
  );
}

function CustomerLinks({ customer }) {
  return (
    <div className="flex justify-end">
      <Link
        to="/admin/users/management/details"
        state={{ customer }}
        aria-label={`View details for ${customer.name}`}
        title="View customer details"
        className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-xs font-bold text-[var(--brand-primary)] transition hover:bg-[var(--brand-primary)]"
      >
        <Eye size={16} aria-hidden="true" />
        View
      </Link>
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
