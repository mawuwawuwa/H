import React, { useState } from "react";
import { useStore, uid, fmtMoney } from "../../store";
import { useEditMode } from "../../context/EditModeContext";
import { Modal } from "../shared/Modal";
import { X, Pencil, Trash2, Plus, CheckCheck } from "lucide-react";
import {
  Hammer, Flame, Paintbrush, Axe, Layout, ArrowUpRight,
  Columns2, LayoutGrid, Home, Armchair, Globe, MoreHorizontal,
  TrendingUp, Briefcase
} from "lucide-react";

const ICONS: Record<string, React.ReactNode> = {
  hammer: <Hammer size={20} />, flame: <Flame size={20} />, paintbrush: <Paintbrush size={20} />,
  axe: <Axe size={20} />, layout: <Layout size={20} />, "arrow-up-right": <ArrowUpRight size={20} />,
  "columns-2": <Columns2 size={20} />, "layout-grid": <LayoutGrid size={20} />, home: <Home size={20} />,
  armchair: <Armchair size={20} />, globe: <Globe size={20} />, "more-horizontal": <MoreHorizontal size={20} />,
  "trending-up": <TrendingUp size={20} />, briefcase: <Briefcase size={20} />,
};

interface EntriesSheetProps {
  catId: string;
  catName: string;
  onClose: () => void;
}

