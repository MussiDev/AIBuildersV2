export type MovementType = "INCOME" | "EXPENSE";
export type MovementOrigin = "MANUAL" | "DERIVED";

export interface Category {
  id: string;
  name: string;
  isPredefined: boolean;
}

export interface Movement {
  id: string;
  type: MovementType;
  amount: string;
  currencyCode: string;
  date: string;
  categoryId: string;
  note: string | null;
  origin: MovementOrigin;
}

export interface MovementPage {
  items: Movement[];
  total: number;
  page: number;
}

export interface Balance {
  balance: string;
  currencyCode: string;
}

export interface UserProfile {
  id: string;
  email: string;
  defaultCurrency: string;
  canChangeCurrency: boolean;
}
