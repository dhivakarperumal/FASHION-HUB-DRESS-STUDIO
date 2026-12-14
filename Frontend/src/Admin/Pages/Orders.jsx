import { useEffect, useMemo, useState } from "react";
import { Search, ShoppingBag, RotateCw } from "lucide-react";
import api from "../../api";
import { formatCurrency } from "../../utils/currency";

const ORDER_VIEWS = {
  new: { title: "New Orders", status: "new", empty: "No new orders found." },
  all: { title: "All Orders", status: "all", empty: "No orders found." },
  delivered: { title: "Delivered Orders", status: "delivered", empty: "No delivered orders found." },
  cancelled: { title: "Cancelled Orders", status: "cancelled", empty: "No cancelled orders found." },
};

const statusClassName = (status) => {
  const normalized = String(status || "").toLowerCase();
  if (["delivered", "completed"].includes(normalized)) {
    return "bg-emerald-50 text-emerald-700";
  }
  if (["cancelled", "canceled"].includes(normalized)) {
    return "bg-rose-50 text-rose-700";
  }
  if (["shipped", "dispatched"].includes(normalized)) {
    return "bg-sky-50 text-sky-700";
  }
  if (["processing", "confirmed", "tailoring"].includes(normalized)) {
    return "bg-amber-50 text-amber-700";
  }
  return "bg-teal-50 text-teal-700";
};

const formatDate = (dateValue) => {
  if (!dateValue) return "—";
  const date = new Date(dateValue);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
};

const Orders = ({ view = "all" }) => {
  const config = ORDER_VIEWS[view] || ORDER_VIEWS.all;
  const [response, setResponse] = useState({ key: "", orders: [], error: "" });
  const [search, setSearch] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const requestKey = `${config.status}:${refreshKey}`;
  const loading = response.key !== requestKey;
  const orders = response.orders;
  const error = loading ? "" : response.error;

  useEffect(() => {
    let active = true;
    api.get("/orders", { params: { status: config.status } })
      .then(({ data }) => {
        if (!Array.isArray(data)) {
          throw new Error("The orders response was not a list.");
        }
        if (active) setResponse({ key: requestKey, orders: data, error: "" });
      })
      .catch((requestError) => {
        console.error("Could not load orders:", requestError);
        if (active) {
          setResponse({
            key: requestKey,
            orders: [],
            error: requestError.response?.data?.message || requestError.message || "Could not load orders.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [config.status, requestKey]);

  const filteredOrders = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return orders;
    return orders.filter((order) =>
      `${order.id ?? ""} ${order.customer_name ?? ""} ${order.status ?? ""}`
        .toLowerCase()
        .includes(query)
    );
  }, [orders, search]);

  return (
    <section className="space-y-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-teal-50 text-teal-700">
            <ShoppingBag size={21} />
          </span>
          <div>
            <h1 className="text-xl font-black text-slate-800">{config.title}</h1>
            <p className="mt-1 text-sm text-slate-500">Manage customer dress orders and fulfillment status.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <label className="relative min-w-0 flex-1 sm:w-64">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search order or customer"
              aria-label="Search orders"
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-teal-600 focus:bg-white"
            />
          </label>
          <button
            type="button"
            onClick={() => setRefreshKey((key) => key + 1)}
            disabled={loading}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            <RotateCw size={15} className={loading ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        {error ? (
          <div role="alert" className="p-8 text-center">
            <p className="font-bold text-rose-700">{error}</p>
            <button
              type="button"
              onClick={() => setRefreshKey((key) => key + 1)}
              className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-sm font-bold text-white hover:bg-teal-800"
            >
              Try again
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-[#064E3B] text-xs uppercase tracking-wide text-white">
                <tr>
                  <th className="px-5 py-4">Order ID</th>
                  <th className="px-5 py-4">Customer</th>
                  <th className="px-5 py-4">Order type</th>
                  <th className="px-5 py-4">Amount</th>
                  <th className="px-5 py-4">Status</th>
                  <th className="px-5 py-4">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr><td colSpan={6} className="px-5 py-12 text-center text-slate-500">Loading orders...</td></tr>
                ) : filteredOrders.length ? filteredOrders.map((order) => (
                  <tr key={order.id} className="hover:bg-slate-50">
                    <td className="whitespace-nowrap px-5 py-4 font-mono font-bold text-slate-800">#{order.id}</td>
                    <td className="px-5 py-4 font-semibold text-slate-700">{order.customer_name || "Guest Customer"}</td>
                    <td className="px-5 py-4 text-slate-600">{order.order_type || "Dress order"}</td>
                    <td className="whitespace-nowrap px-5 py-4 font-bold text-slate-800">{formatCurrency(Number(order.total_amount) || 0)}</td>
                    <td className="px-5 py-4">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-bold ${statusClassName(order.status)}`}>
                        {order.status || "Pending"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-4 text-slate-500">{formatDate(order.created_at)}</td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center text-slate-500">
                      {loading ? "Loading orders..." : config.empty}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  );
};

export default Orders;