function EntriesSheet({ catId, catName, onClose }: EntriesSheetProps) {
  const { state, update } = useStore();
  const entries = state.incomeEntries
    .filter((e) => e.catId === catId)
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const total = entries.reduce((a, b) => a + Number(b.amount || 0), 0);

  const deleteEntry = (id: string) =>
    update((s) => { s.incomeEntries = s.incomeEntries.filter((x) => x.id !== id); });

  const deleteAll = () => {
    update((s) => { s.incomeEntries = s.incomeEntries.filter((x) => x.catId !== catId); });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center"
      style={{ background: "rgba(0,0,0,.5)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div
        className="w-full sm:max-w-sm rounded-t-2xl shadow-2xl px-5 py-5 max-h-[80dvh] flex flex-col"
        style={{ background: "var(--surface)" }}
      >
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="font-bold text-base">{catName} entries</h3>
            <p className="text-xs text-muted">{entries.length} entries · {fmtMoney(total)} total</p>
          </div>
          <button className="icon-btn" onClick={onClose}><X size={18} /></button>
        </div>

        {entries.length === 0 && (
          <p className="text-sm text-muted text-center py-8">No entries for this category yet.</p>
        )}

        <div className="flex flex-col gap-2 overflow-y-auto flex-1 pb-2">
          {entries.map((e) => (
            <div
              key={e.id}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5"
              style={{ background: "var(--surface-2)", border: "1px solid var(--border-color)" }}
            >
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold">{fmtMoney(e.amount)}</p>
                <p className="text-xs text-muted truncate">{e.note || "—"} · {new Date(e.date).toLocaleDateString()}</p>
              </div>
              <button
                className="icon-btn text-red-500 flex-shrink-0"
                onClick={() => deleteEntry(e.id)}
                title="Delete this entry"
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
        </div>

        {entries.length > 0 && (
          <button
            className="mt-3 w-full rounded-xl py-2.5 text-sm font-semibold flex items-center justify-center gap-2 transition-all"
            style={{ background: "rgba(239,68,68,.1)", color: "#ef4444", border: "1px solid rgba(239,68,68,.25)" }}
            onClick={deleteAll}
          >
            <Trash2 size={15} />
            Delete all {entries.length} entries
          </button>
        )}
      </div>
    </div>
  );
}

export function IncomeTab() {
  const { state, update } = useStore();
  const { editBottoms, editIcons } = useEditMode();
  const [localEdit, setLocalEdit] = useState(false);
  const [addModal, setAddModal] = useState<{ catId: string; catName: string } | null>(null);
  const [entriesSheet, setEntriesSheet] = useState<{ catId: string; catName: string } | null>(null);

  const isEditing = localEdit || editBottoms || editIcons;

  const totals: Record<string, number> = {};
  state.incomeEntries.forEach((e) => {
    totals[e.catId] = (totals[e.catId] || 0) + Number(e.amount || 0);
  });
  const grand = Object.values(totals).reduce((a, b) => a + b, 0);

  const deleteCat = (catId: string) => {
    update((s) => {
      s.incomeCategories = s.incomeCategories.filter((c) => c.id !== catId);
      s.incomeEntries = s.incomeEntries.filter((e) => e.catId !== catId);
    });
  };

  const handleCardClick = (catId: string, catName: string) => {
    if (isEditing) {
      setEntriesSheet({ catId, catName });
    } else {
      setAddModal({ catId, catName });
    }
  };

  return (
    <div className="tab-pane-inner">
      <div className="hero-card mb-4">
        <p className="hero-label">TOTAL INCOME</p>
        <h2 className="hero-value">{fmtMoney(grand)}</h2>
        <button
          className="absolute top-3 right-3 flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-full transition-all"
          style={{
            background: localEdit ? "rgba(239,68,68,.2)" : "rgba(255,255,255,.15)",
            color: localEdit ? "#ef4444" : "rgba(255,255,255,.8)",
            border: localEdit ? "1px solid rgba(239,68,68,.4)" : "1px solid rgba(255,255,255,.2)",
          }}
          onClick={() => setLocalEdit((v) => !v)}
        >
          {localEdit ? <><CheckCheck size={13} /> Done</> : <><Pencil size={13} /> Edit</>}
        </button>
      </div>

      {isEditing && (
        <div
          className="flex items-center gap-2 rounded-xl px-3 py-2 mb-3 text-xs"
          style={{ background: "rgba(239,68,68,.08)", border: "1px solid rgba(239,68,68,.2)", color: "#ef4444" }}
        >
          <Pencil size={12} />
          <span>
            {editIcons
              ? "Tap × to delete a category. Tap the card to manage entries."
              : "Tap any card to manage and delete its entries."}
          </span>
        </div>
      )}

      <div className="income-grid">
        {state.incomeCategories.map((cat) => (
          <div key={cat.id} className="relative">
            <button
              className="income-card w-full"
              onClick={() => handleCardClick(cat.id, cat.name)}
            >
              <div className="ic-icon">{ICONS[cat.icon] ?? <Globe size={20} />}</div>
              <div className="ic-name">{cat.name}</div>
              <div className="ic-amount">{fmtMoney(totals[cat.id] || 0)}</div>
            </button>
            {editIcons && (
              <button
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center z-10 shadow"
                style={{ background: "#ef4444", color: "white" }}
                onClick={(e) => { e.stopPropagation(); deleteCat(cat.id); }}
                title="Delete category"
              >
                <X size={11} />
              </button>
            )}
            {(localEdit || editBottoms) && !editIcons && (
              <button
                className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center z-10 shadow"
                style={{ background: "var(--surface-2)", color: "var(--muted)", border: "1px solid var(--border-color)" }}
                onClick={(e) => { e.stopPropagation(); setEntriesSheet({ catId: cat.id, catName: cat.name }); }}
                title="Manage entries"
              >
                <Trash2 size={10} />
              </button>
            )}
          </div>
        ))}
      </div>

      {addModal && (
        <Modal
          open
          title={`Add ${addModal.catName} income`}
          fields={[
            { key: "amount", label: "Amount (FRW)", type: "number", placeholder: "0" },
            { key: "note", label: "Note", placeholder: "Optional" },
          ]}
          onSubmit={(data) => {
            const amt = Number(data.amount);
            if (!amt || amt <= 0) return false;
            update((s) => {
              s.incomeEntries.push({
                id: uid(), catId: addModal.catId, amount: amt,
                note: data.note || "", date: new Date().toISOString(),
              });
            });
          }}
          onClose={() => setAddModal(null)}
        />
      )}

      {entriesSheet && (
        <EntriesSheet
          catId={entriesSheet.catId}
          catName={entriesSheet.catName}
          onClose={() => setEntriesSheet(null)}
        />
      )}
    </div>
  );
}
