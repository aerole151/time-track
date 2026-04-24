import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../api/client";
import { Card } from "../components/Card";
import { ProductionNumberPicker } from "../components/ProductionNumberPicker";

export function SalesOrderEntryPage() {
  const { departmentCode, salesOrderId } = useParams();
  const location = useLocation();
  const [department, setDepartment] = useState(location.state?.department || null);
  const [salesOrder, setSalesOrder] = useState(location.state?.salesOrder || null);
  const [productionNumbers, setProductionNumbers] = useState([]);
  const [selectedProductionNumberId, setSelectedProductionNumberId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const departmentResponse = await api.get("/departments");
        const currentDepartment = departmentResponse.departments.find((item) => item.code === departmentCode);

        if (!currentDepartment) {
          setError("Department not found");
          return;
        }

        setDepartment(currentDepartment);

        const salesOrderResponse = await api.get(`/employee/active-sales-orders?departmentId=${currentDepartment.id}`);
        const currentSalesOrder = salesOrderResponse.salesOrders.find((item) => item.id === salesOrderId);
        setSalesOrder((current) => current || currentSalesOrder || null);

        const productionResponse = await api.get(
          `/employee/production-numbers?salesOrderId=${salesOrderId}&departmentId=${currentDepartment.id}`
        );
        setProductionNumbers(productionResponse.productionNumbers);
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    load();
  }, [departmentCode, salesOrderId]);

  const selectedProductionNumber =
    productionNumbers.find((item) => item.id === selectedProductionNumberId) || null;
  const querySuffix = selectedProductionNumberId ? `?productionNumberId=${selectedProductionNumberId}` : "";
  const productionNumberMode = department?.production_number_mode;
  const requiresProductionNumber = productionNumberMode === "required";
  const showsProductionNumberPicker = productionNumberMode !== "hidden";
  const canContinue =
    !showsProductionNumberPicker || Boolean(department && (!requiresProductionNumber || selectedProductionNumber));
  const disabledActionClass = canContinue ? "" : " pointer-events-none opacity-50";

  function preventMissingProductionNumber(event) {
    if (!canContinue) {
      event.preventDefault();
    }
  }

  return (
    <div className="stack">
      <Card title={salesOrder?.sales_order_number || "Sales Order"} subtitle={salesOrder?.job_name || "Log time"}>
        <div className="stack">
          <div className="selected-banner">
            <div>
              <span className="selected-banner__label">Department</span>
              <strong>{department?.name || departmentCode}</strong>
              <p>
                {requiresProductionNumber
                  ? "Production Number is required for this department."
                  : "Production Number is optional. Choose one only if it helps track the work."}
              </p>
            </div>
          </div>

          {showsProductionNumberPicker && (
            <ProductionNumberPicker
              productionNumbers={productionNumbers}
              selectedProductionNumberId={selectedProductionNumberId}
              onSelect={(item) => setSelectedProductionNumberId(item?.id || "")}
              canClearSelection
              allowNone={Boolean(department && !requiresProductionNumber)}
              noneActionLabel="Log without Production Number"
              itemActionLabel="Use this Production Number"
              emptyMessage={
                requiresProductionNumber
                  ? "No Production Numbers available for this Sales Order."
                  : "No Production Numbers available. You can continue without one."
              }
            />
          )}

          <div className="stack">
            {selectedProductionNumber && (
              <div className="helper-strip">
                <strong>{selectedProductionNumber.production_number}</strong>
                <div>{selectedProductionNumber.description || "Selected for this time entry"}</div>
              </div>
            )}
          </div>

          <div className="dashboard-actions">
            <Link
              className={`dashboard-tile dashboard-tile--admin${disabledActionClass}`}
              to={`/app/department/${departmentCode}/sales-orders/${salesOrderId}/timer${querySuffix}`}
              state={{ department, salesOrder, productionNumber: selectedProductionNumber }}
              aria-disabled={!canContinue}
              tabIndex={canContinue ? undefined : -1}
              onClick={preventMissingProductionNumber}
            >
              <span className="dashboard-tile__code">T</span>
              <strong>Start Timer</strong>
              <span>Begin tracking now</span>
            </Link>
            <Link
              className={`dashboard-tile dashboard-tile--admin${disabledActionClass}`}
              to={`/app/department/${departmentCode}/sales-orders/${salesOrderId}/manual${querySuffix}`}
              state={{ department, salesOrder, productionNumber: selectedProductionNumber }}
              aria-disabled={!canContinue}
              tabIndex={canContinue ? undefined : -1}
              onClick={preventMissingProductionNumber}
            >
              <span className="dashboard-tile__code">H</span>
              <strong>Quick Hours</strong>
              <span>Enter hours manually</span>
            </Link>
          </div>
        </div>
      </Card>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
