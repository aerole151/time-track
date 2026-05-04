import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api/client";
import { BrandLogo } from "../components/BrandLogo";
import { Button } from "../components/Button";
import { Card } from "../components/Card";
import { Field } from "../components/Field";

export function LoginPage({ onLoggedIn }) {
  const navigate = useNavigate();
  const [mode, setMode] = useState("employee"); // "employee" or "admin"
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function handleLogin(event) {
    event.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      if (mode === "admin") {
        const response = await api.post("/auth/login", { password });
        onLoggedIn(response.user);
      } else {
        // Employee login
        const response = await api.post("/auth/login", { password });
        onLoggedIn(response.user);
      }
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="auth-page">
      <Card className="auth-card">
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

          <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1rem" }}>
            <Button
              type="button"
              variant={mode === "employee" ? "primary" : "secondary"}
              onClick={() => {
                setMode("employee");
                setError("");
              }}
              block
            >
              Employee
            </Button>
            <Button
              type="button"
              variant={mode === "admin" ? "primary" : "secondary"}
              onClick={() => {
                setMode("admin");
                setError("");
              }}
              block
            >
              Admin
            </Button>
          </div>

          <form className="stack" onSubmit={handleLogin}>
            <Field label={mode === "admin" ? "Admin Code" : "Password"}>
              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder={mode === "admin" ? "Enter admin code" : "Enter password"}
                disabled={isLoading}
                autoFocus
              />
            </Field>

            <Button type="submit" variant="primary" block disabled={isLoading}>
              {isLoading ? "Signing in..." : "Sign in"}
            </Button>
            {error && <p className="error-text">{error}</p>}
          </form>
        </div>
      </Card>
    </div>
  );
}
