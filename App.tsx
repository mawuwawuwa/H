import { useState, useEffect } from "react";
import { StoreProvider, useStore } from "./store";
import { EditModeProvider, useEditMode } from "./context/EditModeContext";
import { IncomeTab } from "./components/income/IncomeTab";
import { ExpensesTab } from "./components/expenses/ExpensesTab";
import { GoalsTab } from "./components/goals/GoalsTab";
import { AnalysisTab } from "./components/analysis/AnalysisTab";
import { NotesTab } from "./components/notes/NotesTab";
import {
  Wallet, Receipt, Target, PieChart, Notebook, Settings, Download, X,
  CheckCircle2, XCircle, Bell, BellOff, FileArchive, Loader2,
  Pencil, Grid2x2, ListChecks,
} from "lucide-react";
import {
  useNotifications,
  requestNotificationPermission,
  getNotificationPermission,
} from "./hooks/useNotifications";

type Tab = "income" | "expenses" | "goals" | "analysis" | "notes";

const TABS: { key: Tab; label: string; Icon: React.FC<{ size?: number }> }[] = [
  { key: "income",   label: "Income",   Icon: Wallet   },
  { key: "expenses", label: "Expenses", Icon: Receipt  },
  { key: "goals",    label: "Goals",    Icon: Target   },
  { key: "analysis", label: "Analysis", Icon: PieChart },
  { key: "notes",    label: "Notes",    Icon: Notebook },
];

interface DeployStatus { name: string; connected: boolean; note?: string; }

function StatusRow({ name, connected, note }: DeployStatus) {
  return (
    <div className="flex items-center justify-between py-2">
      <div>
        <span className="text-sm font-medium">{name}</span>
        {note && <p className="text-xs text-muted">{note}</p>}
      </div>
      <div className="flex items-center gap-1.5">
        {connected ? (
          <>
            <CheckCircle2 size={15} style={{ color: "#10b981" }} />
            <span className="text-xs font-semibold" style={{ color: "#10b981" }}>Connected</span>
          </>
        ) : (
          <>
            <XCircle size={15} style={{ color: "#94a3b8" }} />
            <span className="text-xs font-semibold text-muted">Not connected</span>
          </>
        )}
      </div>
    </div>
  );
}

