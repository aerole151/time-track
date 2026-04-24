import { useState } from "react";
import { api, API_BASE_URL } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field } from "../components/Field";

const demoEmails = [
  "admin@company.com",
  "supervisor@company.com",
  "fab1@company.com",
  "weld1@company.com",
  "electrical1@company.com",
  "engine1@company.com"
];

export function LoginPage({ onLoggedIn }) {
  const [email, setEmail] = useState(demoEmails[2]);
  const [error, setError] = useState("");

  async function handleDemoLogin(event) {
    event.preventDefault();
    setError("");

    try {
      const response = await api.post("/auth/demo-login", { email });
      onLoggedIn(response.user);
    } catch (loginError) {
      setError(loginError.message);
    }
  }

  return (
    <div className="auth-page">
      <Card>
        <div className="stack">
          <div className="login-hero">
          <BrandLogo />
            <div className="login-hero__copy">
              <p className="eyebrow">Production Hours Tracker</p>
              <h1 className="login-hero__title">Fast daily time entry for the shop floor</h1>
              <p className="lede">
                Built for quick taps on a phone, with Sales Order totals ready for management by end of day.
              </p>
            </div>
          </div>
          <p className="lede">
            For production use, sign in with your company Google Workspace account. Demo login is included for local setup.
          </p>
          <a className="button button--primary button--block" href={`${API_BASE_URL}/api/auth/google`}>
            Sign in with Google Workspace
          </a>
          <form className="stack" onSubmit={handleDemoLogin}>
            <Field label="Demo account">
              <select value={email} onChange={(event) => setEmail(event.target.value)}>
                {demoEmails.map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </Field>
            <Button type="submit" variant="secondary" block>
              Demo login
            </Button>
            {error && <p className="error-text">{error}</p>}
          </form>
        </div>
      </Card>
    </div>
  );
}
