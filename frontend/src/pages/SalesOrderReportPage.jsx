import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { api } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";
import { Card } from "../components/Card";
import { formatProductionNumberReportLabel, formatSalesOrderReportSubtitle } from "../utils/reportDisplay";

function formatHours(value) {
  return `${Number(value || 0).toFixed(2)} h`;
}

function formatEntryDate(value) {
  if (!value) {
    return "No date";
  }

  const dateValue = String(value).slice(0, 10);
  const parsedDate = new Date(`${dateValue}T00:00:00`);

  if (Number.isNaN(parsedDate.getTime())) {
    return dateValue;
  }

  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(parsedDate);
}

function formatMethod(value) {
  return value === "timer" ? "Timer" : "Manual";
}

function getVariance(summary) {
  if (!summary || summary.estimated_hours === null) {
    return null;
  }

  return Number(summary.cumulative_hours || 0) - Number(summary.estimated_hours || 0);
}

function getLaborPositionLabel(summary) {
  const variance = getVariance(summary);

  if (variance === null) {
    return "Estimate not set";
  }

  if (variance > 0) {
    return `${formatHours(variance)} over estimate`;
  }

  if (variance < 0) {
    return `${formatHours(Math.abs(variance))} remaining`;
  }

  return "On estimate";
}

function getEstimateUsedLabel(summary) {
  if (!summary || summary.estimated_hours === null || Number(summary.estimated_hours) === 0) {
    return "No estimate";
  }

  return `${((Number(summary.cumulative_hours || 0) / Number(summary.estimated_hours)) * 100).toFixed(1)}%`;
}

