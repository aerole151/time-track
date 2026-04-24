import { Link } from "react-router-dom";
import { Card } from "../components/Card";
import { NavTabs } from "../components/NavTabs";

function AdminActionCard({ to, code, title, description }) {
  return (
    <Link
      className="flex min-h-[104px] flex-col gap-1 rounded-[20px] border border-slate-200 bg-white px-4 py-4 shadow-[0_10px_24px_rgba(20,33,43,0.04)] transition hover:border-sky-200 hover:shadow-[0_12px_26px_rgba(0,174,239,0.12)]"
      to={to}
    >
      <span className="inline-flex w-fit min-w-14 items-center justify-center rounded-full bg-sky-50 px-2.5 py-1 text-[0.82rem] font-extrabold tracking-[0.04em] text-sky-700">
        {code}
      </span>
      <strong className="text-lg text-slate-900">{title}</strong>
      <span className="text-sm text-slate-500">{description}</span>
    </Link>
  );
}

export function AdminDashboardPage() {
  return (
    <div className="flex flex-col gap-4">
      <NavTabs
        items={[
          { to: "/admin", label: "Overview" },
          { to: "/admin/sales-orders", label: "Sales Orders" },
          { to: "/admin/production-numbers", label: "Production Numbers" },
          { to: "/reports", label: "Reports" }
        ]}
      />
      <Card title="Admin" subtitle="Add and manage the records workers use">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <AdminActionCard
            to="/admin/sales-orders"
            code="SO"
            title="Add Sales Order"
            description="Create, edit, activate, or archive Sales Orders"
          />
          <AdminActionCard
            to="/admin/production-numbers"
            code="PN"
            title="Add Production Number"
            description="Assign Production Numbers under each Sales Order"
          />
          <AdminActionCard to="/reports" code="RP" title="View Reports" description="Open Sales Order totals and reporting screens" />
        </div>
      </Card>
    </div>
  );
}
