import CustomSelect from "../../Components/CustomSelect.jsx";
import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../../api.js";
import { formatCurrency } from "../../utils/currency.js";
import {
    FiPlus,
    FiEye,
    FiFilter,
    FiSearch,
    FiX,
    FiMoreVertical,
    FiCreditCard,
    FiFileText,
    FiGrid,
    FiList,
    FiDollarSign,
    FiShoppingBag,
    FiChevronLeft,
    FiChevronRight
} from "react-icons/fi";
import { FaRupeeSign } from "react-icons/fa";

const Billing = () => {
    const navigate = useNavigate();
    const [invoices, setInvoices] = useState([]);
    const [searchTerm, setSearchTerm] = useState("");
    const [viewMode, setViewMode] = useState("table");
    const [statusFilter, setStatusFilter] = useState("all");
    const [currentPage, setCurrentPage] = useState(1);
    const itemsPerPage = 8;

    useEffect(() => {
        const fetchShopOrders = async () => {
            try {
                const response = await api.get("/orders");
                const shopOrders = (response.data || [])
                    .filter((order) => String(order.order_type || "").toLowerCase() === "shop")
                    .map((order) => ({
                        orderId: order.id,
                        id: `#ORD-${order.id}`,
                        createdAt: order.created_at,
                        date: order.created_at ? new Date(order.created_at).toLocaleDateString("en-CA") : "-",
                        customer: order.customer_name || "Guest Customer",
                        amount: Number(order.total_amount || 0),
                        status: order.payment_status || "Pending",
                        method: order.payment_method || "Showroom"
                    }));
                setInvoices(shopOrders);
            } catch (error) {
                console.error("Fetch Shop Orders Error:", error);
            }
        };

        fetchShopOrders();
    }, []);

    const filteredInvoices = invoices.filter((invoice) => {
        const matchesSearch = `${invoice.id} ${invoice.customer}`.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesStatus = statusFilter === "all" || invoice.status.toLowerCase() === statusFilter;
        return matchesSearch && matchesStatus;
    });
    const totalPages = Math.ceil(filteredInvoices.length / itemsPerPage);
    const paginatedInvoices = filteredInvoices.slice(
        (currentPage - 1) * itemsPerPage,
        currentPage * itemsPerPage
    );
    const today = new Date();
    const todayInvoices = invoices.filter((invoice) => {
        const orderDate = new Date(invoice.createdAt);
        return !Number.isNaN(orderDate.getTime()) &&
            orderDate.getFullYear() === today.getFullYear() &&
            orderDate.getMonth() === today.getMonth() &&
            orderDate.getDate() === today.getDate();
    });
    const totalAmountToday = todayInvoices.reduce((sum, invoice) => sum + invoice.amount, 0);
    const totalAmount = invoices.reduce((sum, invoice) => sum + invoice.amount, 0);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, statusFilter]);

    useEffect(() => {
        if (totalPages > 0 && currentPage > totalPages) {
            setCurrentPage(totalPages);
        }
    }, [currentPage, totalPages]);

    const getStatusStyle = (status) => {
        switch (status) {
            case "Paid": return "bg-[var(--brand-primary)] text-[var(--brand-primary)]";
            case "Pending": return "bg-[var(--brand-gold)] text-[var(--brand-gold)]";
            case "Overdue": return "bg-[var(--brand-danger)] text-[var(--brand-danger)]";
            default: return "bg-[var(--brand-surface)] text-[var(--brand-text)]";
        }
    };

    return (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
       

            {/* Billing Stats */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="min-h-[132px] bg-[var(--brand-surface)] p-5 rounded-2xl border border-[var(--brand-border)] shadow-[0_2px_8px_rgba(var(--brand-text-rgb), 0.08)] flex items-center gap-5">
                    <div className="h-[70px] w-[70px] shrink-0 rounded-[1.25rem] bg-[var(--brand-gold)] text-[var(--brand-surface)] flex items-center justify-center shadow-lg shadow-orange-100">
                        <FiCreditCard size={30} strokeWidth={2.5} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--brand-muted)] mb-1">Total Amount</p>
                        <h2 className="text-2xl font-black leading-none text-[var(--brand-text)]">{formatCurrency(totalAmount)}</h2>
                        <p className="text-xs text-[var(--brand-muted)] mt-2 font-medium">Shop orders only</p>
                    </div>
                </div>
                <div className="min-h-[132px] bg-[var(--brand-surface)] p-5 rounded-2xl border border-[var(--brand-border)] shadow-[0_2px_8px_rgba(var(--brand-text-rgb), 0.08)] flex items-center gap-5">
                    <div className="h-[70px] w-[70px] shrink-0 rounded-[1.25rem] bg-gradient-to-br from-[var(--brand-primary-dark)] to-[var(--brand-accent)] text-[var(--brand-surface)] flex items-center justify-center shadow-lg shadow-purple-200">
                        <FiDollarSign size={30} strokeWidth={2.5} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--brand-muted)] mb-1">Today Amount</p>
                        <h2 className="text-2xl font-black leading-none text-[var(--brand-text)]">{formatCurrency(totalAmountToday)}</h2>
                        <p className="text-xs text-[var(--brand-muted)] mt-2 font-medium">Shop orders only</p>
                    </div>
                </div>
                <div className="min-h-[132px] bg-[var(--brand-surface)] p-5 rounded-2xl border border-[var(--brand-border)] shadow-[0_2px_8px_rgba(var(--brand-text-rgb), 0.08)] flex items-center gap-5">
                    <div className="h-[70px] w-[70px] shrink-0 rounded-[1.25rem] bg-[var(--brand-primary-light)] text-[var(--brand-surface)] flex items-center justify-center shadow-lg shadow-emerald-100">
                        <FiShoppingBag size={30} strokeWidth={2.5} />
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-bold text-[var(--brand-muted)] mb-1">Order Count Today</p>
                        <h2 className="text-2xl font-black leading-none text-[var(--brand-text)]">{todayInvoices.length}</h2>
                        <p className="text-xs text-[var(--brand-muted)] mt-2 font-medium">Shop orders only</p>
                    </div>
                </div>
              
            </div>

            {/* Invoices Table */}
            <div className="bg-[var(--brand-surface)] rounded-[2rem] border border-[var(--brand-border)] shadow-sm overflow-hidden">
                <div className="p-7 flex flex-col md:flex-row md:items-center justify-between gap-5">
                    <div className="relative w-full md:w-72">
                        <FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--brand-muted)]" />
                        <input
                            type="text"
                            placeholder="Order ID or customer..."
                            value={searchTerm}
                            onChange={(event) => setSearchTerm(event.target.value)}
                            className="pl-12 pr-10 py-2.5 bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-xl outline-none focus:bg-[var(--brand-surface)] focus:border-[var(--brand-info)] transition-all text-sm w-full"
                        />
                        {searchTerm && (
                            <button
                                type="button"
                                onClick={() => setSearchTerm("")}
                                title="Clear search"
                                aria-label="Clear search"
                                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--brand-muted)] hover:text-[var(--brand-text)] rounded-full hover:bg-[var(--brand-border)] transition-colors"
                            >
                                <FiX size={16} />
                            </button>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-2">
                        <div className="flex items-center gap-1 p-1 bg-[var(--brand-surface)] rounded-xl border border-[var(--brand-border)]">
                        <div className="flex items-center gap-2 px-2 border-r border-[var(--brand-border)]">
                            <FiFilter className="text-[var(--brand-muted)]" size={16} />
                            <CustomSelect
                                value={statusFilter}
                                onChange={(event) => setStatusFilter(event.target.value)}
                                aria-label="Filter orders by payment status"
                                className="bg-transparent text-xs font-bold text-[var(--brand-text)] outline-none cursor-pointer"
                            >
                                <option value="all">All</option>
                                <option value="paid">Paid</option>
                                <option value="pending">Pending</option>
                                <option value="overdue">Overdue</option>
                            </CustomSelect>
                        </div>
                            <button
                            type="button"
                            title="Card view"
                            aria-label="Card view"
                            onClick={() => setViewMode("card")}
                            className={`p-2.5 rounded-lg transition-all ${viewMode === "card" ? "bg-[var(--brand-surface)] text-[var(--brand-info)] shadow-sm" : "text-[var(--brand-muted)] hover:text-[var(--brand-text)]"}`}
                        >
                            <FiGrid size={18} />
                            </button>
                            <button
                            type="button"
                            title="Table view"
                            aria-label="Table view"
                            onClick={() => setViewMode("table")}
                            className={`p-2.5 rounded-lg transition-all ${viewMode === "table" ? "bg-[var(--brand-surface)] text-[var(--brand-info)] shadow-sm" : "text-[var(--brand-muted)] hover:text-[var(--brand-text)]"}`}
                        >
                            <FiList size={18} />
                            </button>
                        </div>
                        <button
                        onClick={() => navigate("/admin/orders/shop-create")}
                        className="flex items-center gap-2 px-6 py-3 bg-[var(--brand-primary-dark)] hover:bg-[var(--brand-primary-dark)] text-[var(--brand-surface)] rounded-md text-sm font-bold transition-all shadow-lg shadow-purple-200"
                        >
                            <FiPlus /> Create New Order
                        </button>
                    </div>
                </div>
            </div>

            <div className="bg-[var(--brand-surface)] rounded-[2rem] border border-[var(--brand-surface)] shadow-sm overflow-hidden">
                {viewMode === "table" ? (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                        <thead>
                            <tr className="bg-[var(--brand-primary-dark)] text-[var(--brand-gold)]">
                                <th className="px-6 py-5 w-12 rounded-tl-[2rem]">
                                    <input type="checkbox" aria-label="Select all orders" className="h-4 w-4 accent-[var(--brand-gold)]" />
                                </th>
                                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-wider">Order ID</th>
                                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-wider">Customer</th>
                                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-wider">Amount</th>
                                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-wider">Payment</th>
                                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-wider">Status</th>
                                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-wider">Order Date</th>
                                <th className="px-6 py-5 text-[10px] font-black uppercase tracking-wider text-right rounded-tr-[2rem]">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-[var(--brand-surface)]">
                            {paginatedInvoices.map((inv) => (
                                <tr key={inv.id} className="hover:bg-[var(--brand-info)]/20 transition-colors group">
                                    <td className="px-6 py-6">
                                        <input type="checkbox" aria-label={`Select ${inv.id}`} className="h-4 w-4 accent-[var(--brand-primary-dark)]" />
                                    </td>
                                    <td className="px-6 py-6 text-xs font-bold text-[var(--brand-text)]">{inv.id}</td>
                                    <td className="px-6 py-6 text-xs font-bold text-[var(--brand-text)]">{inv.customer}</td>
                                    <td className="px-6 py-6 text-xs font-bold text-[var(--brand-text)]">{formatCurrency(inv.amount)}</td>
                                    <td className="px-6 py-6">
                                        <div className="flex items-center gap-2 text-[10px] font-bold text-[var(--brand-muted)]">
                                            <FiCreditCard /> {inv.method}
                                        </div>
                                    </td>
                                    <td className="px-6 py-6">
                                        <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest ${getStatusStyle(inv.status)}`}>
                                            {inv.status}
                                        </span>
                                    </td>
                                    <td className="px-6 py-6 text-[11px] text-[var(--brand-muted)]">{inv.date}</td>
                                    <td className="px-6 py-6">
                                        <div className="flex items-center justify-end gap-2">
                                            <button onClick={() => navigate(`/admin/orders/${inv.orderId}`)} className="p-2 text-[var(--brand-info)] hover:bg-[var(--brand-info)] rounded-lg transition-all" title="View order" aria-label={`View order ${inv.id}`}>
                                                <FiEye size={16} />
                                            </button>
                                           
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {filteredInvoices.length === 0 && (
                                <tr>
                                    <td colSpan="8" className="px-8 py-12 text-center text-sm text-[var(--brand-muted)]">
                                        No Shop orders found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                        </table>
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 p-6 bg-[var(--brand-surface)]/40">
                        {paginatedInvoices.map((inv) => (
                            <article key={inv.id} className="bg-[var(--brand-surface)] border border-[var(--brand-border)] rounded-2xl p-5 space-y-5 shadow-sm hover:-translate-y-0.5 hover:shadow-lg transition-all">
                                <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--brand-surface)]">
                                    <div>
                                        <p className="text-[10px] font-black text-[var(--brand-muted)] uppercase tracking-[0.16em]">Shop Order</p>
                                        <h3 className="text-lg font-black text-[var(--brand-text)] mt-1">{inv.id}</h3>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        <input type="checkbox" aria-label={`Select ${inv.id}`} className="h-4 w-4 accent-[var(--brand-primary-dark)]" />
                                        <span className={`px-3 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest whitespace-nowrap ${getStatusStyle(inv.status)}`}>
                                            {inv.status}
                                        </span>
                                    </div>
                                </div>
                                <div className="grid grid-cols-2 gap-4 text-sm">
                                    <div>
                                        <p className="text-[10px] font-bold text-[var(--brand-muted)] uppercase tracking-wider">Customer</p>
                                        <p className="font-bold text-[var(--brand-text)] mt-1 truncate">{inv.customer}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-[var(--brand-muted)] uppercase tracking-wider">Payment</p>
                                        <p className="font-bold text-[var(--brand-text)] mt-1 truncate">{inv.method}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-[var(--brand-muted)] uppercase tracking-wider">Order Date</p>
                                        <p className="text-[var(--brand-muted)] mt-1">{inv.date}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold text-[var(--brand-muted)] uppercase tracking-wider">Amount</p>
                                        <p className="text-lg font-black text-[var(--brand-text)] mt-0.5">{formatCurrency(inv.amount)}</p>
                                    </div>
                                </div>
                                <div className="flex justify-end gap-2 pt-3 border-t border-[var(--brand-surface)]">
                                    <button onClick={() => navigate(`/admin/orders/${inv.orderId}`)} className="p-2 text-[var(--brand-info)] hover:bg-[var(--brand-info)] rounded-lg transition-all" title="View order" aria-label={`View order ${inv.id}`}>
                                        <FiEye size={16} />
                                    </button>
                                    <button className="p-2 text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] rounded-lg transition-all" title="More actions" aria-label={`More actions for ${inv.id}`}>
                                        <FiMoreVertical size={16} />
                                    </button>
                                </div>
                            </article>
                        ))}
                        {filteredInvoices.length === 0 && (
                            <p className="col-span-full px-8 py-12 text-center text-sm text-[var(--brand-muted)]">No Shop orders found.</p>
                        )}
                    </div>
                )}
                {totalPages > 1 && (
                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--brand-surface)] px-6 py-4">
                        <p className="text-xs font-semibold text-[var(--brand-muted)]">
                            Showing {(currentPage - 1) * itemsPerPage + 1}-{Math.min(currentPage * itemsPerPage, filteredInvoices.length)} of {filteredInvoices.length}
                        </p>
                        <div className="flex items-center gap-1">
                            <button
                                type="button"
                                onClick={() => setCurrentPage((page) => Math.max(page - 1, 1))}
                                disabled={currentPage === 1}
                                aria-label="Previous page"
                                className="p-2 rounded-lg border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <FiChevronLeft size={16} />
                            </button>
                            {Array.from({ length: totalPages }, (_, index) => index + 1).map((page) => (
                                <button
                                    type="button"
                                    key={page}
                                    onClick={() => setCurrentPage(page)}
                                    className={`min-w-9 h-9 px-2 rounded-lg border text-xs font-bold transition-colors ${currentPage === page ? "bg-[var(--brand-primary-dark)] border-[var(--brand-primary-dark)] text-[var(--brand-surface)]" : "border-[var(--brand-border)] text-[var(--brand-text)] hover:bg-[var(--brand-surface)]"}`}
                                >
                                    {page}
                                </button>
                            ))}
                            <button
                                type="button"
                                onClick={() => setCurrentPage((page) => Math.min(page + 1, totalPages))}
                                disabled={currentPage === totalPages}
                                aria-label="Next page"
                                className="p-2 rounded-lg border border-[var(--brand-border)] text-[var(--brand-muted)] hover:bg-[var(--brand-surface)] disabled:cursor-not-allowed disabled:opacity-40"
                            >
                                <FiChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Billing;
