import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field } from "../components/Field";

export function AdminEmployeesPage() {
  const [employees, setEmployees] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    fullName: "",
    departmentId: ""
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [usersRes, deptRes] = await Promise.all([
        api.get("/employees"),
        api.get("/departments")
      ]);
      setEmployees(usersRes.employees || []);
      setDepartments(deptRes.departments || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleAddEmployee(e) {
    e.preventDefault();
    setError("");

    if (!formData.fullName.trim()) {
      setError("Employee name is required");
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await api.post("/employees", {
        fullName: formData.fullName.trim(),
        departmentId: formData.departmentId || null
      });

      setEmployees([...employees, response.employee]);
      setFormData({ fullName: "", departmentId: "" });
      setShowForm(false);
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRemoveEmployee(employee) {
    setError("");

    const confirmed = window.confirm(`Remove ${employee.full_name}? This will deactivate them (time entries remain).`);
    if (!confirmed) return;

    try {
      await api.delete(`/employees/${employee.id}`);
      setEmployees((current) => current.filter((item) => item.id !== employee.id));
    } catch (err) {
      setError(err.message);
    }
  }

  if (isLoading) {
    return <div className="loading-screen">Loading...</div>;
  }

  const selectableDepartments = departments.filter((dept) => String(dept.code || "").toUpperCase() !== "ADMIN");

  const employeeRows = employees;

  return (
    <div className="stack">
      <Card>
        <div className="stack">
          <h2>Manage Employees</h2>

          {error && <p className="error-text">{error}</p>}

          {!showForm && (
            <Button onClick={() => setShowForm(true)} variant="primary">
              + Add New Employee
            </Button>
          )}

          {showForm && (
            <form className="stack" onSubmit={handleAddEmployee}>
              <h3>Add New Employee</h3>

              <Field label="Employee Name *">
                <input
                  type="text"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  placeholder="Enter full name"
                  disabled={isSubmitting}
                />
              </Field>

              <Field label="Department">
                <select
                  value={formData.departmentId}
                  onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                  disabled={isSubmitting}
                >
                  <option value="">-- No Department --</option>
                  {selectableDepartments.map((dept) => (
                    <option key={dept.id} value={dept.id}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </Field>

              <div style={{ display: "flex", gap: "0.5rem" }}>
                <Button type="submit" variant="primary" disabled={isSubmitting}>
                  {isSubmitting ? "Creating..." : "Create Employee"}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => {
                    setShowForm(false);
                    setFormData({ fullName: "", departmentId: "" });
                  }}
                  disabled={isSubmitting}
                >
                  Cancel
                </Button>
              </div>
            </form>
          )}

          <div>
            <h3>Active Employees ({employeeRows.length})</h3>

            {employeeRows.length === 0 ? (
              <p style={{ color: "#666" }}>No employees added yet.</p>
            ) : (
              <div style={{ overflowX: "auto" }}>
                <table
                  style={{
                    width: "100%",
                    borderCollapse: "collapse",
                    fontSize: "0.9rem"
                  }}
                >
                  <thead>
                    <tr style={{ borderBottom: "2px solid #ddd" }}>
                      <th style={{ padding: "0.5rem", textAlign: "left" }}>Name</th>
                      <th style={{ padding: "0.5rem", textAlign: "left" }}>Department</th>
                      <th style={{ padding: "0.5rem", textAlign: "left" }}>Status</th>
                      <th style={{ padding: "0.5rem", textAlign: "left" }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {employeeRows.map((emp) => (
                      <tr key={emp.id} style={{ borderBottom: "1px solid #eee" }}>
                        <td style={{ padding: "0.5rem" }}>{emp.full_name}</td>
                        <td style={{ padding: "0.5rem" }}>
                          {emp.department_name || "—"}
                        </td>
                        <td style={{ padding: "0.5rem" }}>
                          {emp.is_active ? (
                            <span style={{ color: "green" }}>Active</span>
                          ) : (
                            <span style={{ color: "red" }}>Inactive</span>
                          )}
                        </td>
                        <td style={{ padding: "0.5rem" }}>
                          <Button
                            variant="secondary"
                            onClick={() => handleRemoveEmployee(emp)}
                            disabled={isSubmitting}
                          >
                            Remove
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </Card>
    </div>
  );
}
