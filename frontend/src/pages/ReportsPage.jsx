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
    <Card title="Sales Order Reports" subtitle="Open a Sales Order to view total labor hours">
      <div className="flex flex-col gap-3">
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

          return (
            <Link
              key={salesOrder.id}
              className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-[0_8px_18px_rgba(20,33,43,0.03)] transition hover:border-sky-200"
              to={`/reports/sales-orders/${salesOrder.id}`}
            >
              <div className="flex flex-col gap-2">
                <div>
                  <strong className="block text-base text-slate-900">{salesOrder.sales_order_number}</strong>
                  <span className="text-sm text-slate-600">{salesOrder.job_name}</span>
                </div>
                <div className="grid grid-cols-2 gap-2 text-sm md:grid-cols-4">
                  <div className="rounded-2xl bg-slate-50 px-3 py-2">
                    <span className="block text-slate-500">Actual</span>
                    <strong>{formatHours(salesOrder.cumulative_hours)}</strong>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-3 py-2">
                    <span className="block text-slate-500">Estimate</span>
                    <strong>{salesOrder.estimated_hours === null ? "None" : formatHours(salesOrder.estimated_hours)}</strong>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-3 py-2">
                    <span className="block text-slate-500">Today</span>
                    <strong>{formatHours(salesOrder.hours_today)}</strong>
                  </div>
                  <div className="rounded-2xl bg-slate-50 px-3 py-2">
                    <span className="block text-slate-500">Status</span>
                    <strong className={variance > 0 ? "text-rose-600" : "text-emerald-700"}>{varianceLabel}</strong>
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
