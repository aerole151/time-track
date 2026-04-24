import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field } from "../components/Field";

const defaultForm = {
  salesOrderId: "",
  productionNumber: "",
  description: "",
  status: "active",
  departmentIds: []
};

export function AdminProductionNumbersPage() {
  const [salesOrders, setSalesOrders] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [productionNumbers, setProductionNumbers] = useState([]);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const [salesOrderResponse, departmentResponse, productionResponse] = await Promise.all([
        api.get("/admin/sales-orders"),
        api.get("/departments"),
        api.get("/admin/production-numbers")
      ]);
      setSalesOrders(salesOrderResponse.salesOrders);
      setDepartments(departmentResponse.departments.filter((department) => department.production_number_mode !== "hidden"));
      setProductionNumbers(productionResponse.productionNumbers);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");

    try {
      if (editingId) {
        await api.patch(`/admin/production-numbers/${editingId}`, form);
      } else {
        await api.post("/admin/production-numbers", form);
      }

      setForm(defaultForm);
      setEditingId(null);
      load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  function toggleDepartment(departmentId) {
    setForm((current) => ({
      ...current,
      departmentIds: current.departmentIds.includes(departmentId)
        ? current.departmentIds.filter((item) => item !== departmentId)
        : [...current.departmentIds, departmentId]
    }));
  }

  return (
    <div className="stack">
      <Card title={editingId ? "Edit Production Number" : "Create Production Number"}>
        <form className="stack" onSubmit={handleSubmit}>
          <Field label="Sales Order">
            <select value={form.salesOrderId} onChange={(event) => setForm({ ...form, salesOrderId: event.target.value })}>
              <option value="">Select one</option>
              {salesOrders.map((salesOrder) => (
                <option key={salesOrder.id} value={salesOrder.id}>
                  {salesOrder.sales_order_number}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Production Number">
            <input value={form.productionNumber} onChange={(event) => setForm({ ...form, productionNumber: event.target.value })} />
          </Field>
          <Field label="Description">
            <input value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
              {["active", "inactive", "archived"].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </Field>
          <div className="checkbox-grid">
            {departments.map((department) => (
              <label key={department.id} className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.departmentIds.includes(department.id)}
                  onChange={() => toggleDepartment(department.id)}
                />
                <span>{department.name}</span>
              </label>
            ))}
          </div>
          <Button type="submit" block>
            {editingId ? "Update Production Number" : "Save Production Number"}
          </Button>
          {editingId && (
            <Button
              type="button"
              block
              variant="secondary"
              onClick={() => {
                setEditingId(null);
                setForm(defaultForm);
              }}
            >
              Cancel edit
            </Button>
          )}
        </form>
      </Card>

      <Card title="Current Production Numbers">
        <div className="list">
          {productionNumbers.map((item) => (
            <button
              key={item.id}
              className="list-item list-item--button"
              type="button"
              onClick={() => {
                const assignableDepartmentIds = new Set(departments.map((department) => department.id));
                setEditingId(item.id);
                setForm({
                  salesOrderId: item.sales_order_id,
                  productionNumber: item.production_number,
                  description: item.description || "",
                  status: item.status,
                  departmentIds: (item.department_ids || []).filter((departmentId) =>
                    assignableDepartmentIds.has(departmentId)
                  )
                });
              }}
            >
              <strong>
                {item.sales_order_number} - {item.production_number}
              </strong>
              <span>{item.description || "No description"}</span>
            </button>
          ))}
          {error && <p className="error-text">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
