/** Unified labels for production-number rollups in reports (matches SQL "Unassigned"). */
export function formatProductionNumberReportLabel(label) {
  if (label == null || label === "" || label === "Unassigned") {
    return "No production number";
  }
  return String(label);
}

/** Subtitle under sales order # — customer first; legacy job name only when present. */
export function formatSalesOrderReportSubtitle(summary) {
  if (!summary) {
    return "";
  }
  const customer = String(summary.customer_name || "").trim();
  const job = String(summary.job_name || "").trim();
  if (customer && job) {
    return `${customer} · ${job}`;
  }
  return customer || job || "";
}
