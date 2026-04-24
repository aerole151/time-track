import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field } from "../components/Field";

const defaultForm = {
  salesOrderNumber: "",
  customerName: "",
  jobName: "",
  status: "active",
  estimatedHours: ""
};

export function AdminSalesOrdersPage() {
  const [salesOrders, setSalesOrders] = useState([]);
  const [form, setForm] = useState(defaultForm);
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState("");

  async function load() {
    try {
      const response = await api.get("/admin/sales-orders");
      setSalesOrders(response.salesOrders);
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
      const payload = {
        ...form,
        estimatedHours: form.estimatedHours ? Number(form.estimatedHours) : null
      };

      if (editingId) {
        await api.patch(`/admin/sales-orders/${editingId}`, payload);
      } else {
        await api.post("/admin/sales-orders", payload);
      }

      setForm(defaultForm);
      setEditingId(null);
      load();
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="stack">
      <Card title={editingId ? "Edit Sales Order" : "Create Sales Order"}>
        <form className="stack" onSubmit={handleSubmit}>
          <Field label="Sales Order number">
            <input value={form.salesOrderNumber} onChange={(event) => setForm({ ...form, salesOrderNumber: event.target.value })} />
          </Field>
          <Field label="Customer">
            <input value={form.customerName} onChange={(event) => setForm({ ...form, customerName: event.target.value })} />
          </Field>
          <Field label="Job name">
            <input value={form.jobName} onChange={(event) => setForm({ ...form, jobName: event.target.value })} />
          </Field>
          <Field label="Status">
            <select value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
              {["draft", "active", "inactive", "completed", "archived"].map((status) => (
                <option key={status} value={status}>
                  {status}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Estimated hours">
            <input value={form.estimatedHours} onChange={(event) => setForm({ ...form, estimatedHours: event.target.value })} />
          </Field>
          <Button type="submit" block>
            {editingId ? "Update Sales Order" : "Save Sales Order"}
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

      <Card title="Current Sales Orders">
        <div className="list">
          {salesOrders.map((salesOrder) => (
            <button
              key={salesOrder.id}
              className="list-item list-item--button"
              type="button"
              onClick={() => {
                setEditingId(salesOrder.id);
                setForm({
                  salesOrderNumber: salesOrder.sales_order_number,
                  customerName: salesOrder.customer_name,
                  jobName: salesOrder.job_name,
                  status: salesOrder.status,
                  estimatedHours: salesOrder.estimated_hours || ""
                });
              }}
            >
              <strong>{salesOrder.sales_order_number}</strong>
              <span>
                {salesOrder.job_name} - {salesOrder.status}
              </span>
            </button>
          ))}
          {error && <p className="error-text">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
