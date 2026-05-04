import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useParams } from "react-router-dom";
import { api } from "../api/client";
import { Card } from "../components/Card";
import { NoProductionNumberTracePanel, NO_PN_TRACE_MIN_CHARS } from "../components/NoProductionNumberTracePanel";
import { ProductionNumberSearchAdd } from "../components/ProductionNumberSearchAdd";

export function SalesOrderEntryPage() {
  const { departmentCode, salesOrderId } = useParams();
  const location = useLocation();
  const [department, setDepartment] = useState(location.state?.department || null);
  const [salesOrder, setSalesOrder] = useState(location.state?.salesOrder || null);
  const [productionNumbers, setProductionNumbers] = useState([]);
  const [selectedProductionNumberId, setSelectedProductionNumberId] = useState("");
  const [error, setError] = useState("");
  const [addPending, setAddPending] = useState(false);
  const [addNotice, setAddNotice] = useState("");
  const [noPnNote, setNoPnNote] = useState("");
  const [noPnConfirmed, setNoPnConfirmed] = useState(false);

  const load = useCallback(async () => {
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
  }, [departmentCode, salesOrderId]);

  useEffect(() => {
    load();
  }, [load]);

  async function handleAddProductionNumber(trimmed) {
    if (!trimmed || !department?.id) {
      return;
    }

    setAddPending(true);
    setAddNotice("");
    setError("");
    try {
      const response = await api.post("/employee/production-numbers", {
        salesOrderId,
        departmentId: department.id,
        productionNumber: trimmed
      });
      await load();
      setSelectedProductionNumberId(response.productionNumber.id);
      setNoPnConfirmed(false);
      setNoPnNote("");
      setAddNotice(
        response.created
          ? "Saved your number — it is selected below."
          : "That number was already here — selected below."
      );
    } catch (addError) {
      setError(addError.message);
    } finally {
      setAddPending(false);
    }
  }

  const selectedProductionNumber =
    productionNumbers.find((item) => item.id === selectedProductionNumberId) || null;
  const querySuffix = selectedProductionNumberId ? `?productionNumberId=${selectedProductionNumberId}` : "";
  const productionNumberMode = department?.production_number_mode;
  const requiresProductionNumber = productionNumberMode === "required";
  const showsProductionNumberPicker = productionNumberMode !== "hidden";

  const traceReady =
    noPnConfirmed && noPnNote.trim().length >= NO_PN_TRACE_MIN_CHARS;

  const canContinue =
    !showsProductionNumberPicker ||
    Boolean(department && (selectedProductionNumber || traceReady));

  const disabledActionClass = canContinue ? "" : " pointer-events-none opacity-50";

  function preventMissingProductionNumber(event) {
    if (!canContinue) {
      event.preventDefault();
    }
  }

  const cardSubtitle = salesOrder?.customer_name || salesOrder?.sales_order_number || "Log time";

  return (
    <div className="stack">
      <Card title={salesOrder?.sales_order_number || "Sales Order"} subtitle={cardSubtitle}>
        <div className="stack">
          <div className="selected-banner">
            <div>
              <span className="selected-banner__label">Department</span>
              <strong>{department?.name || departmentCode}</strong>
              <p>
                {showsProductionNumberPicker
                  ? requiresProductionNumber
                    ? "Enter a production number if you have one, or use Add No Production Number and describe the work."
                    : "Use a production number when you have one, or describe work without a number using the button below."
                  : "Log time for this sales order."}
              </p>
            </div>
          </div>

          {showsProductionNumberPicker && (
            <>
              <ProductionNumberSearchAdd
                productionNumbers={productionNumbers}
                selectedProductionNumberId={selectedProductionNumberId}
                onSelect={(item) => {
                  setSelectedProductionNumberId(item?.id || "");
                  setAddNotice("");
                  setNoPnConfirmed(false);
                  setNoPnNote("");
                }}
                onAdd={handleAddProductionNumber}
                addPending={addPending}
                canClearSelection
                allowNone={false}
                introLine={
                  requiresProductionNumber
                    ? "Type the number you were given. The list updates as you type. If it is brand new, tap Add when it appears."
                    : "Type to search. Tap your number when you see it, or add a new one."
                }
                itemActionLabel="Use this number"
                emptyListHint="Nothing on this order yet — type your number, then tap Add new number."
              />
              {addNotice ? <p className="pn-search__notice">{addNotice}</p> : null}

              <NoProductionNumberTracePanel
                note={noPnNote}
                onNoteChange={setNoPnNote}
                confirmed={noPnConfirmed}
                onConfirm={() => {
                  setNoPnConfirmed(true);
                  setSelectedProductionNumberId("");
                  setAddNotice("");
                }}
                onClear={() => setNoPnConfirmed(false)}
                disabled={addPending}
              />
            </>
          )}

          <div className="stack">
            {selectedProductionNumber && (
              <div className="helper-strip">
                <strong>{selectedProductionNumber.production_number}</strong>
                <div>{selectedProductionNumber.description || "Ready for time entry"}</div>
              </div>
            )}
          </div>

          <div className="dashboard-actions dashboard-actions--centered">
            <Link
              className={`dashboard-tile dashboard-tile--admin${disabledActionClass}`}
              to={`/app/department/${departmentCode}/sales-orders/${salesOrderId}/manual${querySuffix}`}
              state={{
                department,
                salesOrder,
                productionNumber: selectedProductionNumber,
                noProductionNumberTraceNote: traceReady ? noPnNote.trim() : ""
              }}
              aria-disabled={!canContinue}
              tabIndex={canContinue ? undefined : -1}
              onClick={preventMissingProductionNumber}
            >
              <span className="dashboard-tile__code">H</span>
              <strong>Enter Hours</strong>
              <span>Enter hours manually</span>
            </Link>
          </div>
        </div>
      </Card>
      {error && <p className="error-text">{error}</p>}
    </div>
  );
}
