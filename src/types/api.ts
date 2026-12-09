export interface ApiMeta {
  version: string;
  timestamp: string;
  requestId: string;
}

export interface ApiErrorDetail {
  field: string | null;
  message: string;
}

export interface ApiResponse<T> {
  success: boolean;
  status: number;
  message: string;
  data: T;
  errors?: ApiErrorDetail[];
  meta: ApiMeta;
}

export type AccountType =
  | "cash"
  | "bank"
  | "ewallet"
  | "credit_card"
  | "investment"
  | "other";

export interface Account {
  id: string;
  name: string;
  type: AccountType;
  opening_balance: number;
  current_balance: number;
  icon: string;
  color: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string;
}

export interface CreateAccountPayload {
  name: string;
  type: AccountType;
  opening_balance?: number;
  icon?: string;
  color?: string;
}

export interface UpdateAccountPayload {
  id: string;
  name?: string;
  type?: AccountType;
  icon?: string;
  color?: string;
  is_active?: boolean;
}

export type CategoryType = "expense" | "income";

export interface Category {
  id: string;
  name: string;
  type: CategoryType;
  icon: string;
  color: string;
  is_active: boolean;
  created_at: string;
  updated_at?: string;
  deleted_at?: string;
}

export interface CreateCategoryPayload {
  name: string;
  type: CategoryType;
  icon?: string;
  color?: string;
}

export interface UpdateCategoryPayload {
  id: string;
  name?: string;
  type?: CategoryType;
  icon?: string;
  color?: string;
  is_active?: boolean;
}

export interface TransactionBase {
  id: string;
  date: string;
  account_id: string;
  category_id: string;
  amount: number;
  note: string;
  created_at: string;
  updated_at: string;
}

export type Income = TransactionBase;
export type Expense = TransactionBase;

export interface CreateTransactionPayload {
  date: string; // YYYY-MM-DD
  account_id: string;
  category_id: string;
  amount: number;
  note?: string;
}

export interface UpdateTransactionPayload extends CreateTransactionPayload {
  id: string;
}

export interface Transfer {
  id: string;
  date: string;
  from_account_id: string;
  to_account_id: string;
  amount: number;
  note: string;
  created_at: string;
  updated_at: string;
}

export interface CreateTransferPayload {
  date: string; // YYYY-MM-DD
  from_account_id: string;
  to_account_id: string;
  amount: number;
  note?: string;
}

export interface UpdateTransferPayload extends CreateTransferPayload {
  id: string;
}

export interface Budget {
  id: string;
  period: string; // YYYY-MM
  account_id: string;
  category_id: string;
  amount: number;
  created_at: string;
  updated_at: string;
  deleted_at: string;
}

export interface CreateBudgetPayload {
  period: string;
  account_id: string;
  category_id: string;
  amount: number;
}

export interface UpdateBudgetPayload extends CreateBudgetPayload {
  id: string;
}

export interface BudgetSummaryQuery {
  period: string;
  account_id?: string;
  category_id?: string;
}

export interface BudgetSummaryItem {
  period: string;
  account_id: string;
  account_name: string;
  category_id: string;
  category_name: string;
  budget: number;
  actual: number;
  remaining: number;
  percentage: number;
}

export interface DashboardBudgetSummary {
  period: string;
  total_budget: number;
  total_actual: number;
  total_remaining: number;
  percentage: number;
  items: BudgetSummaryItem[];
}

export interface CategoryAggregate {
  category_id: string;
  category_name: string;
  color: string;
  total: number;
}

export interface TrendPoint {
  date: string;
  total: number;
}

export interface DashboardAccountBalance {
  id: string;
  name: string;
  type: AccountType;
  balance: number;
  color: string;
  icon: string;
}

export interface DashboardData {
  summary: {
    current_asset: number;
    total_income: number;
    total_expense: number;
    cash_flow: number;
  };
  accounts: DashboardAccountBalance[];
  expense_by_category: CategoryAggregate[];
  income_by_category: CategoryAggregate[];
  expense_trend: TrendPoint[];
  income_trend: TrendPoint[];
  budget_summary: DashboardBudgetSummary;
}