function AppInner() {
  const { online, state } = useStore();
  const { editBottoms, editIcons, setEditBottoms, setEditIcons } = useEditMode();

  const [tab, setTab] = useState<Tab>("income");
  const [dark, setDark] = useState(() => {
    const stored = localStorage.getItem("2030_dark");
    return stored !== null ? stored === "true" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  });
  const [showSettings, setShowSettings] = useState(false);
  const [deferredInstall, setDeferredInstall] = useState<Event | null>(null);
  const [notifEnabled, setNotifEnabled] = useState(() => localStorage.getItem("2030_notif") === "true");
  const [notifPerm, setNotifPerm] = useState<ReturnType<typeof getNotificationPermission>>(getNotificationPermission);
  const [exporting, setExporting] = useState(false);

  useNotifications(state, notifEnabled);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
    localStorage.setItem("2030_dark", String(dark));
  }, [dark]);

  useEffect(() => {
    const handler = (e: Event) => { e.preventDefault(); setDeferredInstall(e); };
    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, []);

  const install = async () => {
    if (!deferredInstall) return;
    (deferredInstall as BeforeInstallPromptEvent).prompt();
    await (deferredInstall as BeforeInstallPromptEvent).userChoice;
    setDeferredInstall(null);
  };

  const downloadExport = async () => {
    setExporting(true);
    try {
      const res = await fetch("/api/export-project");
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "2030-finance-app.zip";
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      alert("Export failed. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const toggleNotifications = async (on: boolean) => {
    if (on) {
      const granted = await requestNotificationPermission();
      setNotifPerm(getNotificationPermission());
      if (!granted) { setNotifEnabled(false); localStorage.setItem("2030_notif", "false"); return; }
    }
    setNotifEnabled(on);
    localStorage.setItem("2030_notif", String(on));
  };

  const isVercel  = window.location.hostname.includes("vercel.app");
  const isNetlify = window.location.hostname.includes("netlify.app");

  const deployStatuses: DeployStatus[] = [
    { name: "Firebase",  connected: online,    note: "Auth & Firestore project" },
    { name: "Firestore", connected: online,    note: "Real-time database sync" },
    { name: "Vercel",    connected: isVercel,  note: isVercel  ? window.location.hostname : "Deploy to get a .vercel.app URL" },
    { name: "Netlify",   connected: isNetlify, note: isNetlify ? window.location.hostname : "Deploy to get a .netlify.app URL" },
    { name: "GitHub",    connected: false,     note: "Connect via Vercel/Netlify dashboard" },
  ];

  const notifUnsupported = notifPerm === "unsupported";
  const notifDenied      = notifPerm === "denied";
  const anyEditActive    = editBottoms || editIcons;

  return (
    <div className="app-shell">
      <header className="app-header">
        <h1 className="brand">2030<span className="brand-dot">•</span></h1>
        <div className="flex items-center gap-1">
          <span
            className={`sync-dot ${online ? "online" : ""}`}
            title={online ? "Realtime sync active" : "Offline – local mode"}
          />
          {anyEditActive && (
            <span
              className="text-xs font-semibold px-2 py-1 rounded-full"
              style={{ background: "rgba(239,68,68,.12)", color: "#ef4444", border: "1px solid rgba(239,68,68,.25)" }}
            >
              Edit ON
            </span>
          )}
          {deferredInstall && (
            <button className="icon-btn" onClick={install} title="Install app">
              <Download size={20} />
            </button>
          )}
          <button className="icon-btn" onClick={() => setShowSettings(true)}>
            <Settings size={20} />
          </button>
        </div>
      </header>

      <main className="tab-content">
        {TABS.map(({ key }) => (
          <div key={key} className={`tab-pane ${tab === key ? "active" : ""}`}>
            {key === "income"   && <IncomeTab />}
            {key === "expenses" && <ExpensesTab />}
            {key === "goals"    && <GoalsTab />}
            {key === "analysis" && <AnalysisTab />}
            {key === "notes"    && <NotesTab />}
          </div>
        ))}
      </main>

      <nav className="bottom-nav">
        {TABS.map(({ key, label, Icon }) => (
          <button
            key={key}
            className={`nav-btn ${tab === key ? "active" : ""}`}
            onClick={() => setTab(key)}
          >
            <Icon size={22} />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      {showSettings && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
          style={{ background: "rgba(0,0,0,.5)", backdropFilter: "blur(4px)" }}
          onClick={(e) => { if (e.target === e.currentTarget) setShowSettings(false); }}
        >
          <div
            className="w-full sm:max-w-sm rounded-t-2xl sm:rounded-2xl shadow-2xl px-6 py-6 animate-slide-up max-h-[90dvh] overflow-y-auto"
            style={{ background: "var(--surface)" }}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">Settings</h3>
              <button className="icon-btn" onClick={() => setShowSettings(false)}><X size={18} /></button>
            </div>

            {/* Dark mode */}
            <label className="row-toggle">
              <span>Dark mode</span>
              <input type="checkbox" checked={dark} onChange={(e) => setDark(e.target.checked)} />
            </label>

            <hr className="my-3" style={{ borderColor: "var(--border-color)" }} />

            {/* ── EDIT MODES ── */}
            <p className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Edit Modes</p>
            <div
              className="rounded-xl overflow-hidden mb-1"
              style={{ border: "1px solid var(--border-color)" }}
            >
              {/* Edit for all bottom sections */}
              <div
                className="flex items-center justify-between px-3 py-3"
                style={{ background: "var(--surface-2)" }}
              >
                <div className="flex items-center gap-2">
                  <ListChecks size={16} style={{ color: editBottoms ? "#f97316" : "var(--muted)" }} />
                  <div>
                    <p className="text-sm font-medium">Edit all bottom sections</p>
                    <p className="text-xs text-muted">
                      {editBottoms
                        ? "Active — tap cards to manage and delete entries"
                        : "Enable to manage entries inside any section"}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={editBottoms}
                  onChange={(e) => setEditBottoms(e.target.checked)}
                />
              </div>

              <div style={{ height: 1, background: "var(--border-color)" }} />

              {/* Edit for all icons */}
              <div
                className="flex items-center justify-between px-3 py-3"
                style={{ background: "var(--surface-2)" }}
              >
                <div className="flex items-center gap-2">
                  <Grid2x2 size={16} style={{ color: editIcons ? "#ef4444" : "var(--muted)" }} />
                  <div>
                    <p className="text-sm font-medium">Edit all icons</p>
                    <p className="text-xs text-muted">
                      {editIcons
                        ? "Active — × badge on icons to delete categories"
                        : "Enable to delete or manage income categories"}
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={editIcons}
                  onChange={(e) => setEditIcons(e.target.checked)}
                />
              </div>
            </div>

            {anyEditActive && (
              <p className="text-xs mt-1 mb-1" style={{ color: "#f97316" }}>
                <Pencil size={10} style={{ display: "inline", marginRight: 4 }} />
                Edit mode is on — turn off when done to prevent accidental deletions.
              </p>
            )}

            <hr className="my-3" style={{ borderColor: "var(--border-color)" }} />

            {/* Notifications */}
            <p className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Notifications</p>
            <div
              className="rounded-xl p-3 mb-1"
              style={{ background: "var(--surface-2)", border: "1px solid var(--border-color)" }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {notifEnabled && !notifDenied
                    ? <Bell size={16} style={{ color: "#10b981" }} />
                    : <BellOff size={16} className="text-muted" />}
                  <div>
                    <p className="text-sm font-medium">Deadline reminders</p>
                    <p className="text-xs text-muted">
                      {notifUnsupported ? "Not supported on this device" :
                       notifDenied      ? "Blocked — enable in browser settings" :
                       notifEnabled     ? "Alerts at 7, 3, 1 day and day-of" :
                                          "Off — tap to enable"}
                    </p>
                  </div>
                </div>
                {!notifUnsupported && !notifDenied && (
                  <input
                    type="checkbox"
                    checked={notifEnabled}
                    onChange={(e) => toggleNotifications(e.target.checked)}
                  />
                )}
              </div>
              {notifEnabled && !notifDenied && !notifUnsupported && (
                <div className="mt-3 pt-3" style={{ borderTop: "1px solid var(--border-color)" }}>
                  <p className="text-xs text-muted font-semibold mb-1.5">When you receive alerts:</p>
                  <div className="flex flex-col gap-1">
                    {[
                      { icon: "🔔", text: "7 days before deadline" },
                      { icon: "📅", text: "3 days before deadline" },
                      { icon: "⚠️", text: "1 day before deadline" },
                      { icon: "🚨", text: "On the day of the deadline" },
                    ].map((r) => (
                      <div key={r.text} className="flex items-center gap-2 text-xs text-muted">
                        <span>{r.icon}</span><span>{r.text}</span>
                      </div>
                    ))}
                  </div>
                  <p className="text-xs text-muted mt-2 opacity-70">
                    Only sent for targets currently in Progress status.
                  </p>
                </div>
              )}
            </div>

            <hr className="my-3" style={{ borderColor: "var(--border-color)" }} />

            {/* Export */}
            <p className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Export</p>
            <button
              onClick={downloadExport}
              disabled={exporting}
              className="w-full flex items-center justify-center gap-2 rounded-xl py-3 px-4 text-sm font-semibold transition-all"
              style={{
                background: exporting ? "var(--surface-2)" : "rgba(16,185,129,.12)",
                border: "1px solid rgba(16,185,129,.3)",
                color: exporting ? "var(--muted)" : "#10b981",
                cursor: exporting ? "not-allowed" : "pointer",
              }}
            >
              {exporting
                ? <><Loader2 size={16} className="animate-spin" /> Preparing ZIP…</>
                : <><FileArchive size={16} /> Download Project ZIP</>}
            </button>
            <p className="text-xs text-muted mt-1.5">
              Downloads all current source files — ready to deploy on Vercel or Netlify.
            </p>

            <hr className="my-3" style={{ borderColor: "var(--border-color)" }} />

            {/* Deployment status */}
            <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Deployment Status</p>
            <div className="divide-y" style={{ borderColor: "var(--border-color)" }}>
              {deployStatuses.map((s) => <StatusRow key={s.name} {...s} />)}
            </div>

            <hr className="my-3" style={{ borderColor: "var(--border-color)" }} />
            <p className="text-xs text-muted">
              2030 — realtime PWA. Data is shared globally via Firebase Firestore.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

declare global {
  interface BeforeInstallPromptEvent extends Event {
    prompt(): Promise<void>;
    userChoice: Promise<{ outcome: string }>;
  }
}

export default function App() {
  return (
    <StoreProvider>
      <EditModeProvider>
        <AppInner />
      </EditModeProvider>
    </StoreProvider>
  );
}
