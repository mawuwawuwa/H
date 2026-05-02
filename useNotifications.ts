import { useEffect, useRef } from "react";
import type { AppState } from "../store/types";
import { getStatus, getPct } from "../lib/targetUtils";

const NOTIF_KEY = "2030_notifs_sent";
const THRESHOLDS = [1, 3, 7]; // days before deadline

function getSentSet(): Set<string> {
  try {
    const raw = localStorage.getItem(NOTIF_KEY);
    return new Set(raw ? JSON.parse(raw) : []);
  } catch {
    return new Set();
  }
}

function markSent(key: string) {
  const s = getSentSet();
  s.add(key);
  // Prune old keys to avoid unbounded growth (keep last 200)
  const arr = Array.from(s).slice(-200);
  localStorage.setItem(NOTIF_KEY, JSON.stringify(arr));
}

function showNotification(title: string, body: string, tag: string) {
  if (!("Notification" in window) || Notification.permission !== "granted") return;

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.ready
      .then((reg) => reg.showNotification(title, { body, tag, icon: "/icon-512.png", badge: "/icon-512.png" }))
      .catch(() => {
        new Notification(title, { body, tag, icon: "/icon-512.png" });
      });
  } else {
    new Notification(title, { body, tag, icon: "/icon-512.png" });
  }
}

function checkDeadlines(state: AppState) {
  const sent = getSentSet();
  const now = new Date();
  now.setHours(0, 0, 0, 0);

  state.targets.forEach((t) => {
    const status = getStatus(t);
    if (status !== "progress") return;

    const deadline = new Date(t.deadline);
    deadline.setHours(0, 0, 0, 0);
    const daysLeft = Math.round((deadline.getTime() - now.getTime()) / 86400000);
    const pct = getPct(t);

    THRESHOLDS.forEach((threshold) => {
      if (daysLeft !== threshold) return;
      const key = `${t.id}-${threshold}d-${deadline.toDateString()}`;
      if (sent.has(key)) return;

      const pctStr = `${pct.toFixed(0)}% complete`;
      let urgency = "";
      if (threshold === 1) urgency = "⚠️ Due tomorrow!";
      else if (threshold === 3) urgency = "📅 Due in 3 days";
      else urgency = "🔔 Due in 7 days";

      showNotification(
        `${urgency} — ${t.title}`,
        `${pctStr} · ${(t.targetAmount - (t.savedAmount || 0)).toLocaleString()} FRW remaining`,
        key
      );
      markSent(key);
    });

    // Also alert if deadline is today and target not yet done
    if (daysLeft === 0) {
      const key = `${t.id}-0d-${deadline.toDateString()}`;
      if (!sent.has(key)) {
        showNotification(
          `🚨 Deadline today — ${t.title}`,
          `${pct.toFixed(0)}% complete · Final push!`,
          key
        );
        markSent(key);
      }
    }
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (!("Notification" in window)) return false;
  if (Notification.permission === "granted") return true;
  if (Notification.permission === "denied") return false;
  const result = await Notification.requestPermission();
  return result === "granted";
}

export function getNotificationPermission(): NotificationPermission | "unsupported" {
  if (!("Notification" in window)) return "unsupported";
  return Notification.permission;
}

export function useNotifications(state: AppState, enabled: boolean) {
  const lastCheck = useRef<string>("");

  useEffect(() => {
    if (!enabled || Notification.permission !== "granted") return;

    // Run once when state changes, but throttle to once per minute per state snapshot
    const key = JSON.stringify(state.targets.map((t) => ({ id: t.id, d: t.deadline, s: t.savedAmount })));
    if (key === lastCheck.current) return;
    lastCheck.current = key;

    checkDeadlines(state);

    // Re-check every 60 minutes while the tab is open
    const interval = setInterval(() => checkDeadlines(state), 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [state, enabled]);
}
