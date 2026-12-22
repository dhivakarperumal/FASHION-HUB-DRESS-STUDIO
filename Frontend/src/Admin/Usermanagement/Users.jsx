import { useEffect, useMemo, useState } from "react";
import api from "../../api";
import {
    FiCalendar,
    FiChevronLeft,
    FiChevronRight,
    FiEdit2,
    FiEye,
    FiFilter,
    FiGrid,
    FiList,
    FiMail,
    FiPhone,
    FiPlus,
    FiSearch,
    FiTrash2,
    FiUser,
    FiUserCheck,
    FiUserPlus,
    FiUserX,
    FiX,
} from "react-icons/fi";
import { toast } from "react-hot-toast";
import { Link, useLocation } from "react-router-dom";
import DateRangeFilter from "../Components/DateRangeFilter";
import CustomSelect from "../../Components/CustomSelect";
import useAdminCachedList from "../useAdminCachedList";
import { AdminSkeletonBlock } from "../Components/AdminSkeletons";

const PAGE_SIZE = 8;
const superAdminStatTones = {
    forest: {
        card: "border-[var(--brand-primary)] border-l-emerald-400 bg-[var(--brand-primary-dark)]",
        icon: "bg-[var(--brand-primary)] text-[var(--brand-surface)]",
        label: "text-[var(--brand-primary)]/90",
        detail: "text-[var(--brand-primary)]",
        bars: "bg-[var(--brand-primary)]",
    },
    gold: {
        card: "border-[var(--brand-gold-dark)] border-l-amber-400 bg-[var(--brand-gold-dark)]",
        icon: "bg-[var(--brand-gold)] text-[var(--brand-surface)]",
        label: "text-[var(--brand-gold)]/90",
        detail: "text-[var(--brand-gold)]",
        bars: "bg-[var(--brand-gold)]",
    },
    blue: {
        card: "border-[var(--brand-info)] border-l-sky-400 bg-[var(--brand-info)]",
        icon: "bg-[var(--brand-primary)] text-[var(--brand-surface)]",
        label: "text-[var(--brand-primary)]/90",
        detail: "text-[var(--brand-primary)]",
        bars: "bg-[var(--brand-primary)]",
    },
    rust: {
        card: "border-[var(--brand-danger)] border-l-orange-300 bg-[var(--brand-danger)]",
        icon: "bg-[var(--brand-gold)] text-[var(--brand-surface)]",
        label: "text-[var(--brand-gold)]/90",
        detail: "text-[var(--brand-gold)]",
        bars: "bg-[var(--brand-gold)]",
    },
};

const getUserStatus = (user) =>
    String(user?.status || "Active").toLowerCase() === "inactive" ? "Inactive" : "Active";

const formatJoinDate = (value, options) => {
    if (!value) return "Not available";
    const date = new Date(value);
    return Number.isNaN(date.getTime())
        ? "Not available"
        : date.toLocaleDateString("en-IN", options);
};

const getInitials = (name) =>
    String(name || "Customer")
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((part) => part[0]?.toUpperCase())
        .join("");

