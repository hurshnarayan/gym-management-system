import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Database,
  Dumbbell,
  Layers,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  Search,
  Settings,
  User,
  UserCheck,
  Users,
} from "lucide-react";
import type { AuthUser, NavSection } from "../types/gym";

interface NavItem {
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}

export const PRIMARY_NAV_ITEMS: NavItem[] = [
  { id: "overview", label: "Overview", shortLabel: "Home", icon: LayoutDashboard },
  { id: "memberships", label: "Memberships", shortLabel: "Members", icon: Users },
  { id: "trainers", label: "Trainers", shortLabel: "Trainers", icon: UserCheck },
  { id: "plans", label: "Plans", shortLabel: "Plans", icon: Layers },
  { id: "payments", label: "Payments", shortLabel: "Payments", icon: CreditCard },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.slice(0, 2).toUpperCase();
}

interface LayoutChromeProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  onOpenProfile: () => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onRefresh: () => void;
  onLogout: () => void;
  loading: boolean;
  syncPhase: "idle" | "syncing" | "done";
  dbConnected: boolean | null;
  devMode: boolean;
  user: AuthUser;
  counts?: Partial<Record<NavSection, number>>;
  children: ReactNode;
}

export function LayoutChrome({
  activeSection,
  onNavigate,
  onOpenProfile,
  searchQuery,
  onSearchChange,
  onRefresh,
  onLogout,
  loading,
  syncPhase,
  dbConnected,
  devMode,
  user,
  counts = {},
  children,
}: LayoutChromeProps) {
  const searchInputRef = useRef<HTMLInputElement>(null);
  const accountBtnRef = useRef<HTMLButtonElement>(null);
  const accountMenuRef = useRef<HTMLDivElement>(null);

  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return window.localStorage.getItem("gym_sidebar_collapsed") === "true";
  });
  const [suppressHover, setSuppressHover] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  function toggleCollapsed(button: HTMLButtonElement) {
    button.blur();
    setCollapsed((prev) => {
      const next = !prev;
      window.localStorage.setItem("gym_sidebar_collapsed", String(next));
      setSuppressHover(next);
      return next;
    });
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isTyping =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.tagName === "SELECT";
      if (event.key === "/" && !isTyping) {
        event.preventDefault();
        searchInputRef.current?.focus();
      } else if (event.key === "Escape") {
        setAccountMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!accountMenuOpen) return;
    function onPointerDown(event: MouseEvent) {
      const target = event.target as Node;
      if (
        accountMenuRef.current &&
        !accountMenuRef.current.contains(target) &&
        accountBtnRef.current &&
        !accountBtnRef.current.contains(target)
      ) {
        setAccountMenuOpen(false);
      }
    }
    window.addEventListener("mousedown", onPointerDown);
    return () => window.removeEventListener("mousedown", onPointerDown);
  }, [accountMenuOpen]);

  return (
    <div className="page-wrapper">
      {devMode && (
        <div className="dev-banner" role="status">
          <AlertTriangle size={15} aria-hidden="true" />
          <span>You are in developer mode. Auto-sync and test credentials are enabled.</span>
        </div>
      )}

      <div className="app-shell">
        <div
          className={`sidebar-slot ${collapsed ? "is-collapsed" : ""} ${
            !suppressHover ? "allow-hover" : ""
          }`}
          onMouseLeave={() => setSuppressHover(false)}
        >
          <div className="vertical-wordmark is-sidebar" aria-hidden="true">
            GYM
          </div>
          <aside className="sidebar" aria-label="Primary Navigation">
            <button
              type="button"
              className="sidebar-collapse-handle"
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              title={collapsed ? "Pin sidebar open" : "Collapse sidebar"}
              onClick={(e) => toggleCollapsed(e.currentTarget)}
            >
              {collapsed ? <ChevronRight size={15} /> : <ChevronLeft size={15} />}
            </button>

            <div className="sidebar-inner">
              <div className="sidebar-brand" title="Gym Manager">
                <div className="brand-icon" aria-hidden="true">
                  <Dumbbell size={15} strokeWidth={2.2} />
                </div>
                <span className="sidebar-brand-label">Gym Manager</span>
              </div>

              <nav className="sidebar-nav">
                {PRIMARY_NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const isActive = item.id === activeSection;
                  const label =
                    item.id === "memberships" && user.role === "trainer"
                      ? "My Members"
                      : item.label;
                  const count = counts[item.id];
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`sidebar-row ${isActive ? "is-active" : ""}`}
                      aria-current={isActive ? "page" : undefined}
                      onClick={() => onNavigate(item.id)}
                    >
                      <span className="sidebar-row-icon-wrap" aria-hidden="true">
                        <Icon size={17} strokeWidth={1.9} />
                      </span>
                      <span className="sidebar-row-label">{label}</span>
                      {typeof count === "number" && (
                        <span className="sidebar-row-count">{count}</span>
                      )}
                    </button>
                  );
                })}
              </nav>

              <div className="sidebar-bottom">
                <div className="sidebar-divider" />
                <button
                  type="button"
                  className={`sidebar-row ${activeSection === "settings" ? "is-active" : ""}`}
                  aria-current={activeSection === "settings" ? "page" : undefined}
                  onClick={() => onNavigate("settings")}
                >
                  <span className="sidebar-row-icon-wrap" aria-hidden="true">
                    <Settings size={17} strokeWidth={1.9} />
                  </span>
                  <span className="sidebar-row-label">Settings</span>
                </button>
              </div>
            </div>
          </aside>
        </div>

        <div className="workspace-frame">
          <div className="workspace">
            <div className="workspace-stage">
              <main className="content-main">
              {/* Inline borderless header controls (no boxed navbar div) */}
              <div className="workspace-top-row">
                <div className="global-search">
                  <Search size={15} className="global-search-icon" aria-hidden="true" />
                  <input
                    ref={searchInputRef}
                    type="search"
                    className="global-search-input"
                    placeholder="Search current view..."
                    aria-label="Search current view"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                  />
                  <span className="kbd-hint" aria-hidden="true">
                    /
                  </span>
                </div>

                <div className="topbar-right">
                  <button
                    type="button"
                    className={`btn-icon sync-trigger-btn ${
                      syncPhase === "syncing" ? "is-syncing" : ""
                    } ${syncPhase === "done" ? "is-done" : ""}`}
                    title={
                      syncPhase === "syncing"
                        ? "Syncing with MySQL..."
                        : syncPhase === "done"
                          ? "Synced with MySQL"
                          : "Reload records from MySQL"
                    }
                    aria-label={
                      syncPhase === "syncing" ? "Syncing with MySQL" : "Reload records"
                    }
                    onClick={onRefresh}
                    disabled={loading}
                  >
                    <span
                      className={`morph-icon ${syncPhase !== "done" ? "is-visible" : ""}`}
                      aria-hidden="true"
                    >
                      <RefreshCw
                        size={17}
                        className={syncPhase === "syncing" ? "is-spinning" : ""}
                      />
                    </span>
                    <span
                      className={`morph-icon is-done ${syncPhase === "done" ? "is-visible" : ""}`}
                      aria-hidden="true"
                    >
                      <Check size={17} strokeWidth={2.3} />
                    </span>
                  </button>

                  <span
                    className={`db-status-dot ${
                      dbConnected === true
                        ? "is-ok"
                        : dbConnected === false
                          ? "is-down"
                          : ""
                    }`}
                    title={
                      dbConnected === true
                        ? "DBngin MySQL 8.4 Connected (127.0.0.1:3306)"
                        : dbConnected === false
                          ? "MySQL Offline (Start DBngin)"
                          : "Checking MySQL..."
                    }
                    aria-label={dbConnected ? "MySQL Connected" : "MySQL Offline"}
                  >
                    <Database size={17} aria-hidden="true" />
                  </span>

                  <button
                    type="button"
                    className="btn-icon"
                    title="Settings"
                    aria-label="Open Settings"
                    onClick={() => onNavigate("settings")}
                  >
                    <Settings size={17} aria-hidden="true" />
                  </button>

                  <div className="account-menu-wrap">
                    <button
                      ref={accountBtnRef}
                      type="button"
                      className="avatar-trigger"
                      aria-label="Account options"
                      aria-haspopup="menu"
                      aria-expanded={accountMenuOpen}
                      onClick={() => setAccountMenuOpen((prev) => !prev)}
                    >
                      <span>{getInitials(user.full_name)}</span>
                    </button>

                    {accountMenuOpen && (
                      <div ref={accountMenuRef} role="menu" className="account-popover">
                        <div className="account-popover-header">
                          <span className="account-popover-title">
                            {user.role === "admin" ? "Admin account" : "Trainer account"}
                          </span>
                          <span className="account-popover-user">{user.full_name}</span>
                        </div>

                        <button
                          type="button"
                          role="menuitem"
                          className="context-menu-item"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onOpenProfile();
                          }}
                        >
                          <User size={14} aria-hidden="true" />
                          <span>Profile</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          className="context-menu-item"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onNavigate("settings");
                          }}
                        >
                          <Settings size={14} aria-hidden="true" />
                          <span>Settings</span>
                        </button>

                        <div className="context-menu-divider" />

                        <button
                          type="button"
                          role="menuitem"
                          className="context-menu-item is-danger"
                          onClick={() => {
                            setAccountMenuOpen(false);
                            onLogout();
                          }}
                        >
                          <LogOut size={14} aria-hidden="true" />
                          <span>Sign out</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {children}
              </main>
            </div>
          </div>
        </div>

        <nav className="tab-bar" aria-label="Compact Navigation">
          {[
            ...PRIMARY_NAV_ITEMS.slice(0, 4),
            {
              id: "settings" as NavSection,
              label: "Settings",
              shortLabel: "Settings",
              icon: Settings,
            },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = item.id === activeSection;
            return (
              <button
                key={item.id}
                type="button"
                className={`tab-item ${isActive ? "is-active" : ""}`}
                aria-current={isActive ? "page" : undefined}
                onClick={() => onNavigate(item.id)}
              >
                <Icon size={17} strokeWidth={1.9} aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
