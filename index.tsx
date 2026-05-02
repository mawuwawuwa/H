import React, { createContext, useContext, useEffect, useRef, useState } from "react";
import { firestore, SHARED_DOC, doc, onSnapshot, setDoc } from "./firebase";
import type { AppState } from "./types";

const DEFAULT_STATE: AppState = {
  incomeCategories: [
    { id: "1", name: "Masonry", icon: "hammer" },
    { id: "2", name: "Welding", icon: "flame" },
    { id: "3", name: "Painting", icon: "paintbrush" },
    { id: "4", name: "Carpentry", icon: "axe" },
    { id: "5", name: "Shuttering", icon: "layout" },
    { id: "6", name: "Stair", icon: "arrow-up-right" },
    { id: "7", name: "Partition", icon: "columns-2" },
    { id: "8", name: "Floor", icon: "layout-grid" },
    { id: "9", name: "Roof", icon: "home" },
    { id: "10", name: "Furniture", icon: "armchair" },
    { id: "11", name: "Online", icon: "globe" },
    { id: "12", name: "Others", icon: "more-horizontal" },
    { id: "13", name: "Investment", icon: "trending-up" },
    { id: "14", name: "Business", icon: "briefcase" },
  ],
  incomeEntries: [],
  expenseEntries: [],
  targets: [],
  assets: { current: [], fixed: [] },
  savings: [],
  notes: [],
};

function mergeState(defaults: AppState, remote: Partial<AppState>): AppState {
  return {
    ...defaults,
    ...remote,
    assets: {
      current: (remote.assets?.current) ?? defaults.assets.current,
      fixed: (remote.assets?.fixed) ?? defaults.assets.fixed,
    },
  };
}

function loadLocal(): AppState {
  try {
    const raw = localStorage.getItem("2030_local_v1");
    if (!raw) return structuredClone(DEFAULT_STATE);
    const parsed = JSON.parse(raw);
    return mergeState(DEFAULT_STATE, parsed);
  } catch {
    return structuredClone(DEFAULT_STATE);
  }
}

function persistLocal(s: AppState) {
  try {
    localStorage.setItem("2030_local_v1", JSON.stringify(s));
  } catch {}
}

export function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

export function fmtMoney(n: number | string) {
  const v = Number(n) || 0;
  return v.toLocaleString("en-US") + " FRW";
}

interface StoreCtx {
  state: AppState;
  online: boolean;
  update: (mutator: (draft: AppState) => void) => void;
}

const StoreContext = createContext<StoreCtx | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(loadLocal);
  const [online, setOnline] = useState(false);
  const docRef = useRef(doc(firestore, SHARED_DOC.collection, SHARED_DOC.doc));
  const suppressRef = useRef(false);
  const writeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const latestState = useRef<AppState>(state);
  latestState.current = state;

  const scheduleWrite = (s: AppState) => {
    if (writeTimer.current) clearTimeout(writeTimer.current);
    writeTimer.current = setTimeout(async () => {
      suppressRef.current = true;
      try {
        await setDoc(docRef.current, s);
      } catch {
        suppressRef.current = false;
      }
    }, 300);
  };

  const update = (mutator: (draft: AppState) => void) => {
    const draft = structuredClone(latestState.current);
    mutator(draft);
    persistLocal(draft);
    setState(draft);
    scheduleWrite(draft);
  };

  useEffect(() => {
    const unsub = onSnapshot(
      docRef.current,
      (snap) => {
        setOnline(true);
        if (suppressRef.current) {
          suppressRef.current = false;
          return;
        }
        if (!snap.exists()) {
          setDoc(docRef.current, latestState.current).catch(() => {});
          return;
        }
        const remote = snap.data() as Partial<AppState>;
        const merged = mergeState(DEFAULT_STATE, remote);
        persistLocal(merged);
        setState(merged);
      },
      () => setOnline(false)
    );
    return unsub;
  }, []);

  return (
    <StoreContext.Provider value={{ state, online, update }}>
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be inside StoreProvider");
  return ctx;
}