const Users = () => {
    const isSuperAdminUsersPage = useLocation().pathname === "/superadmin/users";
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [viewMode, setViewMode] = useState("table");
    const [dateRange, setDateRange] = useState({ preset: "all", startDate: "", endDate: "" });
    const [currentPage, setCurrentPage] = useState(1);
    const [selectedUserId, setSelectedUserId] = useState(null);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [isEditing, setIsEditing] = useState(false);
    const [editUserId, setEditUserId] = useState(null);
    const [submitLoading, setSubmitLoading] = useState(false);
    const [statusUpdatingUserId, setStatusUpdatingUserId] = useState(null);
    const [formData, setFormData] = useState({
        username: "",
        name: "",
        email: "",
        phone: "",
        role: isSuperAdminUsersPage ? "admin" : "user",
        password: "",
    });

    const listCacheKey = `admin:users:${dateRange.startDate}:${dateRange.endDate}`;
    const {
        data: users,
        setData: setUsers,
        loading,
        refreshing,
        error,
        refresh: fetchUsers
    } = useAdminCachedList(listCacheKey, async () => {
            const response = await api.get("/auth/users", {
                params: { startDate: dateRange.startDate, endDate: dateRange.endDate }
            });
            const data = response.data;
            const records = Array.isArray(data)
                ? data
                : Array.isArray(data?.users)
                    ? data.users
                    : Array.isArray(data?.data)
                        ? data.data
                        : null;

            if (!records) {
                throw new Error("The server returned an invalid customer list.");
            }

            const normalizedUsers = records.map((user) => ({
                ...user,
                id: user.id ?? user.user_id,
                name: user.name || user.username || "Customer",
                email: user.email || "",
                phone: user.phone || "",
                role: String(user.role || "user").toLowerCase(),
                status: getUserStatus(user),
            }));
            return normalizedUsers;
    }, []);

    useEffect(() => {
        if (error) {
            console.error("Failed to fetch customers:", error);
            toast.error(error.response?.data?.message || error.message || "Failed to load customers.");
        }
    }, [error]);

    useEffect(() => {
        setSelectedUserId((currentId) =>
            users.some((user) => String(user.id) === String(currentId))
                ? currentId
                : users[0]?.id ?? null
        );
    }, [users]);

    const todayCount = users.filter((user) => {
        if (!user.created_at) return false;
        const joined = new Date(user.created_at);
        const today = new Date();
        return joined.toDateString() === today.toDateString();
    }).length;
    const activeCount = users.filter((user) => user.status === "Active").length;
    const inactiveCount = users.length - activeCount;

    const filteredUsers = useMemo(() => {
        const query = searchTerm.trim().toLowerCase();
        return users.filter((user) => {
            const matchesSearch = !query || [
                user.name,
                user.email,
                user.phone,
                user.id,
            ].some((value) => String(value || "").toLowerCase().includes(query));
            const matchesStatus = statusFilter === "all" || user.status.toLowerCase() === statusFilter;
            return matchesSearch && matchesStatus;
        });
    }, [users, searchTerm, statusFilter]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    const totalPages = Math.ceil(filteredUsers.length / PAGE_SIZE);
    const safePage = Math.min(currentPage, Math.max(totalPages, 1));
    const currentItems = filteredUsers.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
    const selectedUser = users.find((user) => String(user.id) === String(selectedUserId)) || null;

    const openAddModal = () => {
        setFormData({
            username: "",
            name: "",
            email: "",
            phone: "",
            role: isSuperAdminUsersPage ? "admin" : "user",
            password: "",
        });
        setIsEditing(false);
        setEditUserId(null);
        setIsModalOpen(true);
    };

    const openEditModal = (user) => {
        if (refreshing) return;
        setFormData({
            username: user.username || user.name,
            name: user.name || "",
            email: user.email || "",
            phone: user.phone || "",
            role: isSuperAdminUsersPage ? "admin" : user.role || "user",
            password: "",
        });
        setEditUserId(user.id);
        setIsEditing(true);
        setIsModalOpen(true);
    };

    const handleSaveUser = async (event) => {
        event.preventDefault();
        if (refreshing) return;
        if (!formData.username.trim() || !formData.email.trim() || (!isEditing && !formData.password)) {
            toast.error("Please complete the required customer fields.");
            return;
        }

        setSubmitLoading(true);
        try {
            const payload = {
                ...formData,
                username: formData.username.trim(),
                name: formData.name.trim() || formData.username.trim(),
                email: formData.email.trim(),
                phone: formData.phone.trim(),
                role: formData.role.toLowerCase(),
            };
            if (isEditing) {
                delete payload.password;
                await api.put(`/auth/users/${editUserId}`, payload);
                toast.success("Customer updated successfully.");
            } else {
                await api.post("/auth/users", payload);
                toast.success("Customer added successfully.");
            }
            setIsModalOpen(false);
            await fetchUsers();
        } catch (error) {
            console.error("Failed to save customer:", error);
            toast.error(error.response?.data?.message || "Could not save this customer.");
        } finally {
            setSubmitLoading(false);
        }
    };

    const handleDeleteUser = async (user) => {
        if (refreshing) return;
        if (!window.confirm(`Delete ${user.name} from the customer list? This cannot be undone.`)) return;
        try {
            await api.delete(`/auth/users/${user.id}`);
            toast.success("Customer deleted.");
            await fetchUsers();
        } catch (error) {
            console.error("Failed to delete customer:", error);
            toast.error(error.response?.data?.message || "Could not delete this customer.");
        }
    };

    const handleStatusChange = async (user, status) => {
        if (refreshing || statusUpdatingUserId !== null || user.status === status) return;
        setStatusUpdatingUserId(user.id);
        try {
            await api.put(`/auth/users/${user.id}`, {
                username: user.username || user.name,
                name: user.name,
                email: user.email,
                phone: user.phone,
                role: user.role,
                status: status.toLowerCase(),
            });
            setUsers((currentUsers) => currentUsers.map((currentUser) =>
                String(currentUser.id) === String(user.id)
                    ? { ...currentUser, status }
                    : currentUser
            ));
            toast.success(`${user.name} status changed to ${status.toLowerCase()}.`);
        } catch (error) {
            console.error("Failed to update customer status:", error);
            toast.error(error.response?.data?.message || "Could not update customer status.");
        } finally {
            setStatusUpdatingUserId(null);
        }
    };

    const statCards = [
        { label: "Total Customers", value: users.length, note: "Registered accounts", icon: FiUserPlus, color: "bg-[var(--brand-primary)] text-[var(--brand-primary)]", tone: "forest" },
        { label: "New Today", value: todayCount, note: "Joined today", icon: FiUserCheck, color: "bg-[var(--brand-gold)] text-[var(--brand-gold)]", tone: "gold" },
        { label: "Active Customers", value: activeCount, note: "Active accounts", icon: FiUser, color: "bg-[var(--brand-primary)] text-[var(--brand-primary)]", tone: "blue" },
        { label: "Inactive Customers", value: inactiveCount, note: "Inactive accounts", icon: FiUserX, color: "bg-[var(--brand-danger)] text-[var(--brand-danger)]", tone: "rust" },
    ];

    return (
        <section className="min-h-screen bg-[var(--brand-surface)] px-0 py-1 text-[var(--brand-text)]">
            <div className="mx-auto max-w-[1600px] space-y-4">
                {!isSuperAdminUsersPage && (
                    <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                        <div>
                            <Link
                                to="/admin/settings"
                                className="mb-3 inline-flex items-center gap-2 rounded-lg bg-[var(--brand-primary-dark)] px-3 py-2 text-xs font-bold text-[var(--brand-surface)] transition hover:bg-[var(--brand-primary)]"
                            >
                                <FiChevronLeft size={16} /> Back to Settings
                            </Link>
                        </div>
                        <div className="flex flex-wrap items-center gap-3">
                            <button
                                type="button"
                                onClick={openAddModal}
                                className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] shadow-md transition hover:bg-[var(--brand-primary)]"
                            >
                                <FiPlus /> Add Customer
                            </button>
                        </div>
                    </header>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {statCards.map(({ label, value, note, icon: Icon, color, tone }) => {
                        if (isSuperAdminUsersPage) {
                            const colors = superAdminStatTones[tone];
                            return (
                                <article key={label} className={`relative flex min-h-[176px] min-w-0 items-center gap-4 overflow-hidden rounded-xl border border-l-4 p-4 shadow-md transition-shadow hover:shadow-lg sm:p-5 ${colors.card}`}>
                                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-xl shadow-inner ${colors.icon}`}>
                                        <Icon size={25} />
                                    </span>
                                    <div className="min-w-0 flex-1 pb-1">
                                        <p className={`truncate text-sm font-semibold ${colors.label}`}>{label}</p>
                                        {loading
                                            ? <div className="mt-2 h-8 w-28 animate-pulse rounded bg-[var(--brand-surface)]/15" />
                                            : <p className="mt-1 text-2xl font-bold tracking-tight text-[var(--brand-surface)] sm:text-[28px]">{value.toLocaleString()}</p>}
                                        <div className={`mt-2 flex min-h-5 items-center gap-1.5 text-xs ${colors.detail}`}>
                                            {loading
                                                ? <div className="h-3 w-24 animate-pulse rounded bg-[var(--brand-surface)]/15" />
                                                : (
                                                    <>
                                                        <span className={`h-2 w-2 rounded-full ${colors.bars}`} />
                                                        <span className="font-semibold">{note}</span>
                                                    </>
                                                )}
                                        </div>
                                    </div>
                                    <div aria-hidden="true" className={`absolute bottom-3 right-3 flex h-8 items-end gap-1 opacity-90 ${colors.detail}`}>
                                        <span className="h-3 w-1.5 rounded-t-sm bg-current" />
                                        <span className="h-5 w-1.5 rounded-t-sm bg-current" />
                                        <span className="h-4 w-1.5 rounded-t-sm bg-current" />
                                        <span className="h-7 w-1.5 rounded-t-sm bg-current" />
                                    </div>
                                </article>
                            );
                        }

                        return (
                            <article key={label} className="flex min-h-[88px] items-center gap-3 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-4 shadow-sm">
                                <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full ${color}`}>
                                    <Icon size={22} />
                                </div>
                                <div className="min-w-0">
                                    <p className="text-xs font-medium text-[var(--brand-muted)]">{label}</p>
                                    <p className="text-2xl font-extrabold leading-tight text-[var(--brand-text)]">{value.toLocaleString()}</p>
                                    <p className="text-[11px] text-[var(--brand-muted)]">{note}</p>
                                </div>
                            </article>
                        );
                    })}
                </div>

                <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_280px]">
                    <div className="flex flex-col gap-2 rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-3 shadow-sm lg:flex-row lg:items-center lg:justify-between xl:col-span-2">
                        <label className="relative min-w-0 flex-1">
                            <FiSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
                            <input
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                                placeholder="Search name, phone, email..."
                                className="w-full rounded-lg border border-[var(--brand-border)] py-2.5 pl-9 pr-3 text-xs outline-none transition placeholder:text-[var(--brand-muted)] focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                            />
                        </label>
                        <div className="flex flex-wrap items-center gap-2 lg:justify-end">
                            <DateRangeFilter onApply={(range) => {
                                setCurrentPage(1);
                                setDateRange(range);
                            }} />
                            {isSuperAdminUsersPage ? (
                                <div className="inline-flex rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1" role="group" aria-label="Filter customers by status">
                                    {[
                                        { value: "all", label: "All" },
                                        { value: "active", label: "Active" },
                                        { value: "inactive", label: "Inactive" },
                                    ].map(({ value, label }) => (
                                        <button
                                            key={value}
                                            type="button"
                                            onClick={() => setStatusFilter(value)}
                                            aria-pressed={statusFilter === value}
                                            className={`rounded-md px-3 py-2 text-xs font-semibold transition ${statusFilter === value ? "bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-text)] hover:bg-[var(--brand-surface)]"}`}
                                        >
                                            {label}
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <label className="relative">
                                    <FiFilter className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
                                    <CustomSelect
                                        aria-label="Filter customers by status"
                                        value={statusFilter}
                                        onChange={(event) => setStatusFilter(event.target.value)}
                                        className="appearance-none rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] py-2.5 pl-8 pr-7 text-xs text-[var(--brand-text)] outline-none focus:border-[var(--brand-primary)]"
                                    >
                                        <option value="all">All Status</option>
                                        <option value="active">Active</option>
                                        <option value="inactive">Inactive</option>
                                    </CustomSelect>
                                </label>
                            )}
                            <div className="inline-flex rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] p-1" role="group" aria-label="Customer view mode">
                                <button
                                    type="button"
                                    onClick={() => setViewMode("card")}
                                    aria-label="Card view"
                                    title="Card view"
                                    aria-pressed={viewMode === "card"}
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition ${viewMode === "card" ? "bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-text)] hover:bg-[var(--brand-surface)]"}`}
                                >
                                    <FiGrid size={15} />
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setViewMode("table")}
                                    aria-label="Table view"
                                    title="Table view"
                                    aria-pressed={viewMode === "table"}
                                    className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition ${viewMode === "table" ? "bg-[var(--brand-primary)] text-[var(--brand-surface)] shadow-sm" : "text-[var(--brand-text)] hover:bg-[var(--brand-surface)]"}`}
                                >
                                    <FiList size={15} />
                                </button>
                            </div>
                            {isSuperAdminUsersPage && (
                                <button
                                    type="button"
                                    onClick={openAddModal}
                                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary-dark)] px-4 py-2.5 text-sm font-bold text-[var(--brand-surface)] shadow-md transition hover:bg-[var(--brand-primary)]"
                                >
                                    <FiPlus /> Add Customer
                                </button>
                            )}
                        </div>
                    </div>
                    <section className="min-w-0 overflow-hidden rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] shadow-sm">
                        {viewMode === "table" ? <div className="overflow-x-auto">
                            <table className="w-full min-w-[720px] border-separate border-spacing-0 text-left">
                                <thead>
                                    <tr className="bg-gradient-to-r from-[var(--brand-primary-dark)] to-[var(--brand-primary)] text-[10px] font-bold uppercase tracking-wide text-[var(--brand-surface)]">
                                        <th className="rounded-tl-xl px-4 py-4">S No</th>
                                        <th className="px-4 py-4">Customer</th>
                                        <th className="px-4 py-4">Contact</th>
                                        <th className="px-4 py-4">Role</th>
                                        <th className="px-4 py-4">Status</th>
                                        <th className="px-4 py-4">Join Date</th>
                                        <th className="rounded-tr-xl px-4 py-4 text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[var(--brand-surface)]">
                                    {loading ? (
                                        Array.from({ length: 6 }, (_, row) => (
                                            <tr key={`loading-${row}`} aria-hidden="true">
                                                <td className="px-3 py-3"><AdminSkeletonBlock className="h-3 w-6" /></td>
                                                <td className="px-3 py-3"><div className="flex items-center gap-2.5"><AdminSkeletonBlock className="h-9 w-9 rounded-full" /><AdminSkeletonBlock className="h-3 w-24" /></div></td>
                                                <td className="px-3 py-3"><AdminSkeletonBlock className="h-3 w-32" /><AdminSkeletonBlock className="mt-2 h-3 w-20" /></td>
                                                <td className="px-3 py-3"><AdminSkeletonBlock className="h-3 w-16" /></td>
                                                <td className="px-3 py-3"><AdminSkeletonBlock className="h-6 w-16 rounded-full" /></td>
                                                <td className="px-3 py-3"><AdminSkeletonBlock className="h-3 w-20" /></td>
                                                <td className="px-3 py-3"><div className="flex justify-end gap-2"><AdminSkeletonBlock className="h-8 w-8 rounded-md" /><AdminSkeletonBlock className="h-8 w-8 rounded-md" /></div></td>
                                            </tr>
                                        ))
                                    ) : currentItems.length === 0 ? (
                                        <tr><td colSpan="7" className="px-4 py-12 text-center text-sm text-[var(--brand-muted)]">No customers match your search.</td></tr>
                                    ) : currentItems.map((user, index) => (
                                        <tr
                                            key={user.id ?? `${user.email}-${index}`}
                                            onClick={() => setSelectedUserId(user.id)}
                                            className={`cursor-pointer transition hover:bg-[var(--brand-primary)]/40 ${String(selectedUserId) === String(user.id) ? "bg-[var(--brand-primary)]/50" : ""}`}
                                        >
                                            <td className="px-3 py-3 text-xs font-medium text-[var(--brand-muted)]">{(safePage - 1) * PAGE_SIZE + index + 1}</td>
                                            <td className="px-3 py-3">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--brand-surface)] text-xs font-bold text-[var(--brand-gold-dark)]">{getInitials(user.name)}</div>
                                                    <span className="max-w-[150px] truncate text-xs font-bold text-[var(--brand-text)]">{user.name}</span>
                                                </div>
                                            </td>
                                            <td className="px-3 py-3">
                                                <p className="max-w-[190px] truncate text-xs font-medium text-[var(--brand-text)]">{user.email || "Email not provided"}</p>
                                                <p className="mt-0.5 text-[10px] text-[var(--brand-muted)]">{user.phone || "Phone not provided"}</p>
                                            </td>
                                            <td className="px-3 py-3 text-xs capitalize text-[var(--brand-text)]">{user.role}</td>
                                            <td className="px-3 py-3">
                                                {isSuperAdminUsersPage ? (
                                                    <CustomSelect
                                                        value={user.status}
                                                        onChange={(event) => void handleStatusChange(user, event.target.value)}
                                                        onClick={(event) => event.stopPropagation()}
                                                        disabled={refreshing || statusUpdatingUserId !== null}
                                                        aria-label={`Change status for ${user.name}`}
                                                        title="Change customer status"
                                                        className={`rounded-md border px-2 py-1 text-[10px] font-bold outline-none transition disabled:cursor-wait disabled:opacity-60 ${user.status === "Active" ? "border-[var(--brand-primary)] bg-[var(--brand-primary)] text-[var(--brand-primary)]" : "border-[var(--brand-danger)] bg-[var(--brand-danger)] text-[var(--brand-danger)]"}`}
                                                    >
                                                        <option value="Active">Active</option>
                                                        <option value="Inactive">Inactive</option>
                                                    </CustomSelect>
                                                ) : (
                                                    <span className={`rounded-md px-2 py-1 text-[10px] font-bold ${user.status === "Active" ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]" : "bg-[var(--brand-danger)] text-[var(--brand-danger)]"}`}>{user.status}</span>
                                                )}
                                            </td>
                                            <td className="px-3 py-3 text-xs text-[var(--brand-muted)]">{formatJoinDate(user.created_at, { day: "2-digit", month: "short", year: "numeric" })}</td>
                                            <td className="px-3 py-3">
                                                <div className="flex justify-end gap-1.5">
                                                    <button type="button" title="View customer" aria-label={`View ${user.name}`} onClick={(event) => { event.stopPropagation(); setSelectedUserId(user.id); }} className="rounded-md border border-[var(--brand-border)] p-2 text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"><FiEye size={14} /></button>
                                                    <button type="button" disabled={refreshing} title="Edit customer" aria-label={`Edit ${user.name}`} onClick={(event) => { event.stopPropagation(); openEditModal(user); }} className="rounded-md border border-[var(--brand-border)] p-2 text-[var(--brand-text)] hover:border-[var(--brand-gold)] hover:text-[var(--brand-gold)] disabled:cursor-not-allowed disabled:opacity-50"><FiEdit2 size={14} /></button>
                                                    <button type="button" disabled={refreshing} title="Delete customer" aria-label={`Delete ${user.name}`} onClick={(event) => { event.stopPropagation(); handleDeleteUser(user); }} className="rounded-md border border-[var(--brand-danger)] p-2 text-[var(--brand-danger)] hover:bg-[var(--brand-danger)] disabled:cursor-not-allowed disabled:opacity-50"><FiTrash2 size={14} /></button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div> : (
                            <div className="p-4">
                                {loading ? (
                                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2" role="status" aria-label="Loading customers">
                                        {[0, 1, 2, 3].map((item) => (
                                            <article key={item} aria-hidden="true" className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-4">
                                                <AdminSkeletonBlock className="h-4 w-2/3" />
                                                <AdminSkeletonBlock className="mt-3 h-3 w-4/5" />
                                                <AdminSkeletonBlock className="mt-2 h-3 w-1/2" />
                                                <AdminSkeletonBlock className="mt-4 h-8 w-24 rounded-lg" />
                                            </article>
                                        ))}
                                    </div>
                                ) : currentItems.length === 0 ? (
                                    <p className="py-12 text-center text-sm text-[var(--brand-muted)]">No customers match your search.</p>
                                ) : (
                                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-1 2xl:grid-cols-2">
                                        {currentItems.map((user) => (
                                            <article
                                                key={user.id ?? user.email}
                                                onClick={() => setSelectedUserId(user.id)}
                                                className={`cursor-pointer rounded-xl border p-4 transition hover:border-[var(--brand-primary)] hover:bg-[var(--brand-primary)]/30 ${String(selectedUserId) === String(user.id) ? "border-[var(--brand-primary)] bg-[var(--brand-primary)]/50" : "border-[var(--brand-surface)] bg-[var(--brand-surface)]"}`}
                                            >
                                                <div className="flex items-start justify-between gap-3">
                                                    <div className="flex min-w-0 items-center gap-2.5">
                                                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--brand-surface)] text-xs font-bold text-[var(--brand-gold-dark)]">{getInitials(user.name)}</div>
                                                        <div className="min-w-0">
                                                            <p className="truncate text-sm font-bold text-[var(--brand-text)]">{user.name}</p>
                                                            <p className="text-[10px] text-[var(--brand-muted)]">Customer #{user.id ?? "—"}</p>
                                                        </div>
                                                    </div>
                                                    <span className={`shrink-0 rounded-md px-2 py-1 text-[10px] font-bold ${user.status === "Active" ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]" : "bg-[var(--brand-danger)] text-[var(--brand-danger)]"}`}>{user.status}</span>
                                                </div>
                                                <div className="mt-3 space-y-1.5 border-t border-[var(--brand-surface)] pt-3 text-xs">
                                                    <p className="truncate text-[var(--brand-text)]">{user.email || "Email not provided"}</p>
                                                    <p className="text-[var(--brand-muted)]">{user.phone || "Phone not provided"}</p>
                                                    <p className="capitalize text-[var(--brand-muted)]">{user.role} · Joined {formatJoinDate(user.created_at, { day: "2-digit", month: "short", year: "numeric" })}</p>
                                                </div>
                                                <div className="mt-3 flex justify-end gap-1.5 border-t border-[var(--brand-surface)] pt-3">
                                                    <button type="button" title="View customer" aria-label={`View ${user.name}`} onClick={(event) => { event.stopPropagation(); setSelectedUserId(user.id); }} className="rounded-md border border-[var(--brand-border)] p-2 text-[var(--brand-text)] hover:border-[var(--brand-primary)] hover:text-[var(--brand-primary)]"><FiEye size={14} /></button>
                                                    <button type="button" disabled={refreshing} title="Edit customer" aria-label={`Edit ${user.name}`} onClick={(event) => { event.stopPropagation(); openEditModal(user); }} className="rounded-md border border-[var(--brand-border)] p-2 text-[var(--brand-text)] hover:border-[var(--brand-gold)] hover:text-[var(--brand-gold)] disabled:cursor-not-allowed disabled:opacity-50"><FiEdit2 size={14} /></button>
                                                    <button type="button" disabled={refreshing} title="Delete customer" aria-label={`Delete ${user.name}`} onClick={(event) => { event.stopPropagation(); handleDeleteUser(user); }} className="rounded-md border border-[var(--brand-danger)] p-2 text-[var(--brand-danger)] hover:bg-[var(--brand-danger)] disabled:cursor-not-allowed disabled:opacity-50"><FiTrash2 size={14} /></button>
                                                </div>
                                            </article>
                                        ))}
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="flex flex-col gap-3 border-t border-[var(--brand-surface)] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                            <p className="text-xs text-[var(--brand-muted)]">
                                Showing {filteredUsers.length ? (safePage - 1) * PAGE_SIZE + 1 : 0} to {Math.min(safePage * PAGE_SIZE, filteredUsers.length)} of {filteredUsers.length} customers
                            </p>
                            <div className="flex items-center justify-end gap-1">
                                <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={safePage <= 1 || loading} aria-label="Previous page" className="rounded-md border border-[var(--brand-border)] p-2 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] disabled:opacity-40"><FiChevronLeft /></button>
                                <span className="min-w-9 rounded-md bg-[var(--brand-primary)] px-2.5 py-2 text-center text-xs font-bold text-[var(--brand-surface)]">{safePage}</span>
                                <span className="px-1 text-xs text-[var(--brand-muted)]">of {Math.max(totalPages, 1)}</span>
                                <button type="button" onClick={() => setCurrentPage((page) => Math.min(Math.max(totalPages, 1), page + 1))} disabled={safePage >= totalPages || loading} aria-label="Next page" className="rounded-md border border-[var(--brand-border)] p-2 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] disabled:opacity-40"><FiChevronRight /></button>
                            </div>
                        </div>
                    </section>

                    <aside className="rounded-xl border border-[var(--brand-surface)] bg-[var(--brand-surface)] p-4 shadow-sm">
                        <div className="mb-4 flex items-center justify-between">
                            <h2 className="text-sm font-extrabold text-[var(--brand-text)]">Customer Details</h2>
                            {selectedUser && <button type="button" onClick={() => setSelectedUserId(null)} aria-label="Clear selected customer" className="text-[var(--brand-muted)] hover:text-[var(--brand-text)]"><FiX /></button>}
                        </div>
                        {selectedUser ? (
                            <>
                                <div className="flex items-center gap-3 border-b border-[var(--brand-surface)] pb-4">
                                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--brand-surface)] text-lg font-bold text-[var(--brand-gold-dark)]">{getInitials(selectedUser.name)}</div>
                                    <div className="min-w-0">
                                        <p className="truncate text-sm font-bold text-[var(--brand-text)]">{selectedUser.name}</p>
                                        <p className="text-xs text-[var(--brand-muted)]">Customer #{selectedUser.id ?? "—"}</p>
                                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${selectedUser.status === "Active" ? "bg-[var(--brand-primary)] text-[var(--brand-primary)]" : "bg-[var(--brand-danger)] text-[var(--brand-danger)]"}`}>{selectedUser.status}</span>
                                    </div>
                                </div>
                                <dl className="space-y-3 py-4 text-xs">
                                    <div className="flex items-start gap-2"><FiMail className="mt-0.5 shrink-0 text-[var(--brand-primary)]" /><dt className="w-20 shrink-0 text-[var(--brand-muted)]">Email</dt><dd className="break-all font-medium text-[var(--brand-text)]">{selectedUser.email || "Not provided"}</dd></div>
                                    <div className="flex items-start gap-2"><FiPhone className="mt-0.5 shrink-0 text-[var(--brand-primary)]" /><dt className="w-20 shrink-0 text-[var(--brand-muted)]">Phone</dt><dd className="font-medium text-[var(--brand-text)]">{selectedUser.phone || "Not provided"}</dd></div>
                                    <div className="flex items-start gap-2"><FiUser className="mt-0.5 shrink-0 text-[var(--brand-primary)]" /><dt className="w-20 shrink-0 text-[var(--brand-muted)]">Role</dt><dd className="font-medium capitalize text-[var(--brand-text)]">{selectedUser.role}</dd></div>
                                    <div className="flex items-start gap-2"><FiCalendar className="mt-0.5 shrink-0 text-[var(--brand-primary)]" /><dt className="w-20 shrink-0 text-[var(--brand-muted)]">Joined</dt><dd className="font-medium text-[var(--brand-text)]">{formatJoinDate(selectedUser.created_at, { day: "numeric", month: "long", year: "numeric" })}</dd></div>
                                </dl>
                                <button type="button" onClick={() => openEditModal(selectedUser)} className="w-full rounded-lg bg-[var(--brand-primary-dark)] px-3 py-2.5 text-xs font-bold text-[var(--brand-surface)] shadow-sm transition hover:bg-[var(--brand-primary)]">Edit Customer</button>
                            </>
                        ) : (
                            <div className="py-10 text-center text-xs text-[var(--brand-muted)]">Choose a customer to view their details.</div>
                        )}
                    </aside>
                </div>
            </div>

            {isModalOpen && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center bg-[var(--brand-text)]/50 p-4 backdrop-blur-sm">
                    <form onSubmit={handleSaveUser} className="relative w-full max-w-lg rounded-2xl bg-[var(--brand-surface)] shadow-2xl">
                        <div className="flex items-center justify-between border-b border-[var(--brand-surface)] px-6 py-5">
                            <div>
                                <h2 className="text-lg font-extrabold text-[var(--brand-text)]">{isEditing ? "Edit Customer" : "Add Customer"}</h2>
                                <p className="mt-1 text-xs text-[var(--brand-muted)]">{isEditing ? "Update the customer's account details." : "Create a customer account."}</p>
                            </div>
                            <button type="button" onClick={() => setIsModalOpen(false)} aria-label="Close dialog" className="rounded-lg p-2 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)]"><FiX /></button>
                        </div>
                        <div className="grid gap-4 p-6 sm:grid-cols-2">
                            {[
                                { name: "username", label: "Username", required: true },
                                { name: "name", label: "Full name" },
                                { name: "email", label: "Email address", required: true, type: "email" },
                                { name: "phone", label: "Phone number", type: "tel" },
                            ].map((field) => (
                                <label key={field.name} className="text-xs font-semibold text-[var(--brand-text)]">
                                    {field.label}{field.required ? " *" : ""}
                                    <input
                                        name={field.name}
                                        type={field.type || "text"}
                                        required={field.required}
                                        value={formData[field.name]}
                                        onChange={(event) => setFormData((current) => ({ ...current, [field.name]: event.target.value }))}
                                        className="mt-1.5 w-full rounded-lg border border-[var(--brand-border)] px-3 py-2.5 text-sm font-normal outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]"
                                    />
                                </label>
                            ))}
                            <label className="text-xs font-semibold text-[var(--brand-text)]">
                                Role
                                <CustomSelect name="role" value={formData.role} onChange={(event) => setFormData((current) => ({ ...current, role: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-[var(--brand-border)] bg-[var(--brand-surface)] px-3 py-2.5 text-sm font-normal outline-none focus:border-[var(--brand-primary)]">
                                    {isSuperAdminUsersPage ? (
                                        <option value="admin">Admin</option>
                                    ) : (
                                        <>
                                            <option value="user">Customer</option>
                                            <option value="manager">Manager</option>
                                            <option value="dealer">Dealer</option>
                                            <option value="admin">Admin</option>
                                        </>
                                    )}
                                </CustomSelect>
                            </label>
                            {!isEditing && (
                                <label className="text-xs font-semibold text-[var(--brand-text)]">
                                    Password *
                                    <input name="password" type="password" required value={formData.password} onChange={(event) => setFormData((current) => ({ ...current, password: event.target.value }))} className="mt-1.5 w-full rounded-lg border border-[var(--brand-border)] px-3 py-2.5 text-sm font-normal outline-none focus:border-[var(--brand-primary)] focus:ring-2 focus:ring-[var(--brand-primary)]" />
                                </label>
                            )}
                        </div>
                        <div className="flex justify-end gap-2 border-t border-[var(--brand-surface)] px-6 py-4">
                            <button type="button" onClick={() => setIsModalOpen(false)} className="rounded-lg border border-[var(--brand-border)] px-4 py-2.5 text-xs font-bold text-[var(--brand-text)] hover:bg-[var(--brand-surface)]">Cancel</button>
                            <button type="submit" disabled={submitLoading} className="inline-flex min-w-32 items-center justify-center gap-2 rounded-lg bg-[var(--brand-primary)] px-4 py-2.5 text-xs font-bold text-[var(--brand-surface)] hover:bg-[var(--brand-primary-dark)] disabled:cursor-not-allowed disabled:opacity-60">
                                {submitLoading && <span className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--brand-surface)]/40 border-t-white" />}
                                {isEditing ? "Save Changes" : "Add Customer"}
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </section>
    );
};

export default Users;
