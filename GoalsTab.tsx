import React, { useState } from "react";
import { X, Plus, Trash2, Target, Landmark, PiggyBank } from "lucide-react";
import { useStore, uid, fmtMoney } from "../../store";
import { Modal } from "../shared/Modal";
import { getTargetInfo, STATUS_META, getPctColor, getPctLabel } from "../../lib/targetUtils";

function CircleProgress({ pct }: { pct: number }) {
  const size = 160;
  const stroke = 12;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(pct, 100) / 100);
  const color = getPctColor(pct);
  const label = getPctLabel(pct);

  return (
    <div
      className="flex flex-col items-center gap-3 rounded-2xl py-6"
      style={{ background: "var(--surface)", border: "1px solid var(--border-color)" }}
    >
      <p className="text-xs font-bold text-muted uppercase tracking-wider">Overall Progress</p>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          {/* Track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="var(--surface-2)"
            strokeWidth={stroke}
          />
          {/* Fill */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.6s ease, stroke 0.4s ease" }}
          />
        </svg>
        {/* Center label */}
        <div
          className="absolute inset-0 flex flex-col items-center justify-center"
          style={{ gap: 2 }}
        >
          <span
            className="font-extrabold"
            style={{ fontSize: 28, lineHeight: 1, color }}
          >
            {pct.toFixed(0)}%
          </span>
          <span
            className="font-bold uppercase tracking-widest"
            style={{ fontSize: 11, color, opacity: 0.85 }}
          >
            {label}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-4 text-xs text-muted">
        <span>0% <span style={{ color: "#ef4444" }}>v.bad</span></span>
        <span>30% <span style={{ color: "#f97316" }}>bad</span></span>
        <span>50% <span style={{ color: "#3b82f6" }}>good</span></span>
        <span>70% <span style={{ color: "#22c55e" }}>perfect</span></span>
        <span>90% <span style={{ color: "#10b981" }}>excellent</span></span>
      </div>
    </div>
  );
}

type Stack = "targets" | "assets" | "savings" | null;
type AssetTab = "current" | "fixed";
type SavingTab = "emergency" | "normal";

