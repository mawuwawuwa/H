import React, { useState, useEffect, useRef } from "react";
import { X, LayoutDashboard, TrendingUp, BarChart3, Target, Bot } from "lucide-react";
import { useStore, fmtMoney } from "../../store";
import { getTargetInfo, getStatus, STATUS_META, getPctColor, getPctLabel } from "../../lib/targetUtils";
import { AiAssistant } from "./AiAssistant";

type AnaPage = "summary" | "income" | "expenses" | "goals" | "ai" | null;

function SummaryPage() {
  const { state } = useStore();
  const totIncome = state.incomeEntries.reduce((a, b) => a + Number(b.amount || 0), 0);
  const expIn = state.expenseEntries.filter((e) => e.type === "IN").reduce((a, b) => a + Number(b.amount || 0), 0);
  const expOut = state.expenseEntries.filter((e) => e.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
  const expWasted = state.expenseEntries.filter((e) => e.type === "WASTED").reduce((a, b) => a + Number(b.amount || 0), 0);
  const totSavings = state.savings.reduce((a, b) => a + Number(b.amount || 0), 0);
  const totAssets = [...(state.assets.current || []), ...(state.assets.fixed || [])].reduce((a, b) => a + Number(b.value || 0), 0);

  const tiles = [
    { label: "Total Income", value: fmtMoney(totIncome), accent: "#10b981", bg: "rgba(16,185,129,.12)" },
    { label: "Expenses IN", value: fmtMoney(expIn), accent: "#22c55e", bg: "rgba(34,197,94,.1)" },
    { label: "Expenses OUT", value: fmtMoney(expOut), accent: "#3b82f6", bg: "rgba(59,130,246,.1)" },
    { label: "Wasted", value: fmtMoney(expWasted), accent: "#ef4444", bg: "rgba(239,68,68,.1)" },
    { label: "Savings", value: fmtMoney(totSavings), accent: "#10b981", bg: "" },
    { label: "Assets", value: fmtMoney(totAssets), accent: "#a855f7", bg: "" },
  ];

  return (
    <div className="summary-grid">
      {tiles.map((t) => (
        <div key={t.label} className="summary-tile" style={t.bg ? { background: t.bg, border: "none" } : {}}>
          <p className="text-xs text-muted mb-1">{t.label}</p>
          <h3 className="font-bold text-base" style={{ color: t.accent }}>{t.value}</h3>
        </div>
      ))}
    </div>
  );
}

function IncomeChartPage() {
  const { state } = useStore();

  const totals: Record<string, number> = {};
  state.incomeEntries.forEach((e) => { totals[e.catId] = (totals[e.catId] || 0) + Number(e.amount || 0); });

  const ranked = [...state.incomeCategories]
    .map((c) => ({ ...c, total: totals[c.id] || 0 }))
    .sort((a, b) => b.total - a.total);

  const topTotal = ranked[0]?.total || 1;

  return (
    <div className="flex flex-col gap-2">
      <p className="text-xs font-bold text-muted uppercase tracking-wider mb-1">Income Leaderboard</p>
      {ranked.every((c) => c.total === 0) && (
        <p className="text-xs text-muted py-6 text-center">No income data yet.</p>
      )}
      {ranked.map((c, i) => (
        <div key={c.id} className="rounded-xl px-4 py-3" style={{ background: "var(--surface)", border: "1px solid var(--border-color)" }}>
          <div className="flex items-center gap-3 mb-2">
            <span className="text-xs text-muted w-4 text-right font-semibold">{i + 1}</span>
            <span className="flex-1 text-sm font-semibold">{c.name}</span>
            <span className="text-sm font-extrabold" style={{ color: c.total > 0 ? "#10b981" : "var(--muted)" }}>
              {fmtMoney(c.total)}
            </span>
          </div>
          <div className="h-1.5 rounded-full overflow-hidden ml-7" style={{ background: "var(--surface-2)" }}>
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${(c.total / topTotal) * 100}%`, background: c.total > 0 ? "#10b981" : "transparent" }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}

function ExpensesChartPage() {
  const { state } = useStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const yr = new Date().getFullYear();

  const totIncome = state.incomeEntries.reduce((a, b) => a + Number(b.amount || 0), 0);
  const expOut = state.expenseEntries.filter((e) => e.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
  const expWasted = state.expenseEntries.filter((e) => e.type === "WASTED").reduce((a, b) => a + Number(b.amount || 0), 0);
  const totalExpenses = expOut + expWasted;
  const diff = totIncome - totalExpenses;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const dat = { IN: Array(12).fill(0) as number[], OUT: Array(12).fill(0) as number[], WASTED: Array(12).fill(0) as number[] };
    state.expenseEntries.forEach((e) => {
      const d = new Date(e.date);
      if (d.getFullYear() !== yr) return;
      dat[e.type][d.getMonth()] += Number(e.amount || 0);
    });
    drawBarChart(canvas, months, [
      { label: "IN", data: dat.IN, color: "#22c55e" },
      { label: "OUT", data: dat.OUT, color: "#3b82f6" },
      { label: "WASTED", data: dat.WASTED, color: "#ef4444" },
    ]);
  }, [state, yr]);

  return (
    <div className="flex flex-col gap-5">
      <canvas ref={canvasRef} style={{ maxHeight: 240 }} />
      <div
        className="rounded-xl p-4"
        style={{
          background: diff >= 0 ? "rgba(16,185,129,.1)" : "rgba(239,68,68,.1)",
          border: `1px solid ${diff >= 0 ? "rgba(16,185,129,.25)" : "rgba(239,68,68,.25)"}`,
        }}
      >
        <p className="text-xs text-muted mb-1 font-semibold uppercase tracking-wide">Income vs Expenses</p>
        <div className="flex justify-between text-sm">
          <span className="text-muted">Income</span>
          <span className="font-bold" style={{ color: "#10b981" }}>{fmtMoney(totIncome)}</span>
        </div>
        <div className="flex justify-between text-sm mt-1">
          <span className="text-muted">OUT + Wasted</span>
          <span className="font-bold" style={{ color: "#ef4444" }}>{fmtMoney(totalExpenses)}</span>
        </div>
        <div className="border-t border-border mt-2 pt-2 flex justify-between">
          <span className="text-sm font-bold">{diff >= 0 ? "Surplus" : "Deficit"}</span>
          <span
            className="font-extrabold text-base"
            style={{ color: diff >= 0 ? "#10b981" : "#ef4444" }}
          >
            {diff >= 0 ? "+" : ""}{fmtMoney(Math.abs(diff))}
          </span>
        </div>
      </div>
    </div>
  );
}

function CircleProgress({ pct }: { pct: number }) {
  const size = 180;
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const offset = circ * (1 - Math.min(pct, 100) / 100);
  const color = getPctColor(pct);
  const label = getPctLabel(pct);

  return (
    <div
      className="flex flex-col items-center gap-3 rounded-2xl py-7"
      style={{ background: "var(--surface)", border: "1px solid var(--border-color)" }}
    >
      <p className="text-xs font-bold text-muted uppercase tracking-wider">Overall Target Progress</p>
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} style={{ transform: "rotate(-90deg)" }}>
          <circle
            cx={size / 2} cy={size / 2} r={r}
            fill="none" stroke="var(--surface-2)" strokeWidth={stroke}
          />
          <circle
            cx={size / 2} cy={size / 2} r={r}
            fill="none" stroke={color} strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ transition: "stroke-dashoffset 0.7s ease, stroke 0.4s ease" }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
          <span className="font-extrabold" style={{ fontSize: 34, lineHeight: 1, color }}>
            {pct.toFixed(0)}%
          </span>
          <span className="font-bold uppercase tracking-widest" style={{ fontSize: 12, color, opacity: 0.85 }}>
            {label}
          </span>
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted px-4">
        {[
          { range: "0–29%", lbl: "v.bad",    col: "#ef4444" },
          { range: "30–49%", lbl: "bad",      col: "#f97316" },
          { range: "50–69%", lbl: "good",     col: "#3b82f6" },
          { range: "70–89%", lbl: "perfect",  col: "#22c55e" },
          { range: "90–100%", lbl: "excellent", col: "#10b981" },
        ].map((s) => (
          <span key={s.lbl}>
            {s.range} <span className="font-semibold" style={{ color: s.col }}>{s.lbl}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function GoalsAnalysisPage() {
  const { state } = useStore();

  if (state.targets.length === 0) {
    return <p className="text-sm text-muted text-center py-8">No targets set yet.</p>;
  }

  const totalTargetAmount = state.targets.reduce((a, t) => a + Number(t.targetAmount || 0), 0);
  const totalSaved = state.targets.reduce((a, t) => a + Number(t.savedAmount || 0), 0);
  const totalRemaining = Math.max(0, totalTargetAmount - totalSaved);
  const overallPct = totalTargetAmount > 0 ? Math.min(100, (totalSaved / totalTargetAmount) * 100) : 0;

  const grouped = { done: 0, failure: 0, progress: 0, pending: 0 };
  state.targets.forEach((t) => { grouped[getStatus(t)]++; });
  const doneCount = grouped.done;
  const total = state.targets.length;

  return (
    <div className="flex flex-col gap-5">
      <div className="summary-grid">
        <div className="summary-tile">
          <p className="text-xs text-muted mb-1">Total Target</p>
          <h3 className="font-bold text-sm" style={{ color: "#10b981" }}>{fmtMoney(totalTargetAmount)}</h3>
        </div>
        <div className="summary-tile">
          <p className="text-xs text-muted mb-1">Remaining</p>
          <h3 className="font-bold text-sm" style={{ color: "#f97316" }}>{fmtMoney(totalRemaining)}</h3>
        </div>
        <div className="summary-tile col-span-2" style={{ gridColumn: "1/-1" }}>
          <p className="text-xs text-muted mb-1">Completion ratio</p>
          <h3 className="font-extrabold text-xl" style={{ color: "#10b981" }}>
            {doneCount}/{total}
            <span className="text-sm text-muted font-normal ml-2">targets done</span>
          </h3>
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-3">By Status</p>
        <div className="flex flex-col gap-2">
          {(["done", "progress", "pending", "failure"] as const).map((st) => {
            const count = grouped[st];
            const barPct = total > 0 ? (count / total) * 100 : 0;
            const sm = STATUS_META[st];
            return (
              <div key={st} className="flex items-center gap-3">
                <span className="text-xs font-semibold w-14 capitalize" style={{ color: sm.text }}>{sm.label}</span>
                <div className="flex-1 h-5 rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
                  <div
                    className="h-full rounded-full flex items-center pl-2 transition-all"
                    style={{ width: `${Math.max(barPct, count > 0 ? 4 : 0)}%`, background: sm.text }}
                  />
                </div>
                <span className="text-xs font-bold w-5 text-right" style={{ color: sm.text }}>{count}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div>
        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-3">Target Breakdown</p>
        <div className="flex flex-col gap-3">
          {state.targets.map((t) => {
            const info = getTargetInfo(t);
            const sm = STATUS_META[info.status];
            return (
              <div key={t.id} className="rounded-xl p-3" style={{ background: "var(--surface)", border: "1px solid var(--border-color)" }}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-semibold truncate flex-1">{t.title}</span>
                  <span className="text-xs ml-2 px-2 py-0.5 rounded-full font-semibold flex-shrink-0"
                    style={{ background: sm.bg, color: sm.text }}
                  >{sm.label}</span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 h-3 rounded-full overflow-hidden" style={{ background: "var(--surface-2)" }}>
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${info.pct}%`, background: info.barColor }}
                    />
                  </div>
                  <span className="text-xs font-bold w-16 text-right" style={{ color: info.color }}>
                    {info.pct.toFixed(0)}% {info.label}
                  </span>
                </div>
                <div className="text-xs text-muted mt-1">{fmtMoney(t.savedAmount || 0)} / {fmtMoney(t.targetAmount)}</div>
              </div>
            );
          })}
        </div>
      </div>

      <CircleProgress pct={overallPct} />
    </div>
  );
}

