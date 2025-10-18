export interface Category {
    id: number;
    name: string;
    type: 'expense' | 'income';
}

export interface Transaction {
  id: number;
  created_at: string; // Veya Date
  description: string | null;
  amount: number;
  category_id: number;
  user_id: string;
}

export interface TransactionWithCategory {
  id: number;
  created_at: string;
  description: string | null;
  amount: number;
  user_id: string;

  categories: Category | null;
}