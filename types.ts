export interface IncomeCategory {
  id: string;
  name: string;
  icon: string;
}

export interface IncomeEntry {
  id: string;
  catId: string;
  amount: number;
  note: string;
  date: string;
}

export interface ExpenseEntry {
  id: string;
  type: "IN" | "OUT" | "WASTED";
  amount: number;
  note: string;
  date: string;
}

export interface Target {
  id: string;
  title: string;
  startDate?: string;
  deadline: string;
  targetAmount: number;
  savedAmount: number;
}

export interface Asset {
  id: string;
  name: string;
  value: number;
}

export interface Saving {
  id: string;
  type: "emergency" | "normal";
  amount: number;
  note: string;
  date: string;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  updated: number;
  icon?: string;
}

export interface AppState {
  incomeCategories: IncomeCategory[];
  incomeEntries: IncomeEntry[];
  expenseEntries: ExpenseEntry[];
  targets: Target[];
  assets: { current: Asset[]; fixed: Asset[] };
  savings: Saving[];
  notes: Note[];
}