function drawBarChart(
  canvas: HTMLCanvasElement,
  labels: string[],
  datasets: { label: string; data: number[]; color: string }[]
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = canvas.offsetWidth * dpr;
  canvas.height = canvas.offsetHeight * dpr;
  ctx.scale(dpr, dpr);

  const w = canvas.offsetWidth, h = canvas.offsetHeight;
  const padding = { top: 20, right: 10, bottom: 40, left: 50 };
  const chartW = w - padding.left - padding.right;
  const chartH = h - padding.top - padding.bottom;
  ctx.clearRect(0, 0, w, h);

  const maxVal = Math.max(...datasets.flatMap((d) => d.data), 1);
  const numBars = labels.length;
  const groupW = chartW / numBars;
  const barW = (groupW * 0.7) / datasets.length;

  ctx.fillStyle = "#94a3b8";
  ctx.font = "10px Inter, sans-serif";
  ctx.textAlign = "right";
  for (let i = 0; i <= 4; i++) {
    const y = padding.top + chartH - (i / 4) * chartH;
    ctx.fillText(((maxVal * i) / 4 / 1000).toFixed(0) + "k", padding.left - 4, y + 3);
    ctx.strokeStyle = "#e5e7eb40";
    ctx.beginPath();
    ctx.moveTo(padding.left, y);
    ctx.lineTo(padding.left + chartW, y);
    ctx.stroke();
  }

  datasets.forEach((ds, di) => {
    ds.data.forEach((val, i) => {
      const barH = (val / maxVal) * chartH;
      const x = padding.left + i * groupW + di * barW + groupW * 0.15;
      const y = padding.top + chartH - barH;
      ctx.fillStyle = ds.color;
      const r = 3;
      ctx.beginPath();
      ctx.moveTo(x + r, y); ctx.lineTo(x + barW - r, y);
      ctx.quadraticCurveTo(x + barW, y, x + barW, y + r);
      ctx.lineTo(x + barW, y + barH); ctx.lineTo(x, y + barH);
      ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
      ctx.fill();
    });
  });

  ctx.textAlign = "center";
  ctx.fillStyle = "#94a3b8";
  labels.forEach((l, i) => {
    ctx.fillText(l, padding.left + i * groupW + groupW / 2, h - 10);
  });

  if (datasets.length > 1) {
    let lx = padding.left;
    datasets.forEach((ds) => {
      ctx.fillStyle = ds.color;
      ctx.fillRect(lx, 6, 12, 6);
      ctx.fillStyle = "#94a3b8";
      ctx.textAlign = "left";
      ctx.fillText(ds.label, lx + 15, 13);
      lx += 60;
    });
  }
}

