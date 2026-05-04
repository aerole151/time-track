import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { api } from "../api/client";
import { Card } from "../components/Card";

export function SalesOrderSelectionPage() {
  const { departmentCode } = useParams();
  const [departments, setDepartments] = useState([]);
  const [salesOrders, setSalesOrders] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const departmentResponse = await api.get("/departments");
        setDepartments(departmentResponse.departments);
        const currentDepartment = departmentResponse.departments.find((item) => item.code === departmentCode);

        if (!currentDepartment) {
          setError("Department not found");
          return;
        }

        const salesOrderResponse = await api.get(`/employee/active-sales-orders?departmentId=${currentDepartment.id}`);
        setSalesOrders(salesOrderResponse.salesOrders);
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    load();
  }, [departmentCode]);

  const currentDepartment = departments.find((item) => item.code === departmentCode);

  return (
    <div className="stack">
      <Card>
        <div className="selected-banner selected-banner--soft">
          <div>
            <span className="selected-banner__label">Department</span>
            <strong>{currentDepartment?.name || departmentCode}</strong>
            <p>{salesOrders.length} active Sales Orders available</p>
          </div>
        </div>
      </Card>
      <Card title={`${currentDepartment?.name || departmentCode} Sales Orders`} subtitle="Tap a Sales Order to log time">
        <div className="list">
          {salesOrders.map((salesOrder) => (
            <Link
              key={salesOrder.id}
              className="list-item list-item--interactive"
              to={`/app/department/${departmentCode}/sales-orders/${salesOrder.id}/entry`}
              state={{ salesOrder, department: currentDepartment }}
            >
              <strong>{salesOrder.sales_order_number}</strong>
              <span>{salesOrder.customer_name}</span>
              <small>{salesOrder.customer_name}</small>
              <small className="list-item__cta">Tap to open this Sales Order</small>
            </Link>
          ))}
          {!salesOrders.length && <p className="muted">No active Sales Orders for this department.</p>}
          {error && <p className="error-text">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
