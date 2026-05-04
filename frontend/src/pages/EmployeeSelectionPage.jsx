import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";
import { Button } from "../components/Button";
import { Card } from "../components/Card";

export function EmployeeSelectionPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [employees, setEmployees] = useState([]);
  const [selectedDepartment, setSelectedDepartment] = useState(null);
  const [selectedEmployee, setSelectedEmployee] = useState(null);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  const DEFAULT_DEPT_STORAGE_KEY = "defaultDepartmentKey";
  const [defaultDeptKey, setDefaultDeptKey] = useState(() => {
    try {
      return localStorage.getItem(DEFAULT_DEPT_STORAGE_KEY);
    } catch {
      return null;
    }
  });

  const departments = [
    { key: "welding", label: "Welding", match: ["weld"] },
    { key: "fabrication", label: "Fabrication", match: ["fab", "fabric"] },
    { key: "engine", label: "Engine", match: ["eng", "engine"] },
    { key: "electrician", label: "Electrician", match: ["elec", "electr"] }
  ];

  const defaultDepartment = defaultDeptKey ? departments.find((dept) => dept.key === defaultDeptKey) || null : null;

  function applyDefaultDepartment(nextDefaultKey) {
    if (!nextDefaultKey) {
      localStorage.removeItem(DEFAULT_DEPT_STORAGE_KEY);
      setDefaultDeptKey(null);
      return;
    }

    localStorage.setItem(DEFAULT_DEPT_STORAGE_KEY, nextDefaultKey);
    setDefaultDeptKey(nextDefaultKey);
  }

  function employeeMatchesDepartment(emp, dept) {
    const name = String(emp?.department_name || "").toLowerCase();
    const code = String(emp?.department_code || "").toLowerCase();

    return dept.match.some((token) => name.includes(token) || code.includes(token));
  }

  useEffect(() => {
    async function loadEmployees() {
      try {
        const response = await api.get("/employees");
        const nextEmployees = response.employees || [];
        setEmployees(nextEmployees);

        // Optional URL override: /employee-selection?defaultDept=welding
        const defaultDeptParam = String(searchParams.get("defaultDept") || "").trim().toLowerCase();
        if (defaultDeptParam) {
          const matched = departments.find((dept) => dept.key === defaultDeptParam);
          if (matched) {
            applyDefaultDepartment(matched.key);
          }
          const nextParams = new URLSearchParams(searchParams);
          nextParams.delete("defaultDept");
          setSearchParams(nextParams, { replace: true });
        }

        const stored = localStorage.getItem("selectedEmployee");
        const storedEmployee = stored ? JSON.parse(stored) : null;
        const storedMatch = storedEmployee ? nextEmployees.find((emp) => emp.id === storedEmployee.id) : null;

        // Preselect first employee (or restore last selection) so the UI and state are aligned.
        if (storedMatch) {
          setSelectedEmployee(storedMatch);
          if (storedMatch.department_name) {
            const storedDept =
              departments.find((dept) => employeeMatchesDepartment(storedMatch, dept)) ||
              (storedMatch.department_name ? { key: "stored", label: storedMatch.department_name, match: [] } : null);
            setSelectedDepartment(storedDept);
          }
        } else if (nextEmployees.length > 0) {
          setSelectedEmployee(nextEmployees[0]);
        }

        // If this iPad has a default department, jump straight into it.
        if (!storedMatch && !selectedDepartment) {
          const nextDefault = defaultDeptKey ? departments.find((dept) => dept.key === defaultDeptKey) : null;
          if (nextDefault) {
            setSelectedDepartment(nextDefault);
            setSelectedEmployee(null);
          }
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }

    loadEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleSelectEmployee() {
    if (!selectedEmployee) {
      setError("Please select an employee");
      return;
    }

    // Store selected employee info in localStorage so it persists across page reloads
    localStorage.setItem("selectedEmployee", JSON.stringify(selectedEmployee));

    try {
      // Update server session so header + permissions reflect the selected employee.
      await api.post("/auth/select-employee", { employeeId: selectedEmployee.id });

      const target = selectedEmployee.department_id
        ? `/app/department/${selectedEmployee.department_code}/sales-orders`
        : "/app";

      // Force reload so the app re-fetches /auth/me and shows the correct name.
      window.location.assign(target);
    } catch (err) {
      setError(err.message);
    }
  }

  if (isLoading) {
    return <div className="loading-screen">Loading employees...</div>;
  }

  const trimmedSearch = search.trim().toLowerCase();

  const employeesInSelectedDepartment = selectedDepartment
    ? employees.filter((emp) => {
        if (selectedDepartment.match?.length) {
          return employeeMatchesDepartment(emp, selectedDepartment);
        }

        return String(emp.department_name || "").toLowerCase() === selectedDepartment.label.toLowerCase();
      })
    : [];

  const filteredEmployees = trimmedSearch
    ? employeesInSelectedDepartment.filter((emp) => {
        const haystack = `${emp.full_name || ""} ${emp.department_name || ""} ${emp.department_code || ""}`.toLowerCase();
        return haystack.includes(trimmedSearch);
      })
    : employeesInSelectedDepartment;

  return (
    <div className="auth-page">
      <Card className="auth-card auth-card--kiosk">
        <div className="stack">
          <div className="login-hero">
            <BrandLogo />
            <div className="login-hero__copy">
              <p className="eyebrow">Production Hours Tracker</p>
              <h1 className="login-hero__title">{selectedDepartment ? "Who are you?" : "Change user"}</h1>
              <p className="lede">
                {selectedDepartment
                  ? "Select your name to start entering time for today."
                  : "First pick your department, then select your name."}
              </p>

              {defaultDepartment ? (
                <div className="default-strip" role="status" aria-live="polite">
                  <div className="default-strip__copy">
                    <span className="default-strip__label">Default department (this iPad)</span>
                    <strong className="default-strip__value">{defaultDepartment.label}</strong>
                  </div>
                  <div className="default-strip__actions">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        applyDefaultDepartment(null);
                        setError("");
                        setSelectedDepartment(null);
                        setSelectedEmployee(null);
                        setSearch("");
                      }}
                    >
                      Clear default
                    </Button>
                  </div>
                </div>
              ) : selectedDepartment?.key ? (
                <div className="default-strip" role="status" aria-live="polite">
                  <div className="default-strip__copy">
                    <span className="default-strip__label">Default department (this iPad)</span>
                    <strong className="default-strip__value">{selectedDepartment.label}</strong>
                  </div>
                  <div className="default-strip__actions">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => {
                        applyDefaultDepartment(selectedDepartment.key);
                        setError("");
                      }}
                    >
                      Set as default
                    </Button>
                  </div>
                </div>
              ) : null}
            </div>
          </div>

          {!selectedDepartment ? (
            <div className="department-grid" role="list" aria-label="Departments">
              {departments.map((dept) => (
                <button
                  key={dept.key}
                  type="button"
                  className="department-tile"
                  onClick={() => {
                    setError("");
                    setSearch("");
                    setSelectedDepartment(dept);
                    setSelectedEmployee(null);
                  }}
                  role="listitem"
                >
                  <strong className="department-tile__title">
                    {dept.label}{" "}
                    {defaultDepartment?.key === dept.key ? <span className="department-tile__badge">Default</span> : null}
                  </strong>
                  <span className="department-tile__subtitle">Tap to continue</span>
                </button>
              ))}
            </div>
          ) : (
            <div className="employee-picker-layout">
              <div className="employee-picker">
                <div className="employee-picker__toolbar">
                  <div style={{ flex: 1 }}>
                    <label className="field__label" htmlFor="employee-search">
                      Search name
                    </label>
                    <input
                      id="employee-search"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder="Type a name (ex: Alex, Sam...)"
                      autoComplete="off"
                      inputMode="search"
                    />
                  </div>
                  <div className="employee-picker__count">
                    Dept <strong>{selectedDepartment.label}</strong> · Showing <strong>{filteredEmployees.length}</strong>
                    {defaultDepartment?.key === selectedDepartment.key ? (
                      <span className="default-chip" aria-label="Default department for this iPad">
                        Default
                      </span>
                    ) : null}
                  </div>
                </div>

                <div className="employee-picker__dept-action">
                  <div className="employee-picker__dept-buttons">
                    <Button
                      onClick={() => {
                        setSelectedDepartment(null);
                        setSelectedEmployee(null);
                        setSearch("");
                        setError("");
                      }}
                      variant="secondary"
                      block
                    >
                      Change department
                    </Button>
                  </div>
                </div>

                <div className="employee-picker__list" role="listbox" aria-label="Employees">
                  {filteredEmployees.length === 0 ? (
                    <div className="helper-strip">
                      No employees found for <strong>{selectedDepartment.label}</strong>.
                    </div>
                  ) : (
                    filteredEmployees.map((emp) => {
                      const selected = selectedEmployee?.id === emp.id;
                      return (
                        <button
                          key={emp.id}
                          type="button"
                          className={`employee-pill${selected ? " employee-pill--selected" : ""}`}
                          onClick={() => setSelectedEmployee(emp)}
                          role="option"
                          aria-selected={selected}
                        >
                          <div className="employee-pill__top">
                            <div className="employee-pill__name">{emp.full_name}</div>
                            {selected && <div className="employee-pill__badge">Selected</div>}
                          </div>
                          <div className="employee-pill__meta">
                            {emp.department_name ? emp.department_name : "No department"}{" "}
                            {emp.department_code ? `(${emp.department_code})` : ""}
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <div className="employee-picker__side">
                {selectedEmployee ? (
                  <div className="selected-banner">
                    <div>
                      <span className="selected-banner__label">Selected</span>
                      <strong className="employee-pill__name">{selectedEmployee.full_name}</strong>
                      <p className="employee-pill__meta">
                        {selectedEmployee.department_name ? selectedEmployee.department_name : "No department"}{" "}
                        {selectedEmployee.department_code ? `(${selectedEmployee.department_code})` : ""}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="helper-strip">Pick your name to continue.</div>
                )}

                <div className="sticky-action">
                  {selectedEmployee ? (
                    <div className="employee-picker__side-secondary">
                      <Button
                        type="button"
                        variant="secondary"
                        block
                        onClick={() => {
                          localStorage.removeItem("selectedEmployee");
                          setSelectedEmployee(null);
                          setError("");
                          api.post("/auth/reset-kiosk", {}).catch(() => {});
                        }}
                      >
                        Unselect employee
                      </Button>
                    </div>
                  ) : null}
                  <Button onClick={handleSelectEmployee} variant="primary" block disabled={!selectedEmployee || isLoading}>
                    Continue
                  </Button>
                </div>
              </div>
            </div>
          )}

          {error && <p className="error-text">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
