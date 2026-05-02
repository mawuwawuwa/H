import React, { useState } from "react";
import { Send, ExternalLink, Sparkles, Bot, ChevronDown, ChevronUp } from "lucide-react";
import { useStore, fmtMoney } from "../../store";
import { getTargetInfo, getStatus, getPct } from "../../lib/targetUtils";
import { useNow, formatDate, daysUntil } from "../../hooks/useNow";
import type { AppState } from "../../store/types";

function buildContext(state: AppState, now: Date): string {
  const totIncome = state.incomeEntries.reduce((a, b) => a + Number(b.amount || 0), 0);
  const expIn    = state.expenseEntries.filter((e) => e.type === "IN").reduce((a, b) => a + Number(b.amount || 0), 0);
  const expOut   = state.expenseEntries.filter((e) => e.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
  const expWasted= state.expenseEntries.filter((e) => e.type === "WASTED").reduce((a, b) => a + Number(b.amount || 0), 0);
  const totSavings = state.savings.reduce((a, b) => a + Number(b.amount || 0), 0);
  const totAssets  = [...(state.assets.current || []), ...(state.assets.fixed || [])].reduce((a, b) => a + Number(b.value || 0), 0);
  const net = totIncome - expOut - expWasted;

  const catTotals: Record<string, number> = {};
  state.incomeEntries.forEach((e) => { catTotals[e.catId] = (catTotals[e.catId] || 0) + Number(e.amount || 0); });

  const incomeLines = state.incomeCategories
    .map((c) => `  - ${c.name}: ${fmtMoney(catTotals[c.id] || 0)}`)
    .join("\n");

  const targetLines = state.targets.map((t) => {
    const info = getTargetInfo(t);
    const days = daysUntil(t.deadline, now);
    const remaining = t.targetAmount - (t.savedAmount || 0);
    const dailyNeeded = days > 0 ? (remaining / days).toFixed(0) : "past deadline";
    return `  - ${t.title}: ${info.pct.toFixed(0)}% done, ${fmtMoney(t.savedAmount || 0)}/${fmtMoney(t.targetAmount)}, ${days > 0 ? days + " days left" : "deadline passed"}, needs ${fmtMoney(Number(dailyNeeded) || 0)}/day`;
  }).join("\n");

  return `=== 2030 Finance App — Snapshot (${formatDate(now)}) ===
Total Income: ${fmtMoney(totIncome)}
Expenses IN (received): ${fmtMoney(expIn)}
Expenses OUT (spent): ${fmtMoney(expOut)}
Wasted: ${fmtMoney(expWasted)}
Net (Income − OUT − Wasted): ${fmtMoney(net)} (${net >= 0 ? "SURPLUS" : "DEFICIT"})
Total Savings: ${fmtMoney(totSavings)}
Total Assets: ${fmtMoney(totAssets)}
Savings Rate: ${totIncome > 0 ? ((totSavings / totIncome) * 100).toFixed(1) + "%" : "N/A"}
Waste Rate: ${totIncome > 0 ? ((expWasted / totIncome) * 100).toFixed(1) + "%" : "N/A"}

Income by category:
${incomeLines || "  (no data)"}

Targets (${state.targets.length} total):
${targetLines || "  (none)"}`;
}

function generateInsights(state: AppState, now: Date): { text: string; type: "good" | "warn" | "info" | "bad" }[] {
  const out: { text: string; type: "good" | "warn" | "info" | "bad" }[] = [];

  const totIncome  = state.incomeEntries.reduce((a, b) => a + Number(b.amount || 0), 0);
  const expOut     = state.expenseEntries.filter((e) => e.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
  const expWasted  = state.expenseEntries.filter((e) => e.type === "WASTED").reduce((a, b) => a + Number(b.amount || 0), 0);
  const totSavings = state.savings.reduce((a, b) => a + Number(b.amount || 0), 0);
  const net = totIncome - expOut - expWasted;

  if (totIncome === 0) {
    out.push({ text: "No income recorded yet. Tap the Income tab and add your earnings to get started.", type: "info" });
    return out;
  }

  // Net balance
  if (net > 0) {
    out.push({ text: `You are ${fmtMoney(net)} above your expenses. Your finances are in a healthy positive position.`, type: "good" });
  } else if (net < 0) {
    out.push({ text: `Your expenses exceed income by ${fmtMoney(Math.abs(net))}. You are spending more than you earn — this needs urgent attention.`, type: "bad" });
  }

  // Savings rate
  if (totSavings > 0) {
    const rate = (totSavings / totIncome) * 100;
    if (rate >= 20) {
      out.push({ text: `Excellent savings rate: ${rate.toFixed(0)}% of income saved. Financial experts recommend 20% — you are right on target.`, type: "good" });
    } else if (rate >= 10) {
      out.push({ text: `Your savings rate is ${rate.toFixed(0)}%. Good start — try to push it toward 20% for stronger financial security.`, type: "info" });
    } else {
      out.push({ text: `Your savings rate is only ${rate.toFixed(0)}% of income. Try to save at least 10–20% of what you earn each month.`, type: "warn" });
    }
  } else if (net > 0) {
    out.push({ text: `You have a ${fmtMoney(net)} surplus but no savings recorded. Consider moving some of it to your savings bucket.`, type: "warn" });
  }

  // Waste analysis
  if (expWasted > 0) {
    const wasteRate = (expWasted / totIncome) * 100;
    if (wasteRate > 25) {
      out.push({ text: `High waste alert: ${wasteRate.toFixed(0)}% of your income (${fmtMoney(expWasted)}) is wasted spending. Cutting this by half would free up ${fmtMoney(expWasted * 0.5)}.`, type: "bad" });
    } else if (wasteRate > 10) {
      out.push({ text: `Wasted spending is ${wasteRate.toFixed(0)}% of income (${fmtMoney(expWasted)}). Keep an eye on this — lower is better.`, type: "warn" });
    } else {
      out.push({ text: `Your wasted spending is only ${wasteRate.toFixed(0)}% of income. Well controlled — keep it that way.`, type: "good" });
    }
  }

  // Income diversification
  const catTotals: Record<string, number> = {};
  state.incomeEntries.forEach((e) => { catTotals[e.catId] = (catTotals[e.catId] || 0) + Number(e.amount || 0); });
  const activeCategories = state.incomeCategories.filter((c) => (catTotals[c.id] || 0) > 0);
  const topCat = [...state.incomeCategories].sort((a, b) => (catTotals[b.id] || 0) - (catTotals[a.id] || 0))[0];

  if (activeCategories.length === 1) {
    out.push({ text: `All your income comes from ${topCat?.name} alone. Having only one income source is risky — consider activating more categories.`, type: "warn" });
  } else if (activeCategories.length >= 3) {
    out.push({ text: `Good income diversity: you have ${activeCategories.length} active income categories. More sources means more financial stability.`, type: "good" });
  }

  if (topCat && (catTotals[topCat.id] || 0) > 0) {
    const topPct = ((catTotals[topCat.id] || 0) / totIncome * 100);
    if (topPct > 70 && activeCategories.length > 1) {
      out.push({ text: `${topCat.name} makes up ${topPct.toFixed(0)}% of your income. Strong performer — keep it growing.`, type: "info" });
    }
  }

  // Target analysis
  state.targets.forEach((t) => {
    const st = getStatus(t);
    const pct = getPct(t);
    const days = daysUntil(t.deadline, now);
    const remaining = t.targetAmount - (t.savedAmount || 0);

    if (st === "failure") {
      out.push({ text: `Target "${t.title}" missed — deadline passed at only ${pct.toFixed(0)}% complete. Consider resetting it with a new deadline.`, type: "bad" });
    } else if (st === "done") {
      out.push({ text: `Target "${t.title}" achieved at ${pct.toFixed(0)}%! Great discipline.`, type: "good" });
    } else if (st === "progress") {
      if (days <= 7 && pct < 80) {
        out.push({ text: `Urgent: "${t.title}" is due in ${days} day${days !== 1 ? "s" : ""} but is only ${pct.toFixed(0)}% done. You need ${fmtMoney(remaining)} more.`, type: "bad" });
      } else if (days <= 30 && pct < 50) {
        const dailyNeeded = days > 0 ? remaining / days : 0;
        out.push({ text: `"${t.title}" needs attention — ${days} days left but only ${pct.toFixed(0)}% done. Save ${fmtMoney(dailyNeeded)} per day to reach the goal.`, type: "warn" });
      } else if (pct >= 70) {
        out.push({ text: `"${t.title}" is on a strong track at ${pct.toFixed(0)}% with ${days} days remaining. Keep the momentum.`, type: "good" });
      }
    }
  });

  if (out.length === 0) {
    out.push({ text: "Your finances look stable. Keep adding data regularly to get more detailed insights.", type: "info" });
  }

  return out;
}

function answerLocally(question: string, state: AppState, now: Date): string | null {
  const q = question.toLowerCase().trim();

  const totIncome  = state.incomeEntries.reduce((a, b) => a + Number(b.amount || 0), 0);
  const expOut     = state.expenseEntries.filter((e) => e.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
  const expWasted  = state.expenseEntries.filter((e) => e.type === "WASTED").reduce((a, b) => a + Number(b.amount || 0), 0);
  const totSavings = state.savings.reduce((a, b) => a + Number(b.amount || 0), 0);
  const net = totIncome - expOut - expWasted;

  const catTotals: Record<string, number> = {};
  state.incomeEntries.forEach((e) => { catTotals[e.catId] = (catTotals[e.catId] || 0) + Number(e.amount || 0); });
  const ranked = [...state.incomeCategories]
    .map((c) => ({ name: c.name, total: catTotals[c.id] || 0 }))
    .sort((a, b) => b.total - a.total);
  const nonZero = ranked.filter((c) => c.total > 0);
  const zeroCategories = ranked.filter((c) => c.total === 0);

  // Income / category questions
  if (q.includes("focus") || q.includes("best category") || q.includes("top category") || q.includes("which income") || q.includes("which category")) {
    if (totIncome === 0) return "You have not added any income yet. Go to the Income tab and tap on the categories where you earn money to record your income.";
    const top = nonZero[0];
    const topPct = ((top.total / totIncome) * 100).toFixed(0);
    let ans = `Your top earner right now is ${top.name} at ${fmtMoney(top.total)}, which is ${topPct}% of your total income.`;
    if (nonZero.length > 1) {
      ans += ` ${nonZero[1].name} is second at ${fmtMoney(nonZero[1].total)}.`;
    }
    if (zeroCategories.length > 0) {
      ans += ` You have ${zeroCategories.length} unused category${zeroCategories.length > 1 ? "ies" : "y"} (like ${zeroCategories.slice(0, 2).map((c) => c.name).join(" and ")}) — activating even one could significantly boost your total income.`;
    }
    if (Number(topPct) > 70) {
      ans += ` Your income is very concentrated in one category. Try to grow at least one or two others to reduce risk.`;
    }
    return ans;
  }

  // Savings questions
  if (q.includes("saving") || q.includes("save more") || q.includes("savings rate")) {
    if (totIncome === 0) return "You have not added any income yet. Record your income first, then we can give you savings advice.";
    const rate = totIncome > 0 ? (totSavings / totIncome * 100) : 0;
    let ans = `Your total recorded savings are ${fmtMoney(totSavings)}, which is ${rate.toFixed(0)}% of your total income.`;
    if (expWasted > 0) {
      const wasteRate = (expWasted / totIncome * 100).toFixed(0);
      ans += ` You are losing ${fmtMoney(expWasted)} (${wasteRate}% of income) to wasted spending. If you cut that in half, you could add ${fmtMoney(expWasted * 0.5)} straight to savings.`;
    }
    if (net > 0) {
      ans += ` You currently have a net surplus of ${fmtMoney(net)} that is not yet in savings — consider moving it.`;
    } else if (net < 0) {
      ans += ` Right now your expenses exceed income by ${fmtMoney(Math.abs(net))}. Focus on reducing OUT and WASTED expenses before trying to save more.`;
    }
    if (rate < 10) ans += ` A healthy savings target is 10–20% of income per period.`;
    return ans;
  }

  // Target / goals questions
  if (q.includes("target") || q.includes("goal") || q.includes("on track") || q.includes("deadline")) {
    if (state.targets.length === 0) return "You have not set any targets yet. Go to Goals → Targets and tap the + button to add a financial goal with a deadline and target amount.";
    const progress = state.targets.filter((t) => getStatus(t) === "progress");
    const done = state.targets.filter((t) => getStatus(t) === "done");
    const failed = state.targets.filter((t) => getStatus(t) === "failure");
    let ans = `You have ${state.targets.length} target${state.targets.length > 1 ? "s" : ""}: ${done.length} done, ${progress.length} in progress, ${failed.length} failed.`;
    if (progress.length > 0) {
      const urgentList = progress.map((t) => {
        const days = daysUntil(t.deadline, now);
        const pct = getPct(t);
        const rem = t.targetAmount - (t.savedAmount || 0);
        const daily = days > 0 ? rem / days : 0;
        return { t, days, pct, daily, rem };
      }).sort((a, b) => a.days - b.days);
      const u = urgentList[0];
      if (u.days <= 30) {
        ans += ` Your most urgent target is "${u.t.title}" — ${u.days} day${u.days !== 1 ? "s" : ""} left and ${u.pct.toFixed(0)}% done. You need to save ${fmtMoney(u.daily)} per day to reach it on time.`;
      } else {
        ans += ` Your nearest deadline is "${u.t.title}" in ${u.days} days at ${u.pct.toFixed(0)}% progress.`;
      }
    }
    if (failed.length > 0) {
      ans += ` ${failed.length} target${failed.length > 1 ? "s have" : " has"} failed — consider updating ${failed.length > 1 ? "their" : "its"} deadline or amount.`;
    }
    return ans;
  }

  // Expenses
  if (q.includes("expense") || q.includes("spending") || q.includes("wasted") || q.includes("reduce cost")) {
    if (expOut + expWasted === 0) return "No expenses recorded yet. Go to the Expenses tab and tap on a month to add your spending.";
    let ans = `Your total outgoing expenses are ${fmtMoney(expOut + expWasted)}: ${fmtMoney(expOut)} in regular OUT expenses and ${fmtMoney(expWasted)} in wasted spending.`;
    if (expWasted > expOut * 0.3) {
      ans += ` Wasted spending is quite high compared to necessary expenses. Identifying and reducing waste should be your first priority.`;
    }
    if (net < 0) {
      ans += ` Your income (${fmtMoney(totIncome)}) does not cover your expenses. You need to either increase income or cut ${fmtMoney(Math.abs(net))} from spending.`;
    }
    return ans;
  }

  // Net / balance / surplus
  if (q.includes("balance") || q.includes("surplus") || q.includes("deficit") || q.includes("net") || q.includes("how am i doing") || q.includes("how am I")) {
    if (totIncome === 0) return "You have not added any income data yet. Start by recording your income in the Income tab.";
    if (net > 0) {
      return `You have a surplus of ${fmtMoney(net)}. Your income (${fmtMoney(totIncome)}) is higher than your total expenses (${fmtMoney(expOut + expWasted)}). You are in a positive financial position.`;
    } else if (net < 0) {
      return `You are in a deficit of ${fmtMoney(Math.abs(net))}. Your expenses (${fmtMoney(expOut + expWasted)}) are more than your income (${fmtMoney(totIncome)}). Reducing spending is urgent.`;
    } else {
      return `Your income and expenses are exactly equal — you have zero surplus. Try to reduce some expenses to start building a cushion.`;
    }
  }

  // Date / time awareness
  if (q.includes("today") || q.includes("date") || q.includes("year") || q.includes("month") || q.includes("time")) {
    const monthName = now.toLocaleDateString("en-US", { month: "long" });
    return `Today is ${formatDate(now)}. We are in ${monthName} ${now.getFullYear()}. All deadline calculations in this app use today's date automatically.`;
  }

  return null; // falls through to ChatGPT
}

const PRESET_QUESTIONS = [
  "Which income category should I focus on most?",
  "How can I improve my savings rate?",
  "Am I on track to meet my targets?",
  "How are my expenses looking?",
  "What is my current net balance?",
];

const TYPE_STYLE: Record<string, { bg: string; border: string; dot: string }> = {
  good: { bg: "rgba(16,185,129,.08)",  border: "rgba(16,185,129,.25)", dot: "#10b981" },
  warn: { bg: "rgba(249,115,22,.08)",  border: "rgba(249,115,22,.25)",  dot: "#f97316" },
  bad:  { bg: "rgba(239,68,68,.08)",   border: "rgba(239,68,68,.25)",   dot: "#ef4444" },
  info: { bg: "rgba(59,130,246,.08)",  border: "rgba(59,130,246,.25)",  dot: "#3b82f6" },
};

export function AiAssistant() {
  const { state } = useStore();
  const now = useNow();
  const [question, setQuestion] = useState("");
  const [localAnswer, setLocalAnswer] = useState<{ q: string; a: string } | null>(null);
  const [showAll, setShowAll] = useState(false);

  const insights = generateInsights(state, now);
  const ctx = buildContext(state, now);

  const visibleInsights = showAll ? insights : insights.slice(0, 4);

  const openInChatGPT = (q: string) => {
    const prompt = `I use a finance app called 2030. Here is my current financial data:\n\n${ctx}\n\nPlease answer this question in simple, clear language:\n${q}`;
    window.open(`https://chat.openai.com/?q=${encodeURIComponent(prompt)}`, "_blank", "noopener");
  };

  const handleAsk = (q: string) => {
    const trimmed = q.trim();
    if (!trimmed) return;
    const local = answerLocally(trimmed, state, now);
    if (local) {
      setLocalAnswer({ q: trimmed, a: local });
    } else {
      openInChatGPT(trimmed);
    }
    if (q === question) setQuestion("");
  };

  return (
    <div className="flex flex-col gap-5">
      {/* Date awareness banner */}
      <div
        className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs"
        style={{ background: "rgba(59,130,246,.07)", border: "1px solid rgba(59,130,246,.15)", color: "#3b82f6" }}
      >
        <Bot size={13} />
        <span>Live data · {formatDate(now)} · All calculations are up to date</span>
      </div>

      {/* Auto Insights */}
      <div>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={15} style={{ color: "#10b981" }} />
          <p className="text-sm font-bold">Auto Insights</p>
          <span className="text-xs text-muted ml-auto">{insights.length} finding{insights.length !== 1 ? "s" : ""}</span>
        </div>
        <div className="flex flex-col gap-2">
          {visibleInsights.map((ins, i) => {
            const s = TYPE_STYLE[ins.type];
            return (
              <div
                key={i}
                className="flex items-start gap-2.5 rounded-xl px-3 py-2.5"
                style={{ background: s.bg, border: `1px solid ${s.border}` }}
              >
                <div className="w-2 h-2 rounded-full mt-1.5 flex-shrink-0" style={{ background: s.dot }} />
                <p className="text-sm leading-relaxed">{ins.text}</p>
              </div>
            );
          })}
        </div>
        {insights.length > 4 && (
          <button
            className="mt-2 w-full text-xs text-muted flex items-center justify-center gap-1 py-1"
            onClick={() => setShowAll((v) => !v)}
          >
            {showAll ? <><ChevronUp size={13} /> Show less</> : <><ChevronDown size={13} /> Show {insights.length - 4} more</>}
          </button>
        )}
      </div>

      {/* Local answer display */}
      {localAnswer && (
        <div
          className="rounded-2xl p-4"
          style={{ background: "linear-gradient(135deg,rgba(16,185,129,.08),rgba(59,130,246,.08))", border: "1px solid rgba(16,185,129,.2)" }}
        >
          <div className="flex items-start justify-between gap-2 mb-2">
            <p className="text-xs font-bold text-muted uppercase tracking-wide">Answer</p>
            <button className="text-xs text-muted" onClick={() => setLocalAnswer(null)}>✕</button>
          </div>
          <p className="text-xs text-muted italic mb-2">"{localAnswer.q}"</p>
          <p className="text-sm leading-relaxed">{localAnswer.a}</p>
          <button
            className="mt-3 text-xs flex items-center gap-1"
            style={{ color: "#3b82f6" }}
            onClick={() => openInChatGPT(localAnswer.q)}
          >
            <ExternalLink size={11} /> Ask ChatGPT for more detail
          </button>
        </div>
      )}

      {/* Preset questions */}
      <div>
        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Quick questions</p>
        <div className="flex flex-col gap-2">
          {PRESET_QUESTIONS.map((q) => (
            <button
              key={q}
              className="text-left text-sm rounded-xl px-3 py-2.5 transition-all"
              style={{ background: "var(--surface)", border: "1px solid var(--border-color)" }}
              onClick={() => handleAsk(q)}
            >
              <span className="text-muted text-xs">→ </span>{q}
            </button>
          ))}
        </div>
      </div>

      {/* Custom question */}
      <div>
        <p className="text-xs font-bold text-muted uppercase tracking-wider mb-2">Ask your own question</p>
        <div className="flex gap-2">
          <input
            className="flex-1 rounded-xl px-3 py-2.5 text-sm"
            style={{ border: "1.5px solid var(--border-color)", background: "var(--surface-2)", color: "var(--text)" }}
            placeholder="e.g. How much do I need to save per day?"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") handleAsk(question); }}
          />
          <button
            className="icon-btn flex-shrink-0"
            style={{ background: "linear-gradient(135deg,#10b981,#3b82f6)", color: "white", borderRadius: "12px", padding: "10px" }}
            onClick={() => handleAsk(question)}
            title="Ask"
          >
            <Send size={16} />
          </button>
        </div>
        <p className="text-xs text-muted mt-2">
          Simple questions are answered instantly. Complex ones open in ChatGPT with your data pre-loaded.
        </p>
      </div>
    </div>
  );
}
