import { useState, type FormEvent } from "react";
import {
  Check,
  ChevronLeft,
  Copy,
  CreditCard,
  Database,
  KeyRound,
  Layers,
  LogOut,
  Monitor,
  Pencil,
  ShieldCheck,
  User,
  UserCheck,
  Users,
} from "lucide-react";
import { api } from "../api/client";
import { ModalSheet } from "../components/ModalSheet";
import type { AuthUser, NavSection } from "../types/gym";

interface SettingsViewProps {
  user: AuthUser;
  devMode: boolean;
  autoSyncMs: number;
  dbConnected: boolean | null;
  initialSubView: "hub" | "account";
  onSubViewChange: (view: "hub" | "account") => void;
  onNavigateSection: (section: NavSection) => void;
  onProfileUpdated: (token: string, nextUser: AuthUser, message: string) => void;
  onNotifySuccess: (message: string) => void;
  onLogout: () => void;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

export function SettingsView({
  user,
  devMode,
  autoSyncMs,
  dbConnected,
  initialSubView,
  onSubViewChange,
  onNavigateSection,
  onProfileUpdated,
  onNotifySuccess,
  onLogout,
}: SettingsViewProps) {
  const [copiedField, setCopiedField] = useState<string | null>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [changePassOpen, setChangePassOpen] = useState(false);

  const [fullName, setFullName] = useState(user.full_name);
  const [email, setEmail] = useState(user.email);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passError, setPassError] = useState<string | null>(null);
  const [savingPass, setSavingPass] = useState(false);

  function copyValue(key: string, value: string) {
    void navigator.clipboard?.writeText(value);
    setCopiedField(key);
    window.setTimeout(() => {
      setCopiedField((prev) => (prev === key ? null : prev));
    }, 1500);
  }

  async function handleSaveProfile(event: FormEvent) {
    event.preventDefault();
    setProfileError(null);
    setSavingProfile(true);
    try {
      const res = await api.put<{
        data: { token: string; user: AuthUser };
        message: string;
      }>("/auth/profile", { full_name: fullName, email });
      onProfileUpdated(res.data.token, res.data.user, "Profile details updated in MySQL.");
      setEditProfileOpen(false);
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSavingProfile(false);
    }
  }

  async function handleChangePassword(event: FormEvent) {
    event.preventDefault();
    setPassError(null);
    if (newPassword !== confirmPassword) {
      setPassError("New password and confirmation do not match.");
      return;
    }
    setSavingPass(true);
    try {
      await api.put("/auth/password", {
        current_password: currentPassword,
        new_password: newPassword,
      });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      setChangePassOpen(false);
      onNotifySuccess("Password updated in MySQL.");
    } catch (err) {
      setPassError(err instanceof Error ? err.message : "Failed to update password.");
    } finally {
      setSavingPass(false);
    }
  }

