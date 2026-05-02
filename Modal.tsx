import React, { useState, useEffect } from "react";
import { X } from "lucide-react";

interface FieldDef {
  key: string;
  label: string;
  type?: string;
  placeholder?: string;
  value?: string;
}

interface ModalProps {
  open: boolean;
  title: string;
  fields: FieldDef[];
  okText?: string;
  onSubmit: (data: Record<string, string>) => boolean | void;
  onClose: () => void;
}

export function Modal({ open, title, fields, okText = "Save", onSubmit, onClose }: ModalProps) {
  const [values, setValues] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      const init: Record<string, string> = {};
      fields.forEach((f) => { init[f.key] = f.value ?? ""; });
      setValues(init);
    }
  }, [open, fields]);

  if (!open) return null;

  const handleSubmit = () => {
    const ok = onSubmit(values);
    if (ok !== false) onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="w-full sm:max-w-sm bg-surface rounded-t-2xl sm:rounded-2xl shadow-2xl p-5 animate-slide-up">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg text-text">{title}</h3>
          <button onClick={onClose} className="icon-btn">
            <X size={18} />
          </button>
        </div>
        <div className="flex flex-col gap-3">
          {fields.map((f) => (
            <div key={f.key}>
              <label className="text-xs text-muted block mb-1">{f.label}</label>
              {f.type === "textarea" ? (
                <textarea
                  className="w-full border border-border rounded-xl px-3 py-2 bg-surface-2 text-text text-sm outline-none focus:border-primary resize-none"
                  rows={3}
                  placeholder={f.placeholder}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                />
              ) : (
                <input
                  className="w-full border border-border rounded-xl px-3 py-2 bg-surface-2 text-text text-sm outline-none focus:border-primary"
                  type={f.type || "text"}
                  placeholder={f.placeholder}
                  value={values[f.key] ?? ""}
                  onChange={(e) => setValues((v) => ({ ...v, [f.key]: e.target.value }))}
                />
              )}
            </div>
          ))}
        </div>
        <div className="flex gap-2 mt-5">
          <button onClick={onClose} className="flex-1 btn btn-ghost">Cancel</button>
          <button onClick={handleSubmit} className="flex-1 btn btn-primary">{okText}</button>
        </div>
      </div>
    </div>
  );
}
