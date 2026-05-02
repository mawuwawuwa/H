import React, { useState } from "react";
import { ArrowLeft, Plus, ArrowDownCircle, ArrowUpCircle, Trash2 } from "lucide-react";
import { useStore, uid, fmtMoney } from "../../store";
import { Modal } from "../shared/Modal";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type ExpType = "IN" | "OUT" | "WASTED";

function monthlyTotals(entries: { date: string; type: string; amount: number }[], year: number) {
  const out = Array.from({ length: 12 }, () => ({ IN: 0, OUT: 0, WASTED: 0 }));
  entries.forEach((e) => {
    const d = new Date(e.date);
    if (d.getFullYear() !== year) return;
    const t = out[d.getMonth()] as Record<string, number>;
    t[e.type] = (t[e.type] || 0) + Number(e.amount || 0);
  });
  return out;
}

export function ExpensesTab() {
  const { state, update } = useStore();
  const now = new Date();
  const [view, setView] = useState<"grid" | "detail">("grid");
  const [activeMonth, setActiveMonth] = useState(now.getMonth());
  const [activeYear] = useState(now.getFullYear());
  const [activeType, setActiveType] = useState<ExpType>("IN");
  const [showModal, setShowModal] = useState(false);

  const totals = monthlyTotals(state.expenseEntries, activeYear);

  const openMonth = (i: number) => {
    setActiveMonth(i);
    setView("detail");
  };

  const monthEntries = state.expenseEntries.filter((e) => {
    const d = new Date(e.date);
    return d.getMonth() === activeMonth && d.getFullYear() === activeYear;
  });

  const monthTotals = { IN: 0, OUT: 0, WASTED: 0 };
  monthEntries.forEach((e) => {
    monthTotals[e.type] = (monthTotals[e.type] || 0) + Number(e.amount || 0);
  });

  const filtered = monthEntries
    .filter((e) => e.type === activeType)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const deleteEntry = (id: string) => {
    update((s) => { s.expenseEntries = s.expenseEntries.filter((x) => x.id !== id); });
  };

  if (view === "detail") {
    return (
      <div className="tab-pane-inner relative">
        <div className="detail-header">
          <button className="icon-btn" onClick={() => setView("grid")}>
            <ArrowLeft size={20} />
          </button>
          <h2 className="flex-1 font-bold text-lg">{MONTHS[activeMonth]} {activeYear}</h2>
        </div>

        <div className="expenses-summary">
          <div className="summary-card text-emerald-600 dark:text-emerald-400">
            <p className="text-xs text-muted">IN</p>
            <h3 className="font-bold">{fmtMoney(monthTotals.IN)}</h3>
          </div>
          <div className="summary-card text-blue-500">
            <p className="text-xs text-muted">OUT</p>
            <h3 className="font-bold">{fmtMoney(monthTotals.OUT)}</h3>
          </div>
          <div className="summary-card text-red-500">
            <p className="text-xs text-muted">WASTED</p>
            <h3 className="font-bold">{fmtMoney(monthTotals.WASTED)}</h3>
          </div>
          <div className="summary-card col-span-3">
            <p className="text-xs text-muted">BALANCE</p>
            <h2 className="font-extrabold text-xl">{fmtMoney(monthTotals.IN - monthTotals.OUT - monthTotals.WASTED)}</h2>
          </div>
        </div>

        <div className="segmented-control">
          {(["IN", "OUT", "WASTED"] as ExpType[]).map((t) => (
            <button
              key={t}
              className={`seg-btn ${activeType === t ? "active" : ""}`}
              onClick={() => setActiveType(t)}
            >
              {t}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          {filtered.length === 0 && (
            <p className="text-center text-muted py-8 text-sm">No {activeType} entries yet.</p>
          )}
          {filtered.map((e) => (
            <div key={e.id} className="list-item">
              <div className="li-icon">
                {e.type === "IN" ? <ArrowDownCircle size={18} className="text-emerald-500" /> :
                 e.type === "OUT" ? <ArrowUpCircle size={18} className="text-blue-500" /> :
                 <Trash2 size={18} className="text-red-500" />}
              </div>
              <div className="li-main">
                <div className="li-title">{e.note || e.type}</div>
                <div className="li-sub">{new Date(e.date).toLocaleDateString()}</div>
              </div>
              <div className="li-amount">{fmtMoney(e.amount)}</div>
              <button className="icon-btn text-red-500" onClick={() => deleteEntry(e.id)}>
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        <button className="fab" onClick={() => setShowModal(true)}>
          <Plus size={24} />
        </button>

        {showModal && (
          <Modal
            open
            title={`Add ${activeType} entry`}
            fields={[
              { key: "amount", label: "Amount (FRW)", type: "number" },
              { key: "note", label: "Note", placeholder: "Optional" },
            ]}
            onSubmit={(data) => {
              const amt = Number(data.amount);
              if (!amt || amt <= 0) return false;
              const date = (now.getMonth() === activeMonth && now.getFullYear() === activeYear)
                ? now.toISOString()
                : new Date(activeYear, activeMonth, 1, 12).toISOString();
              update((s) => {
                s.expenseEntries.push({ id: uid(), type: activeType, amount: amt, note: data.note || "", date });
              });
            }}
            onClose={() => setShowModal(false)}
          />
        )}
      </div>
    );
  }

  return (
    <div className="tab-pane-inner">
      <div className="months-grid">
        {MONTHS.map((m, i) => {
          const t = totals[i];
          const balance = t.IN - (t.OUT + t.WASTED);
          const isCurrent = i === now.getMonth() && activeYear === now.getFullYear();
          return (
            <button
              key={m}
              className={`month-card ${isCurrent ? "current" : ""}`}
              onClick={() => openMonth(i)}
            >
              <h4 className="font-bold">{m}</h4>
              <small className="text-xs opacity-70">{activeYear}</small>
              <div className="text-xs mt-1">{fmtMoney(balance)}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
