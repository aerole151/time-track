import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { Button } from "../components/Button";
import { Card } from "../components/Card";

export function TimerPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { departmentCode, salesOrderId } = useParams();
  const [searchParams] = useSearchParams();
  const [runningEntry, setRunningEntry] = useState(null);
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [department, setDepartment] = useState(location.state?.department || null);
  const [salesOrder, setSalesOrder] = useState(location.state?.salesOrder || null);
  const [productionNumber, setProductionNumber] = useState(location.state?.productionNumber || null);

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

        const productionNumberId = searchParams.get("productionNumberId");
        if (!productionNumberId) {
          return;
        }

        const productionNumberResponse = await api.get(
          `/employee/production-numbers?salesOrderId=${salesOrderId}&departmentId=${currentDepartment.id}`
        );
        const currentProductionNumber = productionNumberResponse.productionNumbers.find(
          (item) => item.id === productionNumberId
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

  useEffect(() => {
    if (!runningEntry?.started_at) {
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      setSeconds(Math.floor((Date.now() - new Date(runningEntry.started_at).getTime()) / 1000));
    }, 1000);

    return () => window.clearInterval(intervalId);
  }, [runningEntry]);

  const timerText = useMemo(() => {
    const hours = String(Math.floor(seconds / 3600)).padStart(2, "0");
    const minutes = String(Math.floor((seconds % 3600) / 60)).padStart(2, "0");
    const secs = String(seconds % 60).padStart(2, "0");
    return `${hours}:${minutes}:${secs}`;
  }, [seconds]);

  async function handleStart() {
    setError("");

    try {
      const response = await api.post("/time-entries/timer/start", {
        departmentId: department.id,
        salesOrderId: salesOrder.id,
        productionNumberId: productionNumber?.id || null
      });
      setRunningEntry(response.timeEntry);
      setSeconds(0);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  async function handleStop() {
    setError("");

    try {
      await api.post("/time-entries/timer/stop", {
        timeEntryId: runningEntry.id
      });
      setRunningEntry(null);
      setSeconds(0);
      localStorage.removeItem("selectedEmployee");
      await api.post("/auth/reset-kiosk", {});
      window.location.assign("/employee-selection");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="stack">
      <Card title={salesOrder?.sales_order_number || "Timer"} subtitle={salesOrder?.customer_name || ""}>
        <div className="stack stack--center">
          <p className="timer-display">{timerText}</p>
          <p className="muted">{productionNumber?.production_number || "No Production Number selected"}</p>
          {!runningEntry ? (
            <Button block onClick={handleStart} disabled={!department || !salesOrder}>
              Start timer
            </Button>
          ) : (
            <Button block variant="danger" onClick={handleStop}>
              Stop timer
            </Button>
          )}
          {error && <p className="error-text">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
