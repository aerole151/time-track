import { Link, Outlet } from "react-router-dom";
import { BrandLogo } from "../components/BrandLogo";

export function AppShell({ user, onLogout }) {
  const navItems =
    user?.role === "admin"
      ? [
          { to: "/admin", label: "Admin" },
          { to: "/admin/employees", label: "Employees" },
          { to: "/admin/sales-orders", label: "Sales Orders" },
          { to: "/admin/production-numbers", label: "Production #" },
          { to: "/reports", label: "Reports" }
        ]
      : user?.role === "supervisor"
        ? [{ to: "/reports", label: "Reports" }]
        : [{ to: "/employee-selection", label: "Change User" }, { to: "/app/review", label: "My Hours" }];

  return (
    <div className="min-h-screen bg-white px-4 py-4 md:mx-auto md:max-w-5xl md:px-6 md:py-8">
      <header className="mb-6 flex flex-col gap-4 border-b border-slate-200 pb-4 md:flex-row md:items-center md:justify-between md:pb-5">
        <div className="flex flex-col items-start gap-3 md:flex-row md:items-center md:gap-4">
          <Link className="inline-flex" to="/app" aria-label="Go to app home">
            <BrandLogo compact />
          </Link>
          <div className="flex flex-col gap-0.5">
            <p className="text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Production Hours</p>
            <h1 className="m-0 text-[1.15rem] font-bold leading-tight text-slate-900 md:text-[1.35rem]">
              Welcome, {user?.role === "admin" ? "Upstream Data Admin" : user?.full_name || "Worker"}
            </h1>
            <p className="text-sm text-slate-500 md:text-base">Simple shop-floor time tracking for active Sales Orders</p>
          </div>
        </div>
        <button
          className="self-start rounded-full border border-slate-200 bg-slate-50 px-5 py-3 text-base font-semibold text-sky-700 transition hover:border-sky-200 hover:bg-sky-50 md:self-auto md:border-0 md:bg-transparent md:px-0 md:py-0 md:text-base"
          onClick={onLogout}
          type="button"
        >
          Sign out
        </button>
      </header>
      <nav className="mb-4 flex gap-2 overflow-x-auto pb-1">
        {navItems.map((item) => (
          <Link
            key={item.to}
            className="whitespace-nowrap rounded-full border border-slate-200 bg-white px-5 py-3.5 text-base font-bold text-slate-700 transition hover:border-sky-200 hover:text-sky-700"
            to={item.to}
          >
            {item.label}
          </Link>
        ))}
      </nav>
      <main className="flex flex-col gap-4">
        <Outlet />
      </main>
    </div>
  );
}
