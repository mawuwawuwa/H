import React, { createContext, useContext, useState } from "react";

interface EditModeCtx {
  editBottoms: boolean;
  editIcons: boolean;
  setEditBottoms: (v: boolean) => void;
  setEditIcons: (v: boolean) => void;
}

const EditModeContext = createContext<EditModeCtx>({
  editBottoms: false,
  editIcons: false,
  setEditBottoms: () => {},
  setEditIcons: () => {},
});

export function EditModeProvider({ children }: { children: React.ReactNode }) {
  const [editBottoms, setEditBottomsRaw] = useState(
    () => localStorage.getItem("2030_editBottoms") === "true"
  );
  const [editIcons, setEditIconsRaw] = useState(
    () => localStorage.getItem("2030_editIcons") === "true"
  );

  const setEditBottoms = (v: boolean) => {
    setEditBottomsRaw(v);
    localStorage.setItem("2030_editBottoms", String(v));
  };
  const setEditIcons = (v: boolean) => {
    setEditIconsRaw(v);
    localStorage.setItem("2030_editIcons", String(v));
  };

  return (
    <EditModeContext.Provider value={{ editBottoms, editIcons, setEditBottoms, setEditIcons }}>
      {children}
    </EditModeContext.Provider>
  );
}

export function useEditMode() {
  return useContext(EditModeContext);
}