export function AnalysisTab() {
  const [page, setPage] = useState<AnaPage>(null);

  const cards = [
    { key: "summary" as const, icon: <LayoutDashboard size={28} />, label: "Summary", desc: "All totals" },
    { key: "income" as const, icon: <TrendingUp size={28} />, label: "Income", desc: "Leaderboard" },
    { key: "expenses" as const, icon: <BarChart3 size={28} />, label: "Expenses", desc: "12 months + diff" },
    { key: "goals" as const, icon: <Target size={28} />, label: "Goals", desc: "Status breakdown" },
  ];

  const pageTitles: Record<string, string> = {
    summary: "Summary",
    income: "Income Analysis",
    expenses: "Expenses Analysis",
    goals: "Goals Analysis",
    ai: "AI Assistant",
  };

  if (page) {
    return (
      <div className="tab-pane-inner">
        <div className="detail-header">
          <button className="icon-btn" onClick={() => setPage(null)}><X size={20} /></button>
          <h2 className="flex-1 font-bold text-lg">{pageTitles[page]}</h2>
        </div>
        <div className="mt-2">
          {page === "summary" && <SummaryPage />}
          {page === "income" && <IncomeChartPage />}
          {page === "expenses" && <ExpensesChartPage />}
          {page === "goals" && <GoalsAnalysisPage />}
          {page === "ai" && <AiAssistant />}
        </div>
      </div>
    );
  }

  return (
    <div className="tab-pane-inner flex flex-col gap-4">
      <div className="stack-hub">
        {cards.map((c) => (
          <button key={c.key} className="stack-card" onClick={() => setPage(c.key)}>
            <div className="stack-icon">{c.icon}</div>
            <h3 className="font-bold">{c.label}</h3>
            <p className="text-xs text-muted">{c.desc}</p>
          </button>
        ))}
      </div>

      <button
        className="flex items-center gap-3 w-full rounded-2xl p-4 text-left transition-all"
        style={{
          background: "linear-gradient(135deg,rgba(16,185,129,.12),rgba(59,130,246,.1))",
          border: "1px solid rgba(16,185,129,.25)",
        }}
        onClick={() => setPage("ai")}
      >
        <div
          className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
          style={{ background: "linear-gradient(135deg,#10b981,#3b82f6)" }}
        >
          <Bot size={22} color="white" />
        </div>
        <div>
          <p className="font-bold text-sm">AI Financial Assistant</p>
          <p className="text-xs text-muted">Analyse data, get insights, ask questions</p>
        </div>
      </button>
    </div>
  );
}
