import React, { useState, useEffect, useRef } from "react";
import { X, Plus, Trash2, NotebookPen } from "lucide-react";
import { useStore, uid } from "../../store";

const NOTE_ICONS = ["📓", "✍️", "📌", "📖", "📄", "💡", "🖊️", "🔖", "⭐", "📋"];

export function NotesTab() {
  const { state, update } = useStore();
  const [activeNoteId, setActiveNoteId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const wrapRef = useRef<HTMLDivElement>(null);
  const [wrapSize, setWrapSize] = useState({ w: 320, h: 320 });
  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const obs = new ResizeObserver((entries) => {
      const r = entries[0]?.contentRect;
      if (r) setWrapSize({ w: r.width, h: r.height });
    });
    if (wrapRef.current) obs.observe(wrapRef.current);
    return () => obs.disconnect();
  }, []);

  const openNote = (id: string) => {
    const n = state.notes.find((x) => x.id === id);
    if (!n) return;
    setActiveNoteId(id);
    setTitle(n.title || "");
    setBody(n.body || "");
  };

  const saveNote = (t: string, b: string) => {
    if (!activeNoteId) return;
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      update((s) => {
        const n = s.notes.find((x) => x.id === activeNoteId);
        if (n) { n.title = t; n.body = b; n.updated = Date.now(); }
      });
    }, 300);
  };

  const addNote = () => {
    const newId = uid();
    update((s) => { s.notes.push({ id: newId, title: "New note", body: "", updated: Date.now(), icon: NOTE_ICONS[s.notes.length % NOTE_ICONS.length] }); });
    setTimeout(() => openNote(newId), 100);
  };

  const deleteNote = () => {
    if (!activeNoteId) return;
    update((s) => { s.notes = s.notes.filter((n) => n.id !== activeNoteId); });
    setActiveNoteId(null);
  };

  if (activeNoteId) {
    return (
      <div className="tab-pane-inner">
        <div className="detail-header">
          <button className="icon-btn" onClick={() => setActiveNoteId(null)}><X size={20} /></button>
          <h2 className="flex-1 font-bold text-lg truncate">{title || "Note"}</h2>
          <button className="icon-btn text-red-500" onClick={deleteNote}><Trash2 size={18} /></button>
        </div>
        <div className="flex flex-col gap-3">
          <input
            className="w-full border border-border rounded-xl px-3 py-2 bg-surface-2 text-text outline-none focus:border-primary font-bold text-base"
            placeholder="Title"
            value={title}
            onChange={(e) => { setTitle(e.target.value); saveNote(e.target.value, body); }}
          />
          <textarea
            className="w-full border border-border rounded-xl px-3 py-2 bg-surface-2 text-text outline-none focus:border-primary text-sm resize-none"
            rows={12}
            placeholder="Write something..."
            value={body}
            onChange={(e) => { setBody(e.target.value); saveNote(title, e.target.value); }}
          />
        </div>
      </div>
    );
  }

  const notes = [...state.notes].sort((a, b) => b.updated - a.updated);
  const cx = wrapSize.w / 2;
  const cy = wrapSize.h / 2;
  const arms = [-45, 45, 135, 225];
  const radiusBase = Math.min(wrapSize.w, wrapSize.h) * 0.3;
  const nodeSize = 76;

  return (
    <div className="tab-pane-inner relative">
      <div ref={wrapRef} className="radial-wrap relative" style={{ minHeight: Math.max(360, wrapSize.h || 360) }}>
        <div className="radial-center" style={{ left: cx - 36, top: cy - 36 }}>
          <NotebookPen size={22} className="text-primary" />
          <span className="text-xs font-bold text-primary mt-1">Notes</span>
        </div>

        {notes.length === 0 && (
          <p className="absolute text-xs text-muted text-center w-full" style={{ top: cy + 52, left: 0 }}>
            Tap + to create your first note
          </p>
        )}

        {notes.map((n, i) => {
          const armIdx = i % arms.length;
          const ringIdx = Math.floor(i / arms.length);
          const r = radiusBase + ringIdx * 90;
          const angle = (arms[armIdx] * Math.PI) / 180;
          const x = cx + r * Math.cos(angle);
          const y = cy + r * Math.sin(angle);

          return (
            <React.Fragment key={n.id}>
              <svg
                className="absolute pointer-events-none"
                style={{ left: 0, top: 0, width: "100%", height: "100%" }}
              >
                <line
                  x1={cx} y1={cy} x2={x} y2={y}
                  stroke="var(--border-color)" strokeWidth={1.5} strokeDasharray="4 4"
                />
              </svg>
              <button
                className="radial-node absolute"
                style={{ left: x - nodeSize / 2, top: y - nodeSize / 2, width: nodeSize, height: nodeSize }}
                onClick={() => openNote(n.id)}
              >
                <span className="text-2xl">{n.icon || NOTE_ICONS[i % NOTE_ICONS.length]}</span>
                <span className="text-xs font-medium text-center leading-tight line-clamp-2 max-w-[64px]">
                  {n.title || "Untitled"}
                </span>
              </button>
            </React.Fragment>
          );
        })}
      </div>

      <button className="fab" onClick={addNote}><Plus size={24} /></button>
    </div>
  );
}
