import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import { Card } from "../components/Card";
import { StatGrid } from "../components/StatGrid";

function MetricList({ title, items }) {
  return (
    <Card title={title}>
      <div className="list">
        {items.map((item) => (
          <div key={item.label} className="list-item">
            <strong>{item.label}</strong>
            <span>{Number(item.hours).toFixed(2)} h</span>
          </div>
        ))}
      </div>
    </Card>
  );
}

export function SalesOrderReportPage() {
  const { salesOrderId } = useParams();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const response = await api.get(`/reports/sales-orders/${salesOrderId}`);
        setReport(response);
      } catch (requestError) {
        setError(requestError.message);
      }
    }

    load();
  }, [salesOrderId]);

  if (error) {
    return <p className="error-text">{error}</p>;
  }

  if (!report?.summary) {
    return <p className="muted">Loading report...</p>;
  }

  return (
    <div className="stack">
      <Card title={report.summary.sales_order_number} subtitle={report.summary.job_name}>
        <StatGrid
          items={[
            { label: "Hours today", value: `${Number(report.summary.hours_today).toFixed(2)} h` },
            { label: "Cumulative", value: `${Number(report.summary.cumulative_hours).toFixed(2)} h` },
            {
              label: "Estimate",
              value: report.summary.estimated_hours === null ? "None" : `${Number(report.summary.estimated_hours).toFixed(2)} h`
            },
            {
              label: "Variance",
              value: report.summary.variance_hours === null ? "None" : `${Number(report.summary.variance_hours).toFixed(2)} h`
            }
          ]}
        />
      </Card>
      <MetricList title="By Production Number" items={report.byProductionNumber} />
      <MetricList title="By Department" items={report.byDepartment} />
      <MetricList title="By Employee" items={report.byEmployee} />
    </div>
  );
}

