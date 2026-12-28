import { useCallback, useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";
import {
  api,
  ApiError,
  clearStoredSession,
  getStoredToken,
  getStoredUserJson,
  setOnUnauthorized,
  setStoredSession,
} from "./api/client";
import { LayoutChrome } from "./components/LayoutChrome";
import type {
  AppConfig,
  AuthUser,
  Membership,
  NavSection,
  OverviewData,
  Payment,
  SubscriptionPlan,
  Trainer,
} from "./types/gym";
import { LoginView } from "./views/LoginView";
import { OverviewView } from "./views/OverviewView";
import { MembershipsView } from "./views/MembershipsView";
import { TrainersView } from "./views/TrainersView";
import { PlansView } from "./views/PlansView";
import { PaymentsView } from "./views/PaymentsView";
import { SettingsView } from "./views/SettingsView";

interface BannerState {
  id: number;
  type: "success" | "error";
  text: string;
}

const DEFAULT_CONFIG: AppConfig = {
  devMode: false,
  autoSyncMs: 30000,
  demoCredentials: null,
};

function readInitialUser(): AuthUser | null {
  const token = getStoredToken();
  const raw = getStoredUserJson();
  if (!token || !raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function App() {
  const [pathname, setPathname] = useState<string>(() => window.location.pathname);
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [user, setUser] = useState<AuthUser | null>(readInitialUser);

  const [section, setSection] = useState<NavSection>("overview");
  const [searchQuery, setSearchQuery] = useState("");
  const [dbConnected, setDbConnected] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [syncPhase, setSyncPhase] = useState<"idle" | "syncing" | "done">("idle");
  const [banner, setBanner] = useState<BannerState | null>(null);
  const bannerSeqRef = useRef(0);
  const loadingRef = useRef(false);
  const syncDoneTimerRef = useRef<number | null>(null);

  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [trainers, setTrainers] = useState<Trainer[]>([]);
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  const [createSheetSection, setCreateSheetSection] = useState<NavSection | null>(null);
  const [preselectedMemberId, setPreselectedMemberId] = useState<number | null>(null);
  const [settingsSubView, setSettingsSubView] = useState<"hub" | "account">("hub");

  const navigateRoute = useCallback((nextPath: string) => {
    if (window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }
    setPathname(nextPath);
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const handleLogout = useCallback(() => {
    clearStoredSession();
    setUser(null);
    setOverview(null);
    setMemberships([]);
    setTrainers([]);
    setPlans([]);
    setPayments([]);
    navigateRoute("/login");
  }, [navigateRoute]);

  useEffect(() => {
    setOnUnauthorized(handleLogout);
    return () => setOnUnauthorized(null);
  }, [handleLogout]);

  useEffect(() => {
    api
      .get<{ data: AppConfig }>("/config")
      .then((res) => setConfig(res.data))
      .catch(() => {
        /* keep safe default config */
      });
  }, []);

  useEffect(() => {
    if (!user && pathname !== "/login") {
      navigateRoute("/login");
    } else if (user && pathname === "/login") {
      navigateRoute("/");
    }
  }, [user, pathname, navigateRoute]);

  const showBanner = useCallback((type: "success" | "error", text: string) => {
    bannerSeqRef.current += 1;
    setBanner({ id: bannerSeqRef.current, type, text });
  }, []);

  useEffect(() => {
    if (!banner || banner.type !== "success") return;
    const timer = window.setTimeout(() => {
      setBanner((prev) => (prev?.id === banner.id ? null : prev));
    }, 3200);
    return () => window.clearTimeout(timer);
  }, [banner]);

  const refreshAll = useCallback(
    async (cueMode: "none" | "manual" | "auto" = "none") => {
      if (!user || loadingRef.current) return;
      loadingRef.current = true;
      setLoading(true);
      if (cueMode !== "none") {
        if (syncDoneTimerRef.current !== null) {
          window.clearTimeout(syncDoneTimerRef.current);
          syncDoneTimerRef.current = null;
        }
        setSyncPhase("syncing");
      }
      const minDelay =
        cueMode !== "none" ? new Promise((resolve) => setTimeout(resolve, 650)) : null;

      try {
        const [healthRes, overviewRes, membershipsRes, trainersRes, plansRes, paymentsRes] =
          await Promise.all([
            api.get<{ status: string }>("/health"),
            api.get<{ data: OverviewData }>("/overview"),
            api.get<{ data: Membership[] }>("/memberships"),
            api.get<{ data: Trainer[] }>("/trainers"),
            api.get<{ data: SubscriptionPlan[] }>("/plans"),
            api.get<{ data: Payment[] }>("/payments"),
          ]);
        if (minDelay) await minDelay;
        setDbConnected(healthRes.status === "ok");
        setOverview(overviewRes.data);
        setMemberships(membershipsRes.data);
        setTrainers(trainersRes.data);
        setPlans(plansRes.data);
        setPayments(paymentsRes.data);

        if (cueMode !== "none") {
          setSyncPhase("done");
          syncDoneTimerRef.current = window.setTimeout(() => {
            setSyncPhase("idle");
            syncDoneTimerRef.current = null;
          }, 950);
        }
      } catch (err) {
        if (minDelay) await minDelay;
        setDbConnected(false);
        setSyncPhase("idle");
        showBanner(
          "error",
          err instanceof ApiError
            ? err.message
            : "Unable to reach the backend API. Start the server and DBngin MySQL.",
        );
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [user, showBanner],
  );

  useEffect(() => {
    if (user) {
      void refreshAll("none");
    }
  }, [user, refreshAll]);

  useEffect(() => {
    if (!user) return;
    const interval = window.setInterval(() => {
      if (!document.hidden && createSheetSection === null) {
        void refreshAll("auto");
      }
    }, config.autoSyncMs);
    return () => window.clearInterval(interval);
  }, [user, config.autoSyncMs, createSheetSection, refreshAll]);

  if (!user || pathname === "/login") {
    return (
      <LoginView
        config={config}
        onSuccess={(token, nextUser) => {
          setStoredSession(token, JSON.stringify(nextUser));
          setUser(nextUser);
          setSection("overview");
          navigateRoute("/");
        }}
      />
    );
  }

  async function saveResource(
    endpoint: string,
    payload: Record<string, unknown>,
    editId?: number,
    label = "Record",
  ) {
    if (editId) {
      await api.put(`${endpoint}/${editId}`, payload);
      showBanner("success", `${label} updated.`);
    } else {
      await api.post(endpoint, payload);
      showBanner("success", `${label} created.`);
    }
    await refreshAll("none");
  }

  async function deleteResource(endpoint: string, id: number, label = "Record") {
    await api.delete(`${endpoint}/${id}`);
    showBanner("success", `${label} deleted.`);
    await refreshAll("none");
  }

  return (
    <LayoutChrome
      activeSection={section}
      onNavigate={(next) => {
        setCreateSheetSection(null);
        setPreselectedMemberId(null);
        setSearchQuery("");
        if (next === "settings") setSettingsSubView("hub");
        setSection(next);
      }}
      onOpenProfile={() => {
        setCreateSheetSection(null);
        setPreselectedMemberId(null);
        setSettingsSubView("account");
        setSection("settings");
      }}
      searchQuery={searchQuery}
      onSearchChange={setSearchQuery}
      onRefresh={() => void refreshAll("manual")}
      onLogout={handleLogout}
      loading={loading}
      syncPhase={syncPhase}
      dbConnected={dbConnected}
      devMode={config.devMode}
      user={user}
      counts={{
        memberships: memberships.length,
        trainers: trainers.length,
        plans: plans.length,
        payments: payments.length,
      }}
    >
      {banner && (
        <div
          key={banner.id}
          className={`banner ${banner.type === "success" ? "is-success" : "is-error"}`}
          role="status"
        >
          <div className="banner-content">
            {banner.type === "success" ? (
              <CheckCircle2 size={16} aria-hidden="true" />
            ) : (
              <AlertCircle size={16} aria-hidden="true" />
            )}
            <span>{banner.text}</span>
          </div>
          <button
            type="button"
            className="btn-icon"
            aria-label="Dismiss notification"
            onClick={() => setBanner(null)}
          >
            <X size={16} />
          </button>
        </div>
      )}

      {section === "overview" && (
        <OverviewView
          data={overview}
          searchQuery={searchQuery}
          userRole={user.role}
          onNavigate={(next) => setSection(next)}
        />
      )}

      {section === "memberships" && (
        <MembershipsView
          memberships={memberships}
          plans={plans}
          trainers={trainers}
          globalSearch={searchQuery}
          userRole={user.role}
          sheetOpen={createSheetSection === "memberships"}
          onOpenCreate={() => setCreateSheetSection("memberships")}
          onCloseSheet={() => setCreateSheetSection(null)}
          onRecordPayment={(memberId) => {
            setPreselectedMemberId(memberId);
            setSection("payments");
            setCreateSheetSection("payments");
          }}
          onSave={(payload, editId) =>
            saveResource("/memberships", payload, editId, "Membership")
          }
          onDelete={(id) => deleteResource("/memberships", id, "Membership")}
        />
      )}

      {section === "trainers" && (
        <TrainersView
          trainers={trainers}
          globalSearch={searchQuery}
          userRole={user.role}
          sheetOpen={createSheetSection === "trainers"}
          onOpenCreate={() => setCreateSheetSection("trainers")}
          onCloseSheet={() => setCreateSheetSection(null)}
          onSave={(payload, editId) => saveResource("/trainers", payload, editId, "Trainer")}
          onDelete={(id) => deleteResource("/trainers", id, "Trainer")}
        />
      )}

      {section === "plans" && (
        <PlansView
          plans={plans}
          globalSearch={searchQuery}
          userRole={user.role}
          sheetOpen={createSheetSection === "plans"}
          onOpenCreate={() => setCreateSheetSection("plans")}
          onCloseSheet={() => setCreateSheetSection(null)}
          onSave={(payload, editId) =>
            saveResource("/plans", payload, editId, "Subscription plan")
          }
          onDelete={(id) => deleteResource("/plans", id, "Subscription plan")}
        />
      )}

      {section === "payments" && (
        <PaymentsView
          payments={payments}
          memberships={memberships}
          plans={plans}
          globalSearch={searchQuery}
          userRole={user.role}
          initialMemberId={preselectedMemberId}
          sheetOpen={createSheetSection === "payments"}
          onOpenCreate={() => {
            setPreselectedMemberId(null);
            setCreateSheetSection("payments");
          }}
          onCloseSheet={() => {
            setPreselectedMemberId(null);
            setCreateSheetSection(null);
          }}
          onSave={(payload, editId) => saveResource("/payments", payload, editId, "Payment")}
          onDelete={(id) => deleteResource("/payments", id, "Payment")}
        />
      )}

      {section === "settings" && (
        <SettingsView
          user={user}
          devMode={config.devMode}
          autoSyncMs={config.autoSyncMs}
          dbConnected={dbConnected}
          initialSubView={settingsSubView}
          onSubViewChange={setSettingsSubView}
          onNavigateSection={(next) => setSection(next)}
          onProfileUpdated={(token, nextUser, msg) => {
            setStoredSession(token, JSON.stringify(nextUser));
            setUser(nextUser);
            showBanner("success", msg);
          }}
          onNotifySuccess={(msg) => showBanner("success", msg)}
          onLogout={handleLogout}
        />
      )}
    </LayoutChrome>
  );
}

export default App;
