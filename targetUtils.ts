import type { Target } from "../store/types";

export type TargetStatus = "pending" | "progress" | "done" | "failure";

export interface TargetInfo {
  pct: number;
  status: TargetStatus;
  label: string;
  color: string;
  barColor: string;
  remaining: number;
}

export function getPct(t: Target): number {
  return t.targetAmount > 0
    ? Math.min(100, (Number(t.savedAmount || 0) / Number(t.targetAmount)) * 100)
    : 0;
}

export function getStatus(t: Target): TargetStatus {
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const deadline = new Date(t.deadline);
  deadline.setHours(0, 0, 0, 0);
  const pct = getPct(t);

  if (t.startDate) {
    const start = new Date(t.startDate);
    start.setHours(0, 0, 0, 0);
    if (start > now) return "pending";
  }

  if (deadline < now) {
    return pct >= 50 ? "done" : "failure";
  }
  return "progress";
}

export function getPctLabel(pct: number): string {
  if (pct >= 90) return "Excellent";
  if (pct >= 70) return "Perfect";
  if (pct >= 50) return "Good";
  if (pct >= 30) return "Bad";
  return "V.Bad";
}

export function getPctColor(pct: number): string {
  if (pct >= 90) return "#10b981";
  if (pct >= 70) return "#22c55e";
  if (pct >= 50) return "#3b82f6";
  if (pct >= 30) return "#f97316";
  return "#ef4444";
}

export function getTargetInfo(t: Target): TargetInfo {
  const pct = getPct(t);
  const status = getStatus(t);
  const remaining = Math.max(0, Number(t.targetAmount) - Number(t.savedAmount || 0));
  return {
    pct,
    status,
    label: getPctLabel(pct),
    color: getPctColor(pct),
    barColor: getPctColor(pct),
    remaining,
  };
}

export const STATUS_META: Record<TargetStatus, { label: string; bg: string; text: string }> = {
  pending:  { label: "Pending",  bg: "rgba(100,116,139,.15)", text: "#64748b" },
  progress: { label: "Progress", bg: "rgba(59,130,246,.15)",  text: "#3b82f6" },
  done:     { label: "Done",     bg: "rgba(16,185,129,.15)",  text: "#10b981" },
  failure:  { label: "Failure",  bg: "rgba(239,68,68,.15)",   text: "#ef4444" },
};