export function GoalsTab() {
  const { state, update } = useStore();
  const [activeStack, setActiveStack] = useState<Stack>(null);
  const [assetTab, setAssetTab] = useState<AssetTab>("current");
  const [savingTab, setSavingTab] = useState<SavingTab>("emergency");
  const [modal, setModal] = useState<string | null>(null);
  const [addSavedModal, setAddSavedModal] = useState<string | null>(null);

  if (activeStack === "targets") {
    const totalTarget = state.targets.reduce((a, t) => a + Number(t.targetAmount || 0), 0);
    const totalSaved  = state.targets.reduce((a, t) => a + Number(t.savedAmount  || 0), 0);
    const overallPct  = totalTarget > 0 ? Math.min(100, (totalSaved / totalTarget) * 100) : 0;

    return (
      <div className="tab-pane-inner relative">
        <div className="detail-header">
          <button className="icon-btn" onClick={() => setActiveStack(null)}><X size={20} /></button>
          <h2 className="flex-1 font-bold text-lg">Targets</h2>
        </div>
        <div className="flex flex-col gap-3">
          {state.targets.length === 0 && (
            <p className="text-center text-muted py-8 text-sm">No targets yet. Tap + to add one.</p>
          )}
          {state.targets.map((t) => {
            const info = getTargetInfo(t);
            const sm = STATUS_META[info.status];
            return (
              <div key={t.id} className="goal-card">
                <div className="flex justify-between items-start gap-2">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold truncate">{t.title}</h4>
                    <div className="text-xs text-muted mt-0.5">
                      {fmtMoney(t.savedAmount || 0)} / {fmtMoney(t.targetAmount)}
                    </div>
                  </div>
                  <span
                    className="gc-status flex-shrink-0"
                    style={{ background: sm.bg, color: sm.text }}
                  >
                    {sm.label}
                  </span>
                </div>

                <div className="gc-bar mt-2">
                  <span style={{ width: `${info.pct}%`, background: info.barColor }} />
                </div>

                <div className="flex items-center justify-between mt-2">
                  <span
                    className="text-xs font-bold"
                    style={{ color: info.color }}
                  >
                    {info.pct.toFixed(0)}% — {info.label}
                  </span>
                  <span className="text-xs text-muted">
                    {fmtMoney(info.remaining)} left
                  </span>
                </div>

                <div className="flex items-center justify-between mt-2 text-xs text-muted">
                  <div className="flex flex-col gap-0.5">
                    {t.startDate && (
                      <span>Start: {new Date(t.startDate).toLocaleDateString()}</span>
                    )}
                    <span>End: {new Date(t.deadline).toLocaleDateString()}</span>
                  </div>
                  <div className="flex gap-1">
                    <button
                      className="icon-btn"
                      title="Add progress"
                      onClick={() => setAddSavedModal(t.id)}
                    >
                      <Plus size={16} />
                    </button>
                    <button
                      className="icon-btn text-red-500"
                      onClick={() => update((s) => { s.targets = s.targets.filter((x) => x.id !== t.id); })}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {state.targets.length > 0 && (
          <div className="mt-4 mb-24">
            <CircleProgress pct={overallPct} />
          </div>
        )}

        <button className="fab" onClick={() => setModal("target")}><Plus size={24} /></button>

        {modal === "target" && (
          <Modal
            open
            title="New target"
            fields={[
              { key: "title", label: "Title", placeholder: "e.g. Buy laptop" },
              { key: "targetAmount", label: "Target amount (FRW)", type: "number" },
              { key: "startDate", label: "Start date", type: "date" },
              { key: "deadline", label: "Deadline (end date)", type: "date" },
            ]}
            onSubmit={(data) => {
              if (!data.title || !data.targetAmount || !data.deadline) return false;
              update((s) => {
                s.targets.push({
                  id: uid(),
                  title: data.title,
                  targetAmount: Number(data.targetAmount),
                  savedAmount: 0,
                  startDate: data.startDate ? new Date(data.startDate).toISOString() : undefined,
                  deadline: new Date(data.deadline).toISOString(),
                });
              });
            }}
            onClose={() => setModal(null)}
          />
        )}

        {addSavedModal && (
          <Modal
            open
            title="Add progress"
            fields={[{ key: "amount", label: "Amount saved (FRW)", type: "number" }]}
            onSubmit={(data) => {
              const a = Number(data.amount);
              if (!a) return false;
              update((s) => {
                const t = s.targets.find((x) => x.id === addSavedModal);
                if (t) t.savedAmount = Number(t.savedAmount || 0) + a;
              });
            }}
            onClose={() => setAddSavedModal(null)}
          />
        )}
      </div>
    );
  }

  if (activeStack === "assets") {
    const items = state.assets[assetTab] || [];
    const total = items.reduce((a, b) => a + Number(b.value || 0), 0);
    return (
      <div className="tab-pane-inner relative">
        <div className="detail-header">
          <button className="icon-btn" onClick={() => setActiveStack(null)}><X size={20} /></button>
          <h2 className="flex-1 font-bold text-lg">Assets</h2>
        </div>
        <div className="segmented-control">
          {(["current", "fixed"] as AssetTab[]).map((t) => (
            <button
              key={t}
              className={`seg-btn ${assetTab === t ? "active" : ""}`}
              onClick={() => setAssetTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div className="summary-card col-span-2 mb-3">
          <p className="text-xs text-muted">TOTAL {assetTab.toUpperCase()} ASSETS</p>
          <h2 className="font-extrabold text-xl">{fmtMoney(total)}</h2>
        </div>
        <div className="flex flex-col gap-2">
          {items.length === 0 && <p className="text-center text-muted py-6 text-sm">No assets yet.</p>}
          {items.map((a) => (
            <div key={a.id} className="list-item">
              <div className="li-icon"><Landmark size={18} className="text-primary" /></div>
              <div className="li-main"><div className="li-title">{a.name}</div></div>
              <div className="li-amount">{fmtMoney(a.value)}</div>
              <button
                className="icon-btn text-red-500"
                onClick={() => update((s) => { s.assets[assetTab] = s.assets[assetTab].filter((x) => x.id !== a.id); })}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <button className="fab" onClick={() => setModal("asset")}><Plus size={24} /></button>
        {modal === "asset" && (
          <Modal
            open
            title={`New ${assetTab} asset`}
            fields={[
              { key: "name", label: "Name" },
              { key: "value", label: "Value (FRW)", type: "number" },
            ]}
            onSubmit={(data) => {
              if (!data.name || !data.value) return false;
              update((s) => {
                if (!s.assets[assetTab]) s.assets[assetTab] = [];
                s.assets[assetTab].push({ id: uid(), name: data.name, value: Number(data.value) });
              });
            }}
            onClose={() => setModal(null)}
          />
        )}
      </div>
    );
  }

  if (activeStack === "savings") {
    const items = state.savings
      .filter((x) => x.type === savingTab)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    const total = items.reduce((a, b) => a + Number(b.amount || 0), 0);
    return (
      <div className="tab-pane-inner relative">
        <div className="detail-header">
          <button className="icon-btn" onClick={() => setActiveStack(null)}><X size={20} /></button>
          <h2 className="flex-1 font-bold text-lg">Savings</h2>
        </div>
        <div className="segmented-control">
          {(["emergency", "normal"] as SavingTab[]).map((t) => (
            <button
              key={t}
              className={`seg-btn ${savingTab === t ? "active" : ""}`}
              onClick={() => setSavingTab(t)}
            >
              {t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
        <div className="summary-card col-span-2 mb-3">
          <p className="text-xs text-muted">TOTAL {savingTab.toUpperCase()} SAVINGS</p>
          <h2 className="font-extrabold text-xl">{fmtMoney(total)}</h2>
        </div>
        <div className="flex flex-col gap-2">
          {items.length === 0 && <p className="text-center text-muted py-6 text-sm">No savings yet.</p>}
          {items.map((sv) => (
            <div key={sv.id} className="list-item">
              <div className="li-icon"><PiggyBank size={18} className="text-primary" /></div>
              <div className="li-main">
                <div className="li-title">{sv.note || savingTab}</div>
                <div className="li-sub">{new Date(sv.date).toLocaleDateString()}</div>
              </div>
              <div className="li-amount">{fmtMoney(sv.amount)}</div>
              <button
                className="icon-btn text-red-500"
                onClick={() => update((s) => { s.savings = s.savings.filter((x) => x.id !== sv.id); })}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>
        <button className="fab" onClick={() => setModal("saving")}><Plus size={24} /></button>
        {modal === "saving" && (
          <Modal
            open
            title={`New ${savingTab} saving`}
            fields={[
              { key: "amount", label: "Amount (FRW)", type: "number" },
              { key: "note", label: "Note", placeholder: "Optional" },
            ]}
            onSubmit={(data) => {
              const a = Number(data.amount);
              if (!a) return false;
              update((s) => {
                s.savings.push({
                  id: uid(), type: savingTab, amount: a,
                  note: data.note || "", date: new Date().toISOString(),
                });
              });
            }}
            onClose={() => setModal(null)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="tab-pane-inner">
      <div className="stack-hub">
        {([
          { key: "targets" as const, icon: <Target size={28} />, label: "Targets", desc: "Goals & deadlines" },
          { key: "assets" as const, icon: <Landmark size={28} />, label: "Assets", desc: "Current & fixed" },
          { key: "savings" as const, icon: <PiggyBank size={28} />, label: "Savings", desc: "Emergency & normal" },
        ]).map((item) => (
          <button key={item.key} className="stack-card" onClick={() => setActiveStack(item.key)}>
            <div className="stack-icon">{item.icon}</div>
            <h3 className="font-bold">{item.label}</h3>
            <p className="text-xs text-muted">{item.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
