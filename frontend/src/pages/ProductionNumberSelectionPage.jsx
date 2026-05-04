import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { api } from "../api/client";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { NoProductionNumberTracePanel } from "../components/NoProductionNumberTracePanel";
import { ProductionNumberSearchAdd } from "../components/ProductionNumberSearchAdd";

export function ProductionNumberSelectionPage() {
  const { departmentCode, salesOrderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [productionNumbers, setProductionNumbers] = useState([]);
  const [department, setDepartment] = useState(location.state?.department || null);
  const [error, setError] = useState("");
  const [addPending, setAddPending] = useState(false);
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

      const response = await api.get(
        `/employee/production-numbers?salesOrderId=${salesOrderId}&departmentId=${currentDepartment.id}`
      );
      setProductionNumbers(response.productionNumbers);
    } catch (loadError) {
      setError(loadError.message);
    }
  }, [departmentCode, salesOrderId]);

  useEffect(() => {
    load();
  }, [load]);

  const requiresProductionNumber = department?.production_number_mode === "required";
  const nextBasePath = `/app/department/${departmentCode}/sales-orders/${salesOrderId}/manual`;

  function handleProductionNumberSelect(item) {
    const productionNumberPath = item ? `${nextBasePath}?productionNumberId=${item.id}` : nextBasePath;

    navigate(productionNumberPath, {
      state: {
        department,
        salesOrder: location.state?.salesOrder,
        productionNumber: item,
        noProductionNumberTraceNote: ""
      }
    });
  }

  function clearNoPn() {
    setNoPnNote("");
    setNoPnConfirmed(false);
  }

  async function handleAddProductionNumber(trimmed) {
    if (!trimmed || !department?.id) {
      return;
    }

    setAddPending(true);
    setError("");
    try {
      const response = await api.post("/employee/production-numbers", {
        salesOrderId,
        departmentId: department.id,
        productionNumber: trimmed
      });
      await load();
      const row = response.productionNumber;
      clearNoPn();
      handleProductionNumberSelect({
        id: row.id,
        production_number: row.production_number,
        description: row.description
      });
    } catch (addError) {
      setError(addError.message);
    } finally {
      setAddPending(false);
    }
  }

  function goManualNoPn() {
    navigate(nextBasePath, {
      state: {
        department,
        salesOrder: location.state?.salesOrder,
        productionNumber: null,
        noProductionNumberTraceNote: noPnNote.trim()
      }
    });
  }

  return (
    <div className="stack">
      <Card
        title="Production Number"
        subtitle={
          requiresProductionNumber
            ? "Find your number, add one, or describe work without a number"
            : "Search, add, or use Add No Production Number"
        }
      >
        <div className="stack">
          <ProductionNumberSearchAdd
            productionNumbers={productionNumbers}
            onSelect={(item) => {
              clearNoPn();
              handleProductionNumberSelect(item);
            }}
            onAdd={handleAddProductionNumber}
            addPending={addPending}
            allowNone={false}
            introLine={
              requiresProductionNumber
                ? "Type the number you were given. Tap it when it appears, or add it if it is new."
                : "Type to search the list. You can add a missing number."
            }
            itemActionLabel="Enter hours with this number"
            emptyListHint="Nothing on this order yet — type your number, then tap Add new number."
          />

          <NoProductionNumberTracePanel
            note={noPnNote}
            onNoteChange={setNoPnNote}
            confirmed={noPnConfirmed}
            onConfirm={() => {
              setNoPnConfirmed(true);
            }}
            onClear={() => setNoPnConfirmed(false)}
            disabled={addPending}
            variant="selection"
          />

          {noPnConfirmed && (
            <div className="dashboard-actions dashboard-actions--centered">
              <Button type="button" block onClick={goManualNoPn}>
                Enter hours (no production number)
              </Button>
            </div>
          )}

          {error && <p className="error-text">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
