import { useEffect, useState } from "react";
import { Navigate, Outlet, Route, Routes, useParams, useSearchParams } from "react-router-dom";
import { api } from "./api/client";
import { AppShell } from "./layouts/AppShell";
import { AdminDashboardPage } from "./pages/AdminDashboardPage";
import { AdminEmployeesPage } from "./pages/AdminEmployeesPage";
import { AdminProductionNumbersPage } from "./pages/AdminProductionNumbersPage";
import { AdminSalesOrdersPage } from "./pages/AdminSalesOrdersPage";
import { DailyReviewPage } from "./pages/DailyReviewPage";
import { EmployeeHomePage } from "./pages/EmployeeHomePage";
import { EmployeeSelectionPage } from "./pages/EmployeeSelectionPage";
import { LoginPage } from "./pages/LoginPage";
import { ManualEntryPage } from "./pages/ManualEntryPage";
import { ProductionNumberSelectionPage } from "./pages/ProductionNumberSelectionPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SalesOrderEntryPage } from "./pages/SalesOrderEntryPage";
import { SalesOrderReportPage } from "./pages/SalesOrderReportPage";
import { SalesOrderSelectionPage } from "./pages/SalesOrderSelectionPage";
import { SupervisorDashboardPage } from "./pages/SupervisorDashboardPage";

function getHomePathForRole(role) {
  if (role === "admin") {
    return "/admin";
  }

  if (role === "supervisor") {
    return "/reports";
  }

  return "/app";
}

function ProtectedRoute({ user, roles }) {
  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={getHomePathForRole(user.role)} replace />;
  }

  return <Outlet />;
}

function TimerRedirect() {
  const { departmentCode, salesOrderId } = useParams();
  const [searchParams] = useSearchParams();
  const query = searchParams.toString();
  const suffix = query ? `?${query}` : "";

  return <Navigate to={`/app/department/${departmentCode}/sales-orders/${salesOrderId}/manual${suffix}`} replace />;
}

function DepartmentHomeRedirect() {
  const { departmentCode } = useParams();
  return <Navigate to={`/app/department/${departmentCode}/sales-orders`} replace />;
}

export default function App() {
  const [user, setUser] = useState(undefined);

  useEffect(() => {
    async function loadUser() {
      try {
        const response = await api.get("/auth/me");
        setUser(response.user);
      } catch (_error) {
        setUser(null);
      }
    }

    loadUser();
  }, []);

  if (user === undefined) {
    return <div className="loading-screen">Loading...</div>;
  }

  async function handleLogout() {
    try {
      await api.post("/auth/logout", {});
    } finally {
      setUser(null);
    }
  }

  return (
    <Routes>
      <Route
        path="/login"
        element={user ? <Navigate to={user.role === "admin" ? "/admin" : "/employee-selection"} replace /> : <LoginPage onLoggedIn={setUser} />}
      />

      <Route
        path="/employee-selection"
        element={user && user.role !== "admin" ? <EmployeeSelectionPage /> : user ? <Navigate to={getHomePathForRole(user.role)} replace /> : <Navigate to="/login" replace />}
      />

      <Route element={<ProtectedRoute user={user} />}>
        <Route element={<AppShell user={user} onLogout={handleLogout} />}>
          <Route
            path="/app"
            element={
              user?.role === "employee"
                ? user?.department_code
                  ? <Navigate to={`/app/department/${user.department_code}/sales-orders`} replace />
                  : <Navigate to="/employee-selection" replace />
                : <EmployeeHomePage />
            }
          />
          <Route path="/app/department/:departmentCode" element={<DepartmentHomeRedirect />} />
          <Route path="/app/department/:departmentCode/sales-orders" element={<SalesOrderSelectionPage />} />
          <Route path="/app/department/:departmentCode/sales-orders/:salesOrderId/entry" element={<SalesOrderEntryPage />} />
          <Route
            path="/app/department/:departmentCode/sales-orders/:salesOrderId/production-numbers"
            element={<ProductionNumberSelectionPage />}
          />
          <Route path="/app/department/:departmentCode/sales-orders/:salesOrderId/timer" element={<TimerRedirect />} />
          <Route path="/app/department/:departmentCode/sales-orders/:salesOrderId/manual" element={<ManualEntryPage />} />
          <Route path="/app/review" element={<DailyReviewPage user={user} />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute user={user} roles={["admin"]} />}>
        <Route element={<AppShell user={user} onLogout={handleLogout} />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/sales-orders" element={<AdminSalesOrdersPage />} />
          <Route path="/admin/production-numbers" element={<AdminProductionNumbersPage />} />
          <Route path="/admin/employees" element={<AdminEmployeesPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute user={user} roles={["admin", "supervisor"]} />}>
        <Route element={<AppShell user={user} onLogout={handleLogout} />}>
          <Route path="/supervisor" element={<SupervisorDashboardPage />} />
          <Route path="/reports" element={<ReportsPage />} />
          <Route path="/reports/sales-orders/:salesOrderId" element={<SalesOrderReportPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to={user ? (user.role === "admin" ? "/admin" : "/employee-selection") : "/login"} replace />} />
    </Routes>
  );
}
