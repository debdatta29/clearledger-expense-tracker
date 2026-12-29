export type TransactionType = 'expense' | 'income';

export type NavSection = 'overview' | 'transactions' | 'categories';

export type CurrencyCode = 'INR' | 'EUR' | 'GBP' | 'JPY';

export interface Transaction {
  id: string;
  type: TransactionType;
  amount: number;
  category: string;
  date: string; // YYYY-MM-DD
  description: string;
  createdAt: number;
}

export interface CategoryMeta {
  name: string;
  color: string;
}

export const EXPENSE_CATEGORIES: CategoryMeta[] = [
  { name: 'Food & Dining', color: '#0F766E' },
  { name: 'Housing & Rent', color: '#1D4ED8' },
  { name: 'Transport', color: '#B45309' },
  { name: 'Utilities & Bills', color: '#4338CA' },
  { name: 'Shopping', color: '#BE123C' },
  { name: 'Health & Fitness', color: '#15803D' },
  { name: 'Entertainment', color: '#7E22CE' },
  { name: 'Other', color: '#475569' },
];

export const INCOME_CATEGORIES: CategoryMeta[] = [
  { name: 'Salary', color: '#15803D' },
  { name: 'Freelance', color: '#0F766E' },
  { name: 'Investments', color: '#1D4ED8' },
  { name: 'Bonus', color: '#B45309' },
  { name: 'Refund', color: '#4338CA' },
  { name: 'Other', color: '#475569' },
];

export const CURRENCIES: Record<CurrencyCode, { symbol: string; locale: string; label: string }> = {
  INR: { symbol: '₹', locale: 'en-IN', label: 'INR (₹)' },
  EUR: { symbol: '€', locale: 'de-DE', label: 'EUR (€)' },
  GBP: { symbol: '£', locale: 'en-GB', label: 'GBP (£)' },
  JPY: { symbol: '¥', locale: 'ja-JP', label: 'JPY (¥)' },
};

export function getCategoryColor(category: string, type: TransactionType): string {
  const list = type === 'expense' ? EXPENSE_CATEGORIES : INCOME_CATEGORIES;
  const match = list.find((item) => item.name === category);
  return match ? match.color : '#475569';
}