  if (initialSubView === "account") {
    return (
      <>
        <div className="account-back-header">
          <button
            type="button"
            className="btn-icon"
            aria-label="Back to Settings"
            onClick={() => onSubViewChange("hub")}
          >
            <ChevronLeft size={18} />
          </button>
          <div>
            <h1 className="page-title">Account</h1>
            <p className="page-subtitle">
              Update your profile details and manage account security settings.
            </p>
          </div>
        </div>

        <div className="account-grid">
          <section className="card account-card">
            <div className="account-card-header">
              <h2 className="card-title">Personal details</h2>
              <button
                type="button"
                className="btn-icon"
                aria-label="Edit personal details"
                onClick={() => {
                  setFullName(user.full_name);
                  setEmail(user.email);
                  setProfileError(null);
                  setEditProfileOpen(true);
                }}
              >
                <Pencil size={15} />
              </button>
            </div>

            <div className="account-identity">
              <div className="avatar-circle" aria-hidden="true">
                {getInitials(user.full_name)}
              </div>
              <span className="cell-primary" style={{ fontSize: "1rem" }}>
                {user.full_name}
              </span>
              <span className="status-pill is-neutral">
                {user.role === "admin" ? "Admin" : "Trainer"}
              </span>
            </div>

            <div className="account-fields-row">
              <div className="field">
                <span className="field-label">Email</span>
                <div className="copy-box">
                  <span className="copy-value">{user.email}</span>
                  <button
                    type="button"
                    className="copy-btn"
                    aria-label="Copy email"
                    onClick={() => copyValue("email", user.email)}
                  >
                    {copiedField === "email" ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>

              <div className="field">
                <span className="field-label">Account ID</span>
                <div className="copy-box">
                  <span className="copy-value mono">
                    usr_{String(user.id).padStart(4, "0")}
                  </span>
                  <button
                    type="button"
                    className="copy-btn"
                    aria-label="Copy account ID"
                    onClick={() =>
                      copyValue("id", `usr_${String(user.id).padStart(4, "0")}`)
                    }
                  >
                    {copiedField === "id" ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                </div>
              </div>
            </div>
          </section>

          <section className="card account-card">
            <div className="account-card-header">
              <h2 className="card-title">Sign-in and security</h2>
            </div>

            <div className="security-list">
              <div className="security-row">
                <div className="security-left">
                  <div className="tile-icon">
                    <KeyRound size={16} aria-hidden="true" />
                  </div>
                  <div>
                    <div className="cell-primary">Password</div>
                    <div className="cell-secondary">
                      Update the password you use to sign in to Gym Manager.
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-tinted"
                  onClick={() => {
                    setPassError(null);
                    setChangePassOpen(true);
                  }}
                >
                  Change password
                </button>
              </div>

              <div className="security-row">
                <div className="security-left">
                  <div className="tile-icon">
                    <ShieldCheck size={16} aria-hidden="true" />
                  </div>
                  <div>
                    <div className="cell-primary">Role permissions</div>
                    <div className="cell-secondary">
                      {user.role === "admin"
                        ? "Full access to members, trainers, plans, and payments."
                        : "Scoped coaching access to assigned members and linked plans."}
                    </div>
                  </div>
                </div>
                <span className="status-pill is-positive">
                  {user.role === "admin" ? "Admin" : "Trainer"}
                </span>
              </div>
            </div>
          </section>
        </div>

        <section className="card account-card">
          <div className="account-card-header">
            <div>
              <h2 className="card-title">Active sessions</h2>
              <p className="page-subtitle">Manage your current signed-in session.</p>
            </div>
          </div>

          <div className="security-row">
            <div className="security-left">
              <div className="tile-icon">
                <Monitor size={16} aria-hidden="true" />
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                  <span className="cell-primary">Current browser</span>
                  <span className="status-pill is-positive">This device</span>
                </div>
                <div className="cell-secondary">
                  Auto-sync every {Math.round(autoSyncMs / 1000)}s · DBngin MySQL{" "}
                  {dbConnected ? "connected" : "offline"}
                </div>
              </div>
            </div>
            <button type="button" className="btn btn-tinted" onClick={onLogout}>
              <LogOut size={15} aria-hidden="true" />
              <span>Sign out</span>
            </button>
          </div>
        </section>

        {editProfileOpen && (
          <ModalSheet
            title="Edit personal details"
            subtitle="Changes save directly to the MySQL users table."
            onClose={() => setEditProfileOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn-tinted"
                  onClick={() => setEditProfileOpen(false)}
                  disabled={savingProfile}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="profile-edit-form"
                  className="btn btn-prominent"
                  disabled={savingProfile}
                >
                  {savingProfile ? "Saving..." : "Save details"}
                </button>
              </>
            }
          >
            <form id="profile-edit-form" onSubmit={handleSaveProfile} className="drawer-form">
              {profileError && (
                <div className="banner is-error" role="alert">
                  <span>{profileError}</span>
                </div>
              )}
              <label className="field">
                <span className="field-label">Full name *</span>
                <input
                  className="input"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Email address *</span>
                <input
                  type="email"
                  className="input"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            </form>
          </ModalSheet>
        )}

        {changePassOpen && (
          <ModalSheet
            title="Change password"
            subtitle="Enter your current password and choose a new one (min 6 chars)."
            onClose={() => setChangePassOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn-tinted"
                  onClick={() => setChangePassOpen(false)}
                  disabled={savingPass}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  form="password-change-form"
                  className="btn btn-prominent"
                  disabled={savingPass}
                >
                  {savingPass ? "Updating..." : "Update password"}
                </button>
              </>
            }
          >
            <form id="password-change-form" onSubmit={handleChangePassword} className="drawer-form">
              {passError && (
                <div className="banner is-error" role="alert">
                  <span>{passError}</span>
                </div>
              )}
              <label className="field">
                <span className="field-label">Current password *</span>
                <input
                  type="password"
                  className="input"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">New password *</span>
                <input
                  type="password"
                  className="input"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                />
              </label>
              <label className="field">
                <span className="field-label">Confirm new password *</span>
                <input
                  type="password"
                  className="input"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </label>
            </form>
          </ModalSheet>
        )}
      </>
    );
  }

  return (
    <>
      <div className="page-header">
        <h1 className="page-title">Settings</h1>
        <p className="page-subtitle">
          Manage your account, gym modules, and MySQL environment configuration.
        </p>
      </div>

      <section className="settings-section-card">
        <h2 className="settings-section-title">Your Profile</h2>
        <div className="settings-grid">
          <button
            type="button"
            className="settings-tile"
            onClick={() => onSubViewChange("account")}
          >
            <div className="tile-icon">
              <User size={16} aria-hidden="true" />
            </div>
            <div>
              <div className="tile-title">Account</div>
              <div className="tile-desc">
                Personal details, password security, and active session
              </div>
            </div>
          </button>
        </div>
      </section>

      <section className="settings-section-card">
        <h2 className="settings-section-title">Gym Operations</h2>
        <div className="settings-grid">
          <button
            type="button"
            className="settings-tile"
            onClick={() => onNavigateSection("memberships")}
          >
            <div className="tile-icon">
              <Users size={16} aria-hidden="true" />
            </div>
            <div>
              <div className="tile-title">Memberships</div>
              <div className="tile-desc">Member profiles, plans, and trainer links</div>
            </div>
          </button>

          <button
            type="button"
            className="settings-tile"
            onClick={() => onNavigateSection("trainers")}
          >
            <div className="tile-icon">
              <UserCheck size={16} aria-hidden="true" />
            </div>
            <div>
              <div className="tile-title">Trainers and Access</div>
              <div className="tile-desc">Coaching staff roster and specialty coverage</div>
            </div>
          </button>

          <button
            type="button"
            className="settings-tile"
            onClick={() => onNavigateSection("plans")}
          >
            <div className="tile-icon">
              <Layers size={16} aria-hidden="true" />
            </div>
            <div>
              <div className="tile-title">Subscription Plans</div>
              <div className="tile-desc">Duration tiers, pricing, and enrollment rules</div>
            </div>
          </button>

          <button
            type="button"
            className="settings-tile"
            onClick={() => onNavigateSection("payments")}
          >
            <div className="tile-icon">
              <CreditCard size={16} aria-hidden="true" />
            </div>
            <div>
              <div className="tile-title">Payment Records</div>
              <div className="tile-desc">UPI, card, cash, and net banking settlements</div>
            </div>
          </button>
        </div>
      </section>

      <section className="settings-section-card">
        <h2 className="settings-section-title">Database and Environment</h2>
        <div className="settings-grid">
          <div className="settings-tile is-static">
            <div className="tile-icon">
              <Database size={16} aria-hidden="true" />
            </div>
            <div>
              <div className="tile-title">DBngin MySQL 8.4</div>
              <div className="tile-desc">
                127.0.0.1:3306 · {dbConnected ? "Connected" : "Offline"} · TablePlus ready
              </div>
            </div>
          </div>

          <div className="settings-tile is-static">
            <div className="tile-icon">
              <ShieldCheck size={16} aria-hidden="true" />
            </div>
            <div>
              <div className="tile-title">
                {devMode ? "Developer Mode Enabled" : "Production Mode"}
              </div>
              <div className="tile-desc">
                Controlled by DEV_MODE in .env · Auto-sync every {Math.round(autoSyncMs / 1000)}s
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
