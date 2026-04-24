import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { api } from "../api/client";
import { Card } from "../components/Card";
import { ProductionNumberPicker } from "../components/ProductionNumberPicker";

export function ProductionNumberSelectionPage() {
  const { departmentCode, salesOrderId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [productionNumbers, setProductionNumbers] = useState([]);
  const [department, setDepartment] = useState(location.state?.department || null);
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

        const response = await api.get(
          `/employee/production-numbers?salesOrderId=${salesOrderId}&departmentId=${currentDepartment.id}`
        );
        setProductionNumbers(response.productionNumbers);
      } catch (loadError) {
        setError(loadError.message);
      }
    }

    load();
  }, [departmentCode, salesOrderId]);

  const requiresProductionNumber = department?.production_number_mode === "required";
  const entryMode = searchParams.get("mode") || "timer";
  const nextBasePath =
    entryMode === "manual"
      ? `/app/department/${departmentCode}/sales-orders/${salesOrderId}/manual`
      : `/app/department/${departmentCode}/sales-orders/${salesOrderId}/timer`;

  function handleProductionNumberSelect(item) {
    const productionNumberPath = item ? `${nextBasePath}?productionNumberId=${item.id}` : nextBasePath;

    navigate(productionNumberPath, {
      state: {
        department,
        salesOrder: location.state?.salesOrder,
        productionNumber: item
      }
    });
  }

  return (
    <div className="stack">
      <Card
        title="Production Number"
        subtitle={
          requiresProductionNumber
            ? `Select the Production Number to ${entryMode === "manual" ? "enter hours" : "continue"}`
            : "Pick one if relevant, or skip to time entry"
        }
      >
        <div className="stack">
          <ProductionNumberPicker
            productionNumbers={productionNumbers}
            onSelect={handleProductionNumberSelect}
            allowNone={Boolean(department && !requiresProductionNumber)}
            markNoneSelected={false}
            itemActionLabel={entryMode === "manual" ? "Enter hours" : "Start timer"}
            noneActionLabel={
              entryMode === "manual" ? "Enter hours without Production Number" : "Start timer without Production Number"
            }
            emptyMessage={
              requiresProductionNumber
                ? "No Production Numbers available for this Sales Order."
                : "No Production Numbers available. You can continue without one."
            }
          />
          {error && <p className="error-text">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
