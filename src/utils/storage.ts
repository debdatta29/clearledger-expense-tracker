import { CurrencyCode, CURRENCIES, Transaction } from '../types';

const STORAGE_KEY = 'clearledger_transactions_v1';
const INIT_KEY = 'clearledger_initialized_v1';
const PREFS_KEY = 'clearledger_prefs_v1';

export interface UserPrefs {
  currency: CurrencyCode;
  theme: 'light' | 'dark';
}

function formatDateISO(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayISO(): string {
  return formatDateISO(new Date());
}

function shiftDate(daysAgo: number, monthsAgo = 0): string {
  const d = new Date();
  d.setMonth(d.getMonth() - monthsAgo);
  d.setDate(Math.max(1, d.getDate() - daysAgo));
  return formatDateISO(d);
}

export function createStarterTransactions(): Transaction[] {
  const now = Date.now();
  return [
    {
      id: 'seed-1',
      type: 'income',
      amount: 4200,
      category: 'Salary',
      date: shiftDate(18, 0),
      description: 'Monthly salary deposit',
      createdAt: now - 1000 * 60 * 60 * 24 * 18,
    },
    {
      id: 'seed-2',
      type: 'expense',
      amount: 1350,
      category: 'Housing & Rent',
      date: shiftDate(17, 0),
      description: 'Apartment rent payment',
      createdAt: now - 1000 * 60 * 60 * 24 * 17,
    },
    {
      id: 'seed-3',
      type: 'expense',
      amount: 128.4,
      category: 'Utilities & Bills',
      date: shiftDate(14, 0),
      description: 'Electricity and fiber internet',
      createdAt: now - 1000 * 60 * 60 * 24 * 14,
    },
    {
      id: 'seed-4',
      type: 'expense',
      amount: 84.65,
      category: 'Food & Dining',
      date: shiftDate(11, 0),
      description: 'Weekly grocery run',
      createdAt: now - 1000 * 60 * 60 * 24 * 11,
    },
    {
      id: 'seed-5',
      type: 'income',
      amount: 650,
      category: 'Freelance',
      date: shiftDate(9, 0),
      description: 'Landing page design project',
      createdAt: now - 1000 * 60 * 60 * 24 * 9,
    },
    {
      id: 'seed-6',
      type: 'expense',
      amount: 54.0,
      category: 'Transport',
      date: shiftDate(7, 0),
      description: 'Metro pass top-up',
      createdAt: now - 1000 * 60 * 60 * 24 * 7,
    },
    {
      id: 'seed-7',
      type: 'expense',
      amount: 46.9,
      category: 'Health & Fitness',
      date: shiftDate(5, 0),
      description: 'Monthly gym membership',
      createdAt: now - 1000 * 60 * 60 * 24 * 5,
    },
    {
      id: 'seed-8',
      type: 'expense',
      amount: 112.25,
      category: 'Shopping',
      date: shiftDate(4, 0),
      description: 'Desk lamp and notebooks',
      createdAt: now - 1000 * 60 * 60 * 24 * 4,
    },
    {
      id: 'seed-9',
      type: 'expense',
      amount: 38.5,
      category: 'Entertainment',
      date: shiftDate(2, 0),
      description: 'Cinema tickets and streaming',
      createdAt: now - 1000 * 60 * 60 * 24 * 2,
    },
    {
      id: 'seed-10',
      type: 'expense',
      amount: 42.8,
      category: 'Food & Dining',
      date: shiftDate(1, 0),
      description: 'Dinner with friends',
      createdAt: now - 1000 * 60 * 60 * 24 * 1,
    },
    // Previous month for meaningful cash flow comparison
    {
      id: 'seed-11',
      type: 'income',
      amount: 4200,
      category: 'Salary',
      date: shiftDate(15, 1),
      description: 'Monthly salary deposit',
      createdAt: now - 1000 * 60 * 60 * 24 * 45,
    },
    {
      id: 'seed-12',
      type: 'expense',
      amount: 1350,
      category: 'Housing & Rent',
      date: shiftDate(14, 1),
      description: 'Apartment rent payment',
      createdAt: now - 1000 * 60 * 60 * 24 * 44,
    },
    {
      id: 'seed-13',
      type: 'expense',
      amount: 365.2,
      category: 'Food & Dining',
      date: shiftDate(10, 1),
      description: 'Groceries and cafes',
      createdAt: now - 1000 * 60 * 60 * 24 * 40,
    },
    {
      id: 'seed-14',
      type: 'expense',
      amount: 164.0,
      category: 'Utilities & Bills',
      date: shiftDate(8, 1),
      description: 'Power, water and mobile',
      createdAt: now - 1000 * 60 * 60 * 24 * 38,
    },
    {
      id: 'seed-15',
      type: 'expense',
      amount: 215.5,
      category: 'Shopping',
      date: shiftDate(5, 1),
      description: 'Winter jacket',
      createdAt: now - 1000 * 60 * 60 * 24 * 35,
    },
    // Two months ago
    {
      id: 'seed-16',
      type: 'income',
      amount: 3950,
      category: 'Salary',
      date: shiftDate(16, 2),
      description: 'Monthly salary deposit',
      createdAt: now - 1000 * 60 * 60 * 24 * 76,
    },
    {
      id: 'seed-17',
      type: 'income',
      amount: 400,
      category: 'Bonus',
      date: shiftDate(12, 2),
      description: 'Quarterly performance bonus',
      createdAt: now - 1000 * 60 * 60 * 24 * 72,
    },
    {
      id: 'seed-18',
      type: 'expense',
      amount: 1350,
      category: 'Housing & Rent',
      date: shiftDate(15, 2),
      description: 'Apartment rent payment',
      createdAt: now - 1000 * 60 * 60 * 24 * 75,
    },
    {
      id: 'seed-19',
      type: 'expense',
      amount: 420.0,
      category: 'Transport',
      date: shiftDate(11, 2),
      description: 'Train tickets and fuel',
      createdAt: now - 1000 * 60 * 60 * 24 * 71,
    },
    {
      id: 'seed-20',
      type: 'expense',
      amount: 298.75,
      category: 'Food & Dining',
      date: shiftDate(6, 2),
      description: 'Monthly groceries',
      createdAt: now - 1000 * 60 * 60 * 24 * 66,
    },
  ];
}

export function loadTransactions(): Transaction[] {
  try {
    const initialized = localStorage.getItem(INIT_KEY);
    if (!initialized) {
      const starter = createStarterTransactions();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(starter));
      localStorage.setItem(INIT_KEY, 'true');
      return starter;
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Transaction =>
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        (item.type === 'expense' || item.type === 'income') &&
        typeof item.amount === 'number' &&
        Number.isFinite(item.amount) &&
        typeof item.category === 'string' &&
        typeof item.date === 'string' &&
        typeof item.description === 'string'
    );
  } catch {
    return [];
  }
}

