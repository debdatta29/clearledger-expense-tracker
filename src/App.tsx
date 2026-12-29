import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Download,
  LayoutDashboard,
  ListOrdered,
  Moon,
  PieChart,
  Plus,
  RotateCcw,
  Sun,
  Trash2,
  Undo2,
  Wallet,
} from 'lucide-react';
import { CashFlowChart, MonthlyFlowPoint } from './components/CashFlowChart';
import { CategoryDonutChart, CategorySlice } from './components/CategoryDonutChart';
import { SortOrder, TransactionList } from './components/TransactionList';
import { TransactionModal } from './components/TransactionModal';
import {
  CurrencyCode,
  CURRENCIES,
  getCategoryColor,
  NavSection,
  Transaction,
  TransactionType,
} from './types';
import {
  createStarterTransactions,
  exportTransactionsCSV,
  formatCurrency,
  formatMonthLabel,
  formatMonthShort,
  getMonthKey,
  loadPrefs,
  loadTransactions,
  savePrefs,
  saveTransactions,
} from './utils/storage';

interface UndoToast {
  transaction: Transaction;
  index: number;
}

export default function App() {
  const [transactions, setTransactions] = useState<Transaction[]>(() => loadTransactions());
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [activeNav, setActiveNav] = useState<NavSection>('overview');
  const [selectedMonth, setSelectedMonth] = useState<string>('all');

  // Transaction list controls
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalInitialType, setModalInitialType] = useState<TransactionType>('expense');
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);

  // Confirm clear all inline state
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  // Undo delete toast
  const [undoToast, setUndoToast] = useState<UndoToast | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persist transactions to localStorage
  useEffect(() => {
    saveTransactions(transactions);
  }, [transactions]);

  // Apply dark mode class & persist prefs
  useEffect(() => {
    const root = document.documentElement;
    if (prefs.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    savePrefs(prefs);
  }, [prefs]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Available months for the period selector
  const availableMonths = useMemo(() => {
    const set = new Set<string>();
    transactions.forEach((t) => set.add(getMonthKey(t.date)));
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [transactions]);

  // Keep selected month valid if user deletes the last entry in that month
  useEffect(() => {
    if (selectedMonth !== 'all' && !availableMonths.includes(selectedMonth)) {
      setSelectedMonth('all');
    }
  }, [availableMonths, selectedMonth]);

  // Transactions scoped to selected period
  const periodTransactions = useMemo(() => {
    if (selectedMonth === 'all') return transactions;
    return transactions.filter((t) => getMonthKey(t.date) === selectedMonth);
  }, [transactions, selectedMonth]);

  // Summary metrics
  const summary = useMemo(() => {
    let income = 0;
    let expenses = 0;
    let incomeCount = 0;
    let expenseCount = 0;
    for (const tx of periodTransactions) {
      if (tx.type === 'income') {
        income += tx.amount;
        incomeCount += 1;
      } else {
        expenses += tx.amount;
        expenseCount += 1;
      }
    }
    const balance = income - expenses;
    const savingsRate = income > 0 ? ((income - expenses) / income) * 100 : 0;
    return { income, expenses, balance, savingsRate, incomeCount, expenseCount };
  }, [periodTransactions]);

  // Category slices (expenses)
  const expenseCategories = useMemo<CategorySlice[]>(() => {
    const map = new Map<string, { amount: number; count: number }>();
    for (const tx of periodTransactions) {
      if (tx.type !== 'expense') continue;
      const current = map.get(tx.category) ?? { amount: 0, count: 0 };
      current.amount += tx.amount;
      current.count += 1;
      map.set(tx.category, current);
    }
    const total = summary.expenses || 1;
    return Array.from(map.entries())
      .map(([category, info]) => ({
        category,
        amount: info.amount,
        count: info.count,
        percentage: (info.amount / total) * 100,
        color: getCategoryColor(category, 'expense'),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodTransactions, summary.expenses]);

  // Category slices (income)
  const incomeCategories = useMemo<CategorySlice[]>(() => {
    const map = new Map<string, { amount: number; count: number }>();
    for (const tx of periodTransactions) {
      if (tx.type !== 'income') continue;
      const current = map.get(tx.category) ?? { amount: 0, count: 0 };
      current.amount += tx.amount;
      current.count += 1;
      map.set(tx.category, current);
    }
    const total = summary.income || 1;
    return Array.from(map.entries())
      .map(([category, info]) => ({
        category,
        amount: info.amount,
        count: info.count,
        percentage: (info.amount / total) * 100,
        color: getCategoryColor(category, 'income'),
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [periodTransactions, summary.income]);

  // Monthly cash flow chart data (always up to last 6 active months from all transactions)
  const monthlyCashFlow = useMemo<MonthlyFlowPoint[]>(() => {
    const map = new Map<string, { income: number; expense: number }>();
    for (const tx of transactions) {
      const key = getMonthKey(tx.date);
      const current = map.get(key) ?? { income: 0, expense: 0 };
      if (tx.type === 'income') {
        current.income += tx.amount;
      } else {
        current.expense += tx.amount;
      }
      map.set(key, current);
    }
    return Array.from(map.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-6)
      .map(([monthKey, totals]) => ({
        monthKey,
        label: formatMonthShort(monthKey),
        income: totals.income,
        expense: totals.expense,
      }));
  }, [transactions]);

  // Sorted recent transactions for Overview
  const recentTransactions = useMemo(() => {
    return [...periodTransactions]
      .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt)
      .slice(0, 6);
  }, [periodTransactions]);

  // Filtered + sorted transactions for Transactions view
  const filteredTransactions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = periodTransactions.filter((tx) => {
      if (typeFilter !== 'all' && tx.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && tx.category !== categoryFilter) return false;
      if (q) {
        const hay = `${tx.description} ${tx.category} ${tx.date}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return list.sort((a, b) => {
      switch (sortOrder) {
        case 'oldest':
          return a.date.localeCompare(b.date) || a.createdAt - b.createdAt;
        case 'highest':
          return b.amount - a.amount;
        case 'lowest':
          return a.amount - b.amount;
        case 'newest':
        default:
          return b.date.localeCompare(a.date) || b.createdAt - a.createdAt;
      }
    });
  }, [periodTransactions, searchQuery, typeFilter, categoryFilter, sortOrder]);

  // Handlers
  const openAddModal = (initialType: TransactionType = 'expense') => {
    setEditingTx(null);
    setModalInitialType(initialType);
    setModalOpen(true);
  };

  const openEditModal = (tx: Transaction) => {
    setEditingTx(tx);
    setModalInitialType(tx.type);
    setModalOpen(true);
  };

  const handleSaveTransaction = (
    data: Omit<Transaction, 'id' | 'createdAt'>,
    existingId?: string
  ) => {
    if (existingId) {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === existingId ? { ...tx, ...data } : tx))
      );
    } else {
      const id =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `tx-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const next: Transaction = {
        ...data,
        id,
        createdAt: Date.now(),
      };
      setTransactions((prev) => [next, ...prev]);
    }
  };

  const handleDeleteTransaction = (target: Transaction) => {
    const index = transactions.findIndex((t) => t.id === target.id);
    if (index === -1) return;
    setTransactions((prev) => prev.filter((t) => t.id !== target.id));
    setUndoToast({ transaction: target, index });

    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setUndoToast(null);
      toastTimerRef.current = null;
    }, 5500);
  };

  const handleUndoDelete = () => {
    if (!undoToast) return;
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }
    const { transaction, index } = undoToast;
    setTransactions((prev) => {
      if (prev.some((t) => t.id === transaction.id)) return prev;
      const copy = [...prev];
      copy.splice(Math.min(index, copy.length), 0, transaction);
      return copy;
    });
    setUndoToast(null);
  };

  const handleClearAll = () => {
    setTransactions([]);
    setConfirmClearOpen(false);
    setUndoToast(null);
  };

  const handleRestoreSamples = () => {
    setTransactions(createStarterTransactions());
    setSelectedMonth('all');
    setSearchQuery('');
    setTypeFilter('all');
    setCategoryFilter('all');
  };

  const handleJumpToCategory = (category: string, type: TransactionType = 'expense') => {
    setTypeFilter(type);
    setCategoryFilter(category);
    setSearchQuery('');
    setActiveNav('transactions');
  };

  const navItems: { id: NavSection; label: string; icon: typeof LayoutDashboard }[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'transactions', label: 'Transactions', icon: ListOrdered },
    { id: 'categories', label: 'Categories', icon: PieChart },
  ];

  const pageTitle =
    activeNav === 'overview'
      ? 'Overview'
      : activeNav === 'transactions'
        ? 'Transactions'
        : 'Categories';

  const periodLabel =
    selectedMonth === 'all' ? 'All time' : formatMonthLabel(selectedMonth);

  return (
    <div className="min-h-screen flex bg-[#F7F8FA] dark:bg-[#0B1120] text-[#111827] dark:text-[#F1F5F9]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-60 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131B2E] sticky top-0 h-screen">
        <div className="h-16 px-6 flex items-center border-b border-slate-100 dark:border-slate-800">
          <a
            href="#overview"
            onClick={(e) => {
              e.preventDefault();
              setActiveNav('overview');
            }}
            className="inline-flex items-center gap-2.5 text-lg font-display font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            <Wallet className="w-5 h-5 text-[#0F766E] dark:text-[#14B8A6]" aria-hidden="true" />
            ClearLedger
          </a>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveNav(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#0F766E]/10 text-[#0F766E] dark:bg-[#14B8A6]/15 dark:text-[#2DD4BF]'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100/80 dark:hover:bg-slate-800/60'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Quiet Sidebar Utilities */}
        <div className="p-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="currency-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Currency
            </label>
            <select
              id="currency-select"
              value={prefs.currency}
              onChange={(e) =>
                setPrefs((prev) => ({ ...prev, currency: e.target.value as CurrencyCode }))
              }
              className="px-2 py-1 text-xs font-mono rounded-md bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#0F766E]"
            >
              {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                <option key={code} value={code}>
                  {CURRENCIES[code].label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setPrefs((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {prefs.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" aria-hidden="true" />
                  Light
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" aria-hidden="true" />
                  Dark
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => exportTransactionsCSV(transactions, prefs.currency)}
              disabled={transactions.length === 0}
              className="flex-1 inline-flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
              title="Export transactions as CSV"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Export
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className="flex-1 flex flex-col min-w-0 pb-20 lg:pb-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#131B2E]/95 backdrop-blur-sm">
          <div className="flex items-center gap-3 min-w-0">
            <span className="lg:hidden inline-flex items-center gap-2 font-display font-bold text-base text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0">
              <Wallet className="w-4 h-4 text-[#0F766E] dark:text-[#14B8A6]" aria-hidden="true" />
              ClearLedger
            </span>
            <h1 className="hidden lg:block text-lg font-display font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
              {pageTitle}
            </h1>
            <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
              /
            </span>
            <span className="hidden sm:inline text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {periodLabel}
            </span>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <select
              aria-label="Select month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="hidden sm:block px-3 py-2 text-xs font-medium rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            >
              <option value="all">All time</option>
              {availableMonths.map((monthKey) => (
                <option key={monthKey} value={monthKey}>
                  {formatMonthLabel(monthKey)}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() =>
                setPrefs((prev) => ({
                  ...prev,
                  theme: prev.theme === 'dark' ? 'light' : 'dark',
                }))
              }
              aria-label="Toggle theme"
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
            >
              {prefs.theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => openAddModal('expense')}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-medium rounded-lg bg-[#0F766E] hover:bg-[#0D625C] text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              Add Entry
            </button>
          </div>
        </header>

        {/* Main Content Container */}
        <main className="flex-1 w-full max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
          {/* Mobile Month Filter + Page Title */}
          <div className="flex sm:hidden items-center justify-between gap-3">
            <h1 className="text-xl font-display font-semibold text-slate-900 dark:text-slate-100">
              {pageTitle}
            </h1>
            <select
              aria-label="Select month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
            >
              <option value="all">All time</option>
              {availableMonths.map((monthKey) => (
                <option key={monthKey} value={monthKey}>
                  {formatMonthLabel(monthKey)}
                </option>
              ))}
            </select>
          </div>

          {/* KPI Summary Strip */}
          <section
            aria-label="Financial summary"
            className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"
          >
            <div className="bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Current balance
              </p>
              <p
                className={`mt-2 text-2xl font-mono tabular-nums font-semibold tracking-tight ${
                  summary.balance < 0
                    ? 'text-[#B91C1C] dark:text-[#F87171]'
                    : 'text-slate-900 dark:text-slate-100'
                }`}
              >
                {formatCurrency(summary.balance, prefs.currency)}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {periodLabel} · Net position
              </p>
            </div>

            <div className="bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total income
              </p>
              <p className="mt-2 text-2xl font-mono tabular-nums font-semibold tracking-tight text-[#15803D] dark:text-[#4ADE80]">
                +{formatCurrency(summary.income, prefs.currency)}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {summary.incomeCount} {summary.incomeCount === 1 ? 'entry' : 'entries'}
              </p>
            </div>

            <div className="bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Total expenses
              </p>
              <p className="mt-2 text-2xl font-mono tabular-nums font-semibold tracking-tight text-[#B91C1C] dark:text-[#F87171]">
                -{formatCurrency(summary.expenses, prefs.currency)}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {summary.expenseCount} {summary.expenseCount === 1 ? 'entry' : 'entries'}
              </p>
            </div>

            <div className="bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-5">
              <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Savings rate
              </p>
              <p className="mt-2 text-2xl font-mono tabular-nums font-semibold tracking-tight text-slate-900 dark:text-slate-100">
                {summary.income > 0 ? `${summary.savingsRate.toFixed(1)}%` : '0.0%'}
              </p>
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                {summary.income > 0
                  ? summary.balance >= 0
                    ? 'Income saved'
                    : 'Spending exceeds income'
                  : 'Add income to calculate'}
              </p>
            </div>
          </section>

          {/* OVERVIEW VIEW */}
          {activeNav === 'overview' && (
            <>
              {/* Quick Actions Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => openAddModal('expense')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131B2E] text-slate-800 dark:text-slate-200 hover:border-[#0F766E] hover:text-[#0F766E] dark:hover:text-[#2DD4BF] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Log Expense
                  </button>
                  <button
                    type="button"
                    onClick={() => openAddModal('income')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#131B2E] text-slate-800 dark:text-slate-200 hover:border-[#15803D] hover:text-[#15803D] dark:hover:text-[#4ADE80] transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                    Add Income
                  </button>
                </div>

                {transactions.length === 0 ? (
                  <button
                    type="button"
                    onClick={handleRestoreSamples}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                    Load sample data
                  </button>
                ) : (
                  <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400">
                    <span className="hidden sm:inline">Saved locally in your browser</span>
                    {!confirmClearOpen ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearOpen(true)}
                        className="hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors cursor-pointer"
                      >
                        Clear all data
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-2 text-slate-700 dark:text-slate-200">
                        Clear everything?
                        <button
                          type="button"
                          onClick={handleClearAll}
                          className="font-semibold text-[#B91C1C] dark:text-[#F87171] hover:underline cursor-pointer"
                        >
                          Yes, clear
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearOpen(false)}
                          className="text-slate-500 hover:underline cursor-pointer"
                        >
                          Cancel
                        </button>
                      </span>
                    )}
                  </div>
                )}
              </div>

              {/* Charts Row */}
              <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
                {/* Donut Chart */}
                <section className="xl:col-span-6 bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
                  <div className="flex items-baseline justify-between gap-4 mb-5">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Expenses by category
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Click a category to filter its transactions
                      </p>
                    </div>
                    {expenseCategories.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setActiveNav('categories')}
                        className="text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        View all
                      </button>
                    )}
                  </div>

                  {expenseCategories.length > 0 ? (
                    <div className="my-auto">
                      <CategoryDonutChart
                        slices={expenseCategories}
                        totalExpenses={summary.expenses}
                        currency={prefs.currency}
                        onSelectCategory={(cat) => handleJumpToCategory(cat, 'expense')}
                      />
                    </div>
                  ) : (
                    <div className="flex-1 min-h-[216px] flex flex-col items-center justify-center text-center px-4">
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        No expenses in this period yet.
                      </p>
                      <button
                        type="button"
                        onClick={() => openAddModal('expense')}
                        className="mt-3 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        Add an expense
                      </button>
                    </div>
                  )}
                </section>

                {/* Monthly Cash Flow Chart */}
                <section className="xl:col-span-6 bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col">
                  <div className="flex items-baseline justify-between gap-4 mb-5">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Monthly cash flow
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        Income versus expenses across recent months
                      </p>
                    </div>
                  </div>
                  <div className="mt-auto">
                    <CashFlowChart data={monthlyCashFlow} currency={prefs.currency} />
                  </div>
                </section>
              </div>

              {/* Recent Transactions */}
              <section className="bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-baseline justify-between gap-4 mb-3">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Recent transactions
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Latest activity for {periodLabel.toLowerCase()}
                    </p>
                  </div>
                  {periodTransactions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setActiveNav('transactions')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] dark:text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      All transactions
                      <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <TransactionList
                  transactions={recentTransactions}
                  currency={prefs.currency}
                  compact
                  onEdit={openEditModal}
                  onDelete={handleDeleteTransaction}
                  onAddNew={() => openAddModal('expense')}
                />
              </section>
            </>
          )}

          {/* TRANSACTIONS VIEW */}
          {activeNav === 'transactions' && (
            <section className="bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                    Transaction history
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Showing {filteredTransactions.length} of {periodTransactions.length}{' '}
                    {periodTransactions.length === 1 ? 'entry' : 'entries'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportTransactionsCSV(filteredTransactions, prefs.currency)}
                    disabled={filteredTransactions.length === 0}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Export CSV
                  </button>
                  {transactions.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen((v) => !v)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-[#B91C1C] hover:text-[#B91C1C] dark:hover:text-[#F87171] transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              {confirmClearOpen && (
                <div className="mb-5 p-3.5 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <span className="text-[#991B1B] dark:text-[#FCA5A5]">
                    Remove all {transactions.length} saved transactions from local storage?
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmClearOpen(false)}
                      className="px-3 py-1 text-xs font-medium rounded-md text-slate-700 dark:text-slate-200 hover:bg-white/70 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={handleClearAll}
                      className="px-3 py-1 text-xs font-medium rounded-md bg-[#B91C1C] hover:bg-[#991B1B] text-white cursor-pointer"
                    >
                      Delete all
                    </button>
                  </div>
                </div>
              )}

              <TransactionList
                transactions={filteredTransactions}
                currency={prefs.currency}
                showControls
                searchQuery={searchQuery}
                onSearchChange={setSearchQuery}
                typeFilter={typeFilter}
                onTypeFilterChange={setTypeFilter}
                categoryFilter={categoryFilter}
                onCategoryFilterChange={setCategoryFilter}
                sortOrder={sortOrder}
                onSortOrderChange={setSortOrder}
                onEdit={openEditModal}
                onDelete={handleDeleteTransaction}
                onAddNew={() => openAddModal('expense')}
                onResetFilters={() => {
                  setSearchQuery('');
                  setTypeFilter('all');
                  setCategoryFilter('all');
                }}
              />
            </section>
          )}

          {/* CATEGORIES VIEW */}
          {activeNav === 'categories' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Expense Breakdown */}
              <section className="lg:col-span-7 bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-baseline justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Expense categories
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Ranked breakdown of spending · {periodLabel}
                    </p>
                  </div>
                  <span className="text-sm font-mono tabular-nums font-semibold text-[#B91C1C] dark:text-[#F87171]">
                    -{formatCurrency(summary.expenses, prefs.currency)}
                  </span>
                </div>

                {expenseCategories.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No expense categories recorded for this period.
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddModal('expense')}
                      className="mt-3 px-4 py-2 text-xs font-medium rounded-lg bg-[#0F766E] hover:bg-[#0D625C] text-white cursor-pointer"
                    >
                      Add Expense
                    </button>
                  </div>
                ) : (
                  <div className="space-y-5">
                    {expenseCategories.map((slice) => (
                      <button
                        key={slice.category}
                        type="button"
                        onClick={() => handleJumpToCategory(slice.category, 'expense')}
                        className="w-full text-left group cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: slice.color }}
                              aria-hidden="true"
                            />
                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-[#0F766E] dark:group-hover:text-[#2DD4BF] transition-colors truncate">
                              {slice.category}
                            </span>
                            <span className="text-xs text-slate-400 dark:text-slate-500 shrink-0">
                              {slice.count} {slice.count === 1 ? 'item' : 'items'}
                            </span>
                          </div>
                          <div className="flex items-baseline gap-3 shrink-0 font-mono tabular-nums">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {slice.percentage.toFixed(1)}%
                            </span>
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 min-w-[80px] text-right">
                              {formatCurrency(slice.amount, prefs.currency)}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(2, slice.percentage)}%`,
                              backgroundColor: slice.color,
                            }}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Income Sources */}
              <section className="lg:col-span-5 bg-white dark:bg-[#131B2E] border border-slate-200 dark:border-slate-800 rounded-xl p-6">
                <div className="flex items-baseline justify-between gap-4 mb-6">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Income sources
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Inflows · {periodLabel}
                    </p>
                  </div>
                  <span className="text-sm font-mono tabular-nums font-semibold text-[#15803D] dark:text-[#4ADE80]">
                    +{formatCurrency(summary.income, prefs.currency)}
                  </span>
                </div>

                {incomeCategories.length === 0 ? (
                  <div className="py-10 text-center">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      No income entries recorded for this period.
                    </p>
                    <button
                      type="button"
                      onClick={() => openAddModal('income')}
                      className="mt-3 px-4 py-2 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                    >
                      Add Income
                    </button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {incomeCategories.map((slice) => (
                      <button
                        key={slice.category}
                        type="button"
                        onClick={() => handleJumpToCategory(slice.category, 'income')}
                        className="w-full text-left group cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-3 mb-2">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className="w-2.5 h-2.5 rounded-xs shrink-0"
                              style={{ backgroundColor: slice.color }}
                              aria-hidden="true"
                            />
                            <span className="text-sm font-medium text-slate-900 dark:text-slate-100 group-hover:text-[#15803D] dark:group-hover:text-[#4ADE80] transition-colors truncate">
                              {slice.category}
                            </span>
                          </div>
                          <div className="flex items-baseline gap-3 shrink-0 font-mono tabular-nums">
                            <span className="text-xs text-slate-500 dark:text-slate-400">
                              {slice.percentage.toFixed(0)}%
                            </span>
                            <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                              {formatCurrency(slice.amount, prefs.currency)}
                            </span>
                          </div>
                        </div>
                        <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-300"
                            style={{
                              width: `${Math.max(2, slice.percentage)}%`,
                              backgroundColor: slice.color,
                            }}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {/* Currency switcher on mobile/categories */}
                <div className="lg:hidden mt-8 pt-5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Display currency
                  </span>
                  <select
                    aria-label="Display currency"
                    value={prefs.currency}
                    onChange={(e) =>
                      setPrefs((prev) => ({
                        ...prev,
                        currency: e.target.value as CurrencyCode,
                      }))
                    }
                    className="px-2.5 py-1.5 text-xs font-mono rounded-md bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200"
                  >
                    {(Object.keys(CURRENCIES) as CurrencyCode[]).map((code) => (
                      <option key={code} value={code}>
                        {CURRENCIES[code].label}
                      </option>
                    ))}
                  </select>
                </div>
              </section>
            </div>
          )}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-15 bg-white/95 dark:bg-[#131B2E]/95 backdrop-blur-sm border-t border-slate-200 dark:border-slate-800 grid grid-cols-3"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className={`flex flex-col items-center justify-center gap-1 text-[11px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'text-[#0F766E] dark:text-[#2DD4BF]'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Add / Edit Transaction Modal */}
      <TransactionModal
        isOpen={modalOpen}
        initialType={modalInitialType}
        editingTransaction={editingTx}
        currency={prefs.currency}
        onClose={() => {
          setModalOpen(false);
          setEditingTx(null);
        }}
        onSave={handleSaveTransaction}
      />

      {/* Undo Delete Toast */}
      {undoToast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-lg text-sm animate-toast-in"
        >
          <span className="truncate max-w-[200px]">
            Deleted “{undoToast.transaction.description}”
          </span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="inline-flex items-center gap-1 font-semibold text-[#5EEAD4] dark:text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
          >
            <Undo2 className="w-3.5 h-3.5" aria-hidden="true" />
            Undo
          </button>
        </div>
      )}
    </div>
  );
}
