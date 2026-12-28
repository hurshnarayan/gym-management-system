import { useState, type FormEvent } from "react";
import { AlertCircle, AlertTriangle, ArrowRight, Dumbbell, Eye, EyeOff, KeyRound } from "lucide-react";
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
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function handleRoleChange(nextRole: UserRole) {
    setRoleTab(nextRole);
    setError(null);
  }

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
  const roleLabel = roleTab === "admin" ? "Admin" : "Trainer";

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

      <main className="login-shell">
        <div className="login-card">
          <div className="login-brand">
            <div className="login-emblem" aria-hidden="true">
              <Dumbbell size={20} strokeWidth={2.1} />
            </div>
            <h1 className="login-title">Gym Manager</h1>
            <p className="login-subtitle">Sign in as {roleLabel} to access your workspace</p>
          </div>

          <div className="segmented login-role-tabs" role="tablist" aria-label="Account role">
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === "admin"}
              className={`segment-btn ${roleTab === "admin" ? "is-selected" : ""}`}
              onClick={() => handleRoleChange("admin")}
            >
              Admin
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={roleTab === "trainer"}
              className={`segment-btn ${roleTab === "trainer" ? "is-selected" : ""}`}
              onClick={() => handleRoleChange("trainer")}
            >
              Trainer
            </button>
          </div>

          {error && (
            <div className="banner is-error" role="alert">
              <div className="banner-content">
                <AlertCircle size={16} aria-hidden="true" />
                <span>{error}</span>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="login-form">
            <label className="field">
              <span className="field-label">Email</span>
              <input
                type="email"
                className="input login-input"
                required
                autoComplete="username"
                placeholder={roleTab === "admin" ? "admin@gym.local" : "trainer@gym.local"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <div className="login-password-wrap">
                <input
                  type={showPassword ? "text" : "password"}
                  className="input login-input login-password-input"
                  required
                  autoComplete="current-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  className="login-password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                </button>
              </div>
            </label>

            <button type="submit" className="btn btn-prominent login-submit-btn" disabled={submitting}>
              <span>{submitting ? "Signing in..." : `Sign in as ${roleLabel}`}</span>
              {!submitting && <ArrowRight size={15} aria-hidden="true" />}
            </button>
          </form>

          {config.devMode && activeDemo && (
            <div className="dev-creds-strip">
              <div className="dev-creds-meta">
                <KeyRound size={13} aria-hidden="true" />
                <span>
                  <code>{activeDemo.email}</code> &middot; <code>{activeDemo.password}</code>
                </span>
              </div>
              <button
                type="button"
                className="dev-fill-btn"
                onClick={() => fillCredentials(roleTab)}
              >
                Fill {roleLabel}
              </button>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