export function saveTransactions(transactions: Transaction[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
    localStorage.setItem(INIT_KEY, 'true');
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<UserPrefs>;
      const currency: CurrencyCode =
        parsed.currency && parsed.currency in CURRENCIES ? parsed.currency : 'INR';
      const theme: 'light' | 'dark' = parsed.theme === 'dark' ? 'dark' : 'light';
      return { currency, theme };
    }
  } catch {
    // Ignore
  }
  const prefersDark =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-color-scheme: dark)').matches;
  return { currency: 'INR', theme: prefersDark ? 'dark' : 'light' };
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore
  }
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'INR'): string {
  const meta = CURRENCIES[currency];
  const isWholeCurrency = currency === 'JPY';
  return new Intl.NumberFormat(meta.locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: isWholeCurrency ? 0 : 2,
    maximumFractionDigits: isWholeCurrency ? 0 : 2,
  }).format(amount);
}

export function formatShortDate(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return isoDate;
  const date = new Date(parts[0], parts[1] - 1, parts[2]);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function getMonthKey(isoDate: string): string {
  return isoDate.slice(0, 7); // YYYY-MM
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function formatMonthShort(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' });
}

export function exportTransactionsCSV(
  transactions: Transaction[],
  currency: CurrencyCode = 'INR'
): void {
  const symbol = CURRENCIES[currency].symbol;
  const header = ['Date', 'Type', 'Category', 'Description', `Amount (${currency} ${symbol})`];
  const rows = transactions.map((t) => {
    const formatted = formatCurrency(t.amount, currency);
    const amountCell = t.type === 'expense' ? `-${formatted}` : formatted;
    return [
      t.date,
      t.type,
      `"${t.category.replace(/"/g, '""')}"`,
      `"${t.description.replace(/"/g, '""')}"`,
      `"${amountCell}"`,
    ];
  });
  const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `clearledger-transactions-${getTodayISO()}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
