import { useState, type FormEvent } from "react";
import { AlertCircle, AlertTriangle, Dumbbell, KeyRound } from "lucide-react";
import { api } from "../api/client";
import type { AppConfig, AuthUser, UserRole } from "../types/gym";

interface LoginViewProps {
  config: AppConfig;
  onSuccess: (token: string, user: AuthUser) => void;
}

export function LoginView({ config, onSuccess }: LoginViewProps) {
  const [roleTab, setRoleTab] = useState<UserRole>("admin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function fillCredentials(role: UserRole) {
    setRoleTab(role);
    setError(null);
    if (!config.demoCredentials) return;
    const creds = config.demoCredentials[role];
    setEmail(creds.email);
    setPassword(creds.password);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.post<{ data: { token: string; user: AuthUser } }>("/auth/login", {
        email,
        password,
      });
      onSuccess(res.data.token, res.data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign in failed.");
    } finally {
      setSubmitting(false);
    }
  }

  const activeDemo = config.demoCredentials?.[roleTab] ?? null;

  return (
    <div className="login-page">
      <div className="vertical-wordmark is-login" aria-hidden="true">
        GYM
      </div>
      {config.devMode && (
        <div className="dev-banner" role="status">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>
            You are in developer mode. Test credentials for Admin and Trainer are shown below.
          </span>
        </div>
      )}

      <div className="login-shell">
        <div className="login-card">
          <div className="login-brand">
            <div className="brand-icon" aria-hidden="true">
              <Dumbbell size={16} strokeWidth={2.2} />
            </div>
            <div>
              <h1 className="login-title">Gym Manager</h1>
              <p className="login-subtitle">Sign in as Admin or Trainer to continue</p>
            </div>
          </div>

          <div className="segmented login-role-tabs" role="tablist" aria-label="Account role">
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === "admin"}
              className={`segment-btn ${roleTab === "admin" ? "is-selected" : ""}`}
              onClick={() => setRoleTab("admin")}
            >
              Admin login
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === "trainer"}
              className={`segment-btn ${roleTab === "trainer" ? "is-selected" : ""}`}
              onClick={() => setRoleTab("trainer")}
            >
              Trainer login
            </button>
          </div>

          {config.devMode && activeDemo && (
            <div className="dev-creds-box">
              <div className="dev-creds-header">
                <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                  <KeyRound size={14} aria-hidden="true" />
                  <span>
                    Test {roleTab === "admin" ? "Admin" : "Trainer"} credentials
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-plain"
                  style={{ minHeight: "28px", fontSize: "0.75rem" }}
                  onClick={() => fillCredentials(roleTab)}
                >
                  Fill {roleTab === "admin" ? "Admin" : "Trainer"}
                </button>
              </div>
              <div className="dev-creds-values">
                <span>Email: <code>{activeDemo.email}</code></span>
                <span>Password: <code>{activeDemo.password}</code></span>
              </div>
            </div>
          )}

          {error && (
            <div className="banner is-error" role="alert">
              <div className="banner-content">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="drawer-form">
            <label className="field">
              <span className="field-label">Email address</span>
              <input
                type="email"
                className="input"
                required
                autoComplete="username"
                placeholder={roleTab === "admin" ? "admin@gym.local" : "trainer@gym.local"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <input
                type="password"
                className="input"
                required
                autoComplete="current-password"
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>

            <button type="submit" className="btn btn-prominent" disabled={submitting}>
              {submitting ? "Signing in..." : `Sign in as ${roleTab === "admin" ? "Admin" : "Trainer"}`}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
