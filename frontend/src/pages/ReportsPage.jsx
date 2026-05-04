import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { Card } from "../components/Card";

function formatHours(value) {
  return `${Number(value || 0).toFixed(2)} h`;
}

export function ReportsPage() {
  const [salesOrders, setSalesOrders] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await api.get("/reports/sales-orders");
        setSalesOrders(response.salesOrders);
      } catch (requestError) {
        setError(requestError.message);
      }
    }

    load();
  }, []);

  return (
    <Card title="Sales order reports" subtitle="Open a sales order for labor totals, estimates, and drill-down detail">
      <div className="flex flex-col gap-3">
        {!salesOrders.length && !error && (
          <p className="muted m-0 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-slate-600">
            No sales orders in this report list yet.
          </p>
        )}

        {salesOrders.map((salesOrder) => {
          const variance = Number(salesOrder.variance_hours || 0);
          const varianceLabel =
            salesOrder.estimated_hours === null
              ? "No estimate"
              : variance > 0
                ? `${formatHours(variance)} over`
                : variance < 0
                  ? `${formatHours(Math.abs(variance))} under`
                  : "On estimate";

          const customerLine = String(salesOrder.customer_name || "").trim() || "—";

          return (
            <Link
              key={salesOrder.id}
              className="report-index__card block rounded-[18px] border border-slate-200 bg-white p-4 shadow-[0_8px_18px_rgba(20,33,43,0.03)] transition hover:border-sky-300 hover:shadow-[0_12px_28px_rgba(20,33,43,0.06)]"
              to={`/reports/sales-orders/${salesOrder.id}`}
            >
              <div className="flex flex-col gap-3">
                <div className="flex flex-col gap-1 border-b border-slate-100 pb-3 md:flex-row md:items-baseline md:justify-between md:gap-4">
                  <div className="min-w-0">
                    <strong className="block truncate text-lg font-bold text-slate-900">
                      {salesOrder.sales_order_number}
                    </strong>
                    <span className="block text-sm font-medium text-slate-600">{customerLine}</span>
                  </div>
                  <span className="shrink-0 text-xs font-bold uppercase tracking-wider text-slate-400">
                    {salesOrder.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:items-stretch">
                  <div className="flex min-h-[4.25rem] flex-col justify-center gap-0.5 rounded-2xl bg-slate-50 px-3 py-2.5">
                    <span className="text-[0.7rem] font-bold uppercase tracking-[0.06em] text-slate-500">Actual</span>
                    <strong className="text-base tabular-nums text-slate-900">{formatHours(salesOrder.cumulative_hours)}</strong>
                  </div>
                  <div className="flex min-h-[4.25rem] flex-col justify-center gap-0.5 rounded-2xl bg-slate-50 px-3 py-2.5">
                    <span className="text-[0.7rem] font-bold uppercase tracking-[0.06em] text-slate-500">Estimate</span>
                    <strong className="text-base tabular-nums text-slate-900">
                      {salesOrder.estimated_hours === null ? "—" : formatHours(salesOrder.estimated_hours)}
                    </strong>
                  </div>
                  <div className="flex min-h-[4.25rem] flex-col justify-center gap-0.5 rounded-2xl bg-slate-50 px-3 py-2.5">
                    <span className="text-[0.7rem] font-bold uppercase tracking-[0.06em] text-slate-500">Today</span>
                    <strong className="text-base tabular-nums text-slate-900">{formatHours(salesOrder.hours_today)}</strong>
                  </div>
                  <div className="flex min-h-[4.25rem] flex-col justify-center gap-0.5 rounded-2xl bg-slate-50 px-3 py-2.5">
                    <span className="text-[0.7rem] font-bold uppercase tracking-[0.06em] text-slate-500">vs estimate</span>
                    <strong
                      className={`text-base font-bold tabular-nums ${
                        variance > 0 ? "text-rose-600" : variance < 0 ? "text-emerald-700" : "text-slate-900"
                      }`}
                    >
                      {varianceLabel}
                    </strong>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}

        {error && <p className="error-text">{error}</p>}
      </div>
    </Card>
  );
}
