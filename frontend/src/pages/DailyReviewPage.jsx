import { useEffect, useState } from "react";
import { api } from "../api/client";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { StatGrid } from "../components/StatGrid";
import { formatHours, todayIso } from "../utils/time";

export function DailyReviewPage({ user }) {
  const [entries, setEntries] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [date, setDate] = useState(todayIso());
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const totalMinutes = entries.reduce((sum, entry) => sum + Number(entry.minutes || 0), 0);

  async function loadEntries(selectedDate) {
    try {
      const [entryResponse, departmentResponse] = await Promise.all([
        api.get(`/time-entries/mine?date=${selectedDate}`),
        api.get("/departments")
      ]);
      setEntries(entryResponse.entries);
      setDepartments(departmentResponse.departments);
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  useEffect(() => {
    loadEntries(date);
  }, [date]);

  async function handleSubmitDay() {
    setMessage("");
    setError("");

    try {
      const departmentId = user.department_id || departments.find((item) => item.code === user.department_code)?.id;
      await api.post("/daily-submissions", {
        departmentId,
        submissionDate: date
      });
      setMessage("Day submitted.");
      localStorage.removeItem("selectedEmployee");
      await api.post("/auth/reset-kiosk", {});
      window.location.assign("/employee-selection");
    } catch (requestError) {
      setError(requestError.message);
    }
  }

  return (
    <div className="stack">
      <Card>
        <StatGrid
          items={[
            { label: "Entries", value: String(entries.length) },
            { label: "Total hours", value: formatHours(totalMinutes) },
            { label: "Date", value: date },
            { label: "Status", value: message ? "Submitted" : "Ready" }
          ]}
        />
      </Card>

      <Card title="Today's Entries" subtitle="Check your hours before you finish for the day">
        <div className="stack">
          <input type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          <div className="list">
            {entries.map((entry) => (
              <div key={entry.id} className="list-item list-item--review">
                <strong>{entry.sales_order_number}</strong>
                <span>
                  {entry.department_name} - {formatHours(entry.minutes)} - {entry.production_number || "No PN"}
                </span>
              </div>
            ))}
            {!entries.length && <p className="muted">No entries for this day yet.</p>}
          </div>
          <div className="sticky-action">
            <Button block onClick={handleSubmitDay}>
              Confirm end-of-day hours
            </Button>
          </div>
          {message && <p className="success-text">{message}</p>}
          {error && <p className="error-text">{error}</p>}
        </div>
      </Card>
    </div>
  );
}