function formatGeneratedDate(date) {
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

function getDateValue(value) {
  return value ? String(value).slice(0, 10) : "";
}

function getReportStats(report) {
  const dateValues = new Set();
  let inputCount = 0;

  report.byEmployee.forEach((employee) => {
    (employee.dates || []).forEach((dateGroup) => {
      if (dateGroup.date) {
        dateValues.add(getDateValue(dateGroup.date));
      }

      inputCount += (dateGroup.entries || []).length;
    });
  });

  const sortedDates = Array.from(dateValues).sort();

  return {
    employeeCount: report.byEmployee.length,
    productionNumberCount: report.byProductionNumber.length,
    departmentCount: report.byDepartment.length,
    workDateCount: sortedDates.length,
    inputCount,
    firstDate: sortedDates[0] || null,
    lastDate: sortedDates[sortedDates.length - 1] || null
  };
}

function getDateRangeLabel(firstDate, lastDate) {
  if (!firstDate || !lastDate) {
    return "No dated time";
  }

  if (firstDate === lastDate) {
    return formatEntryDate(firstDate);
  }

  return `${formatEntryDate(firstDate)} - ${formatEntryDate(lastDate)}`;
}

function getEmployeeSummary(employee) {
  const sortedDates = (employee.dates || []).map((dateGroup) => getDateValue(dateGroup.date)).filter(Boolean).sort();

  return {
    dateCount: sortedDates.length,
    firstDate: sortedDates[0] || null,
    lastDate: sortedDates[sortedDates.length - 1] || null
  };
}

function SummaryMetric({ label, value, note, tone = "default" }) {
  const toneClass =
    tone === "alert"
      ? "border-rose-200 bg-rose-50 text-rose-800"
      : tone === "good"
        ? "border-emerald-200 bg-emerald-50 text-emerald-800"
        : "border-slate-200 bg-slate-50 text-slate-900";

  return (
    <div className={`flex min-h-[132px] flex-col justify-between rounded-2xl border p-4 ${toneClass}`}>
      <span className="block text-xs font-bold uppercase tracking-[0.08em] text-slate-500">{label}</span>
      <strong className="mt-2 block text-2xl leading-tight tabular-nums">{value}</strong>
      {note ? <span className="mt-2 block min-h-[2.5rem] text-sm font-semibold leading-snug text-slate-500">{note}</span> : null}
    </div>
  );
}

function ReportTable({ title, items, emptyLabel = "No time logged yet.", formatLabel }) {
  const labelFor = formatLabel || ((x) => x);

  return (
    <Card title={title} className="print-card">
      <div className="overflow-x-auto">
        <table className="print-table w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-[0.08em] text-slate-500">
              <th className="py-2.5 pr-4 align-bottom font-bold">Name</th>
              <th className="py-2.5 text-right align-bottom font-bold">Total hours</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td className="py-4 text-slate-500" colSpan={2}>
                  {emptyLabel}
                </td>
              </tr>
            )}
            {items.map((item) => (
              <tr key={item.label} className="border-b border-slate-100 last:border-0">
                <td className="py-3 pr-4 align-middle font-semibold text-slate-900">{labelFor(item.label)}</td>
                <td className="py-3 text-right align-middle font-bold tabular-nums text-slate-900">{formatHours(item.hours)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function SnapshotTable({ stats }) {
  const rows = [
    { label: "Employees with time", value: stats.employeeCount },
    { label: "Work dates captured", value: stats.workDateCount },
    { label: "Production numbers touched", value: stats.productionNumberCount },
    { label: "Departments involved", value: stats.departmentCount },
    { label: "Input records behind report", value: stats.inputCount }
  ];

  return (
    <Card title="Labor snapshot" className="print-card">
      <table className="print-table w-full border-collapse text-sm">
        <tbody>
          {rows.map((row) => (
            <tr key={row.label} className="border-b border-slate-100 last:border-0">
              <td className="py-2 pr-4 align-middle text-slate-500">{row.label}</td>
              <td className="py-2 text-right align-middle font-bold tabular-nums text-slate-900">{row.value}</td>
            </tr>
          ))}
          <tr>
            <td className="py-2 pr-4 align-middle text-slate-500">Work date range</td>
            <td className="py-2 text-right align-middle font-bold text-slate-900">{getDateRangeLabel(stats.firstDate, stats.lastDate)}</td>
          </tr>
        </tbody>
      </table>
    </Card>
  );
}

function EmployeeSummaryTable({ items }) {
  return (
    <Card title="Employee summary" className="print-card">
      <div className="overflow-x-auto">
        <table className="print-table w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs uppercase tracking-[0.08em] text-slate-500">
              <th className="py-2.5 pr-4 align-bottom font-bold">Employee</th>
              <th className="py-2.5 pr-4 align-bottom font-bold">Work dates</th>
              <th className="py-2.5 text-right align-bottom font-bold">Total hours</th>
            </tr>
          </thead>
          <tbody>
            {items.length === 0 && (
              <tr>
                <td className="py-3 text-slate-500" colSpan={3}>
                  No employee time has been logged yet.
                </td>
              </tr>
            )}
            {items.map((employee) => {
              const employeeSummary = getEmployeeSummary(employee);

              return (
                <tr key={employee.userId || employee.user_id || employee.label} className="border-b border-slate-100 last:border-0">
                  <td className="py-3 pr-4 align-middle font-semibold text-slate-900">{employee.label}</td>
                  <td className="py-3 pr-4 align-middle text-slate-600">
                    {employeeSummary.dateCount} date{employeeSummary.dateCount === 1 ? "" : "s"}
                    <span className="block text-xs text-slate-500">
                      {getDateRangeLabel(employeeSummary.firstDate, employeeSummary.lastDate)}
                    </span>
                  </td>
                  <td className="py-3 text-right align-middle font-bold tabular-nums text-slate-900">{formatHours(employee.hours)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function EmployeeDrilldownList({ items }) {
  return (
    <Card
      title="Employee drill-down"
      subtitle="Open only when you need to audit the dates and inputs behind the summary"
      className="print-card screen-only"
    >
      <div className="list">
        {items.map((employee) => {
          const dates = employee.dates || [];

          return (
            <details
              key={employee.userId || employee.user_id || employee.label}
              className="rounded-[18px] border border-slate-200 bg-white p-4 shadow-[0_8px_18px_rgba(20,33,43,0.03)]"
            >
              <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden">
                <span className="flex flex-col gap-1 pr-3 md:flex-row md:items-center md:justify-between">
                  <span>
                    <strong className="block text-slate-900">{employee.label}</strong>
                    <small className="text-slate-500">{dates.length} date{dates.length === 1 ? "" : "s"}</small>
                  </span>
                  <strong className="tabular-nums text-slate-900">{formatHours(employee.hours)}</strong>
                </span>
              </summary>

              <div className="mt-3 flex flex-col gap-3 border-t border-slate-100 pt-3">
                {dates.length === 0 && <p className="muted">No dated entries found.</p>}
                {dates.map((dateGroup) => (
                  <div key={dateGroup.date} className="rounded-2xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-2">
                      <strong className="text-slate-900">{formatEntryDate(dateGroup.date)}</strong>
                      <span className="font-bold tabular-nums text-slate-900">{formatHours(dateGroup.hours)}</span>
                    </div>

                    <div className="mt-2 flex flex-col gap-2">
                      {(dateGroup.entries || []).map((entry) => (
                        <div key={entry.id} className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
                          <div className="flex flex-col gap-1 md:flex-row md:items-center md:justify-between md:gap-4">
                            <span className="text-slate-900">
                              <span className="font-semibold">{formatProductionNumberReportLabel(entry.production_number)}</span>
                              <span className="text-slate-400"> · </span>
                              <span className="text-slate-700">{entry.department_name}</span>
                            </span>
                            <strong className="shrink-0 tabular-nums">{formatHours(entry.hours)}</strong>
                          </div>
                          <div className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
                            {formatMethod(entry.entry_method)} · {entry.status}
                          </div>
                          {entry.notes ? (
                            <p className="mt-2 rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-slate-700">
                              <span className="font-semibold text-slate-600">Note: </span>
                              {entry.notes}
                            </p>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </details>
          );
        })}
      </div>
    </Card>
  );
}

export function SalesOrderReportPage() {
  const { salesOrderId } = useParams();
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [generatedAt] = useState(() => new Date());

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

  useEffect(() => {
    if (!report?.summary) {
      return undefined;
    }

    const previousTitle = document.title;
    document.title = `Sales Orders - ${report.summary.sales_order_number}`;

    return () => {
      document.title = previousTitle;
    };
  }, [report?.summary]);

  if (error) {
    return <p className="error-text">{error}</p>;
  }

  if (!report?.summary) {
    return <p className="muted">Loading report...</p>;
  }

  const { summary } = report;
  const stats = getReportStats(report);
  const variance = getVariance(summary);
  const varianceTone = variance === null ? "default" : variance > 0 ? "alert" : "good";
  const headerSubtitle = formatSalesOrderReportSubtitle(summary);

  return (
    <div className="print-report flex flex-col gap-4">
      <div className="print-only print-report-logo">
        <BrandLogo compact />
      </div>

      <div className="no-print flex flex-col gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="m-0 text-sm font-semibold text-slate-600">High-level report ready for PDF</p>
          <p className="m-0 text-sm text-slate-500">This print view keeps the building-folder copy focused on totals and summaries.</p>
        </div>
        <button
          className="rounded-full bg-sky-600 px-5 py-3 text-sm font-bold text-white shadow-[0_10px_24px_rgba(2,132,199,0.18)] transition hover:bg-sky-700"
          type="button"
          onClick={() => window.print()}
        >
          Print / Save PDF
        </button>
      </div>

      <Card className="print-card">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 md:flex-row md:items-start md:justify-between">
            <div className="flex flex-col gap-3">
              <div className="screen-only">
                <BrandLogo compact />
              </div>
              <div>
                <p className="m-0 text-xs font-bold uppercase tracking-[0.08em] text-slate-500">Building folder labor summary</p>
                <h2 className="m-0 mt-1 text-3xl font-black leading-tight text-slate-950">{summary.sales_order_number}</h2>
                {headerSubtitle ? (
                  <p className="m-0 mt-2 text-lg font-semibold leading-snug text-slate-700">{headerSubtitle}</p>
                ) : null}
              </div>
            </div>
            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm md:min-w-64">
              <div className="flex justify-between gap-4 border-b border-slate-200 py-1.5 first:pt-0">
                <span className="text-slate-500">Customer</span>
                <strong className="text-right text-slate-900">{summary.customer_name}</strong>
              </div>
              <div className="flex justify-between gap-4 border-b border-slate-200 py-1.5">
                <span className="text-slate-500">Generated</span>
                <strong className="text-right text-slate-900">{formatGeneratedDate(generatedAt)}</strong>
              </div>
              <div className="flex justify-between gap-4 py-1.5 last:pb-0">
                <span className="text-slate-500">Estimate Used</span>
                <strong className="text-right text-slate-900">{getEstimateUsedLabel(summary)}</strong>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-4 md:items-stretch">
            <SummaryMetric
              label="Total Labor"
              value={formatHours(summary.cumulative_hours)}
              note={`${stats.employeeCount} employee${stats.employeeCount === 1 ? "" : "s"}`}
            />
            <SummaryMetric
              label="Estimate"
              value={summary.estimated_hours === null ? "None" : formatHours(summary.estimated_hours)}
              note={`${getEstimateUsedLabel(summary)} used`}
            />
            <SummaryMetric label="Labor Position" value={getLaborPositionLabel(summary)} tone={varianceTone} />
            <SummaryMetric
              label="Work Dates"
              value={String(stats.workDateCount)}
              note={getDateRangeLabel(stats.firstDate, stats.lastDate)}
            />
          </div>
        </div>
      </Card>

      <SnapshotTable stats={stats} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 print-report-grid md:items-start">
        <ReportTable
          title="Production number summary"
          items={report.byProductionNumber}
          formatLabel={formatProductionNumberReportLabel}
        />
        <ReportTable title="Department summary" items={report.byDepartment} />
      </div>
      <EmployeeSummaryTable items={report.byEmployee} />
      <EmployeeDrilldownList items={report.byEmployee} />
    </div>
  );
}
