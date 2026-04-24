import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field } from "../components/Field";
import { todayIso } from "../utils/time";

export function ManualEntryPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { departmentCode, salesOrderId } = useParams();
  const [searchParams] = useSearchParams();
  const [department, setDepartment] = useState(location.state?.department || null);
  const [salesOrder, setSalesOrder] = useState(location.state?.salesOrder || null);
  const [productionNumberId, setProductionNumberId] = useState(searchParams.get("productionNumberId"));
  const [productionNumber, setProductionNumber] = useState(location.state?.productionNumber || null);
  const [minutes, setMinutes] = useState(60);
  const [entryDate, setEntryDate] = useState(todayIso());
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function loadFallbackContext() {
      try {
        const departmentResponse = await api.get("/departments");
        const currentDepartment = departmentResponse.departments.find((item) => item.code === departmentCode);

        if (!currentDepartment) {
          setError("Department not found");
          return;
        }

        setDepartment((current) => current || currentDepartment);

        const salesOrderResponse = await api.get(`/employee/active-sales-orders?departmentId=${currentDepartment.id}`);
        const currentSalesOrder = salesOrderResponse.salesOrders.find((item) => item.id === salesOrderId);
        setSalesOrder((current) => current || currentSalesOrder || null);

        const currentProductionNumberId = searchParams.get("productionNumberId");
        setProductionNumberId(currentProductionNumberId);

        if (!currentProductionNumberId) {
          setProductionNumber(null);
          return;
        }

        const productionNumberResponse = await api.get(
          `/employee/production-numbers?salesOrderId=${salesOrderId}&departmentId=${currentDepartment.id}`
        );
        const currentProductionNumber = productionNumberResponse.productionNumbers.find(
          (item) => item.id === currentProductionNumberId
        );
        setProductionNumber((current) => current || currentProductionNumber || null);
      } catch (requestError) {
        setError(requestError.message);
      }
    }

    if (!department || !salesOrder || (searchParams.get("productionNumberId") && !productionNumber)) {
      loadFallbackContext();
    }
  }, [department, departmentCode, productionNumber, salesOrder, salesOrderId, searchParams]);

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setSaved(false);

    try {
      await api.post("/time-entries/manual", {
        departmentId: department.id,
        salesOrderId: salesOrder.id,
        productionNumberId: productionNumberId || null,
        minutes,
        entryDate,
        notes: ""
      });
      setSaved(true);
      window.setTimeout(() => {
        navigate(`/app/department/${departmentCode}`);
      }, 350);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  const productionNumberName = productionNumberId
    ? productionNumber?.production_number || "Loading Production Number"
    : "No Production Number";
  const productionNumberDescription = productionNumberId
    ? productionNumber?.description || "Selected for this manual entry"
    : "This manual entry will save without a Production Number";

  return (
    <Card title="Manual Entry" subtitle={`${salesOrder?.sales_order_number || ""} ${salesOrder?.job_name || ""}`}>
      <form className="stack" onSubmit={handleSubmit}>
        <div className="selected-banner">
          <div>
            <span className="selected-banner__label">Sales Order</span>
            <strong>{salesOrder?.sales_order_number || "Loading"}</strong>
            <p>{salesOrder?.job_name || "Loading Sales Order details"}</p>
          </div>
          <div>
            <span className="selected-banner__label">Production Number</span>
            <strong>{productionNumberName}</strong>
            <p>{productionNumberDescription}</p>
          </div>
        </div>
        <Field label="Hours worked">
          <div className="quick-hours">
            {[30, 60, 120, 240].map((value) => (
              <button
                key={value}
                type="button"
                className={`quick-hours__chip ${minutes === value ? "quick-hours__chip--active" : ""}`}
                onClick={() => setMinutes(value)}
              >
                {value % 60 === 0 ? `${value / 60}h` : `${value}m`}
              </button>
            ))}
          </div>
          <select value={minutes} onChange={(event) => setMinutes(Number(event.target.value))}>
            {[15, 30, 45, 60, 90, 120, 180, 240, 480].map((value) => (
              <option key={value} value={value}>
                {(value / 60).toFixed(value % 60 === 0 ? 0 : 2)} hours
              </option>
            ))}
          </select>
        </Field>
        <Field label="Date">
          <input type="date" value={entryDate} onChange={(event) => setEntryDate(event.target.value)} />
        </Field>
        <Button type="submit" block disabled={!department || !salesOrder}>
          Save hours
        </Button>
        {saved && <p className="success-text">Entry saved.</p>}
        {error && <p className="error-text">{error}</p>}
      </form>
    </Card>
  );
}
