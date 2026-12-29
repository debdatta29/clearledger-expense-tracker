import { ArrowDownLeft, ArrowUpRight, Pencil, Search, Trash2 } from 'lucide-react';
import {
  CurrencyCode,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  Transaction,
  TransactionType,
} from '../types';
import { formatCurrency, formatShortDate } from '../utils/storage';

export type SortOrder = 'newest' | 'oldest' | 'highest' | 'lowest';

interface TransactionListProps {
  transactions: Transaction[];
  currency: CurrencyCode;
  compact?: boolean;
  showControls?: boolean;
  searchQuery?: string;
  onSearchChange?: (q: string) => void;
  typeFilter?: 'all' | TransactionType;
  onTypeFilterChange?: (t: 'all' | TransactionType) => void;
  categoryFilter?: string;
  onCategoryFilterChange?: (c: string) => void;
  sortOrder?: SortOrder;
  onSortOrderChange?: (s: SortOrder) => void;
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => void;
  onAddNew: () => void;
  onResetFilters?: () => void;
}

export function TransactionList({
  transactions,
  currency,
  compact = false,
  showControls = false,
  searchQuery = '',
  onSearchChange,
  typeFilter = 'all',
  onTypeFilterChange,
  categoryFilter = 'all',
  onCategoryFilterChange,
  sortOrder = 'newest',
  onSortOrderChange,
  onEdit,
  onDelete,
  onAddNew,
  onResetFilters,
}: TransactionListProps) {
  const allCategories = Array.from(
    new Set([
      ...EXPENSE_CATEGORIES.map((c) => c.name),
      ...INCOME_CATEGORIES.map((c) => c.name),
    ])
  ).sort();

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || typeFilter !== 'all' || categoryFilter !== 'all';

  return (
    <div className="w-full">
      {showControls && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-5 border-b border-slate-100 dark:border-slate-800">
          {/* Search + Category + Sort */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 flex-1">
            <div className="relative flex-1 max-w-sm">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => onSearchChange?.(e.target.value)}
                placeholder="Search description or category..."
                className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
              />
            </div>

            <select
              aria-label="Filter by category"
              value={categoryFilter}
              onChange={(e) => onCategoryFilterChange?.(e.target.value)}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            >
              <option value="all">All categories</option>
              {allCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <select
              aria-label="Sort transactions"
              value={sortOrder}
              onChange={(e) => onSortOrderChange?.(e.target.value as SortOrder)}
              className="px-3 py-2 text-sm rounded-lg bg-slate-50 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-[#0F766E]/25 focus:border-[#0F766E]"
            >
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
              <option value="highest">Highest amount</option>
              <option value="lowest">Lowest amount</option>
            </select>
          </div>

          {/* Type segmented tabs */}
          <div className="inline-flex items-center p-1 rounded-lg bg-slate-100 dark:bg-slate-800/80 self-start lg:self-auto shrink-0">
            {(['all', 'expense', 'income'] as const).map((t) => {
              const active = typeFilter === t;
              const label = t === 'all' ? 'All' : t === 'expense' ? 'Expenses' : 'Income';
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => onTypeFilterChange?.(t)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-white dark:bg-[#131B2E] text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {transactions.length === 0 ? (
        <div className="py-12 px-4 text-center">
          <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
            {hasActiveFilters ? 'No matching transactions' : 'No transactions recorded yet'}
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
            {hasActiveFilters
              ? 'Try clearing your search or changing the active filters.'
              : 'Add your first income or expense entry to start tracking your balance.'}
          </p>
          <div className="mt-4 flex items-center justify-center gap-3">
            {hasActiveFilters && onResetFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="px-4 py-2 text-sm font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              >
                Reset filters
              </button>
            )}
            {!hasActiveFilters && (
              <button
                type="button"
                onClick={onAddNew}
                className="px-4 py-2 text-sm font-medium rounded-lg bg-[#0F766E] hover:bg-[#0D625C] text-white transition-colors cursor-pointer"
              >
                Log First Entry
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-medium text-slate-500 dark:text-slate-400">
                  <th className="py-3 pr-4">Description</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 pl-4 text-right">Amount</th>
                  <th className="py-3 pl-4 text-right w-20">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                {transactions.map((tx) => {
                  const isIncome = tx.type === 'income';
                  return (
                    <tr
                      key={tx.id}
                      className="group hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className={`${compact ? 'py-3' : 'py-3.5'} pr-4`}>
                        <div className="flex items-center gap-3 min-w-0">
                          <span
                            className={`inline-flex items-center justify-center w-7 h-7 rounded-md shrink-0 ${
                              isIncome
                                ? 'bg-[#15803D]/10 text-[#15803D] dark:bg-[#4ADE80]/15 dark:text-[#4ADE80]'
                                : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            }`}
                            aria-hidden="true"
                          >
                            {isIncome ? (
                              <ArrowDownLeft className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            )}
                          </span>
                          <span className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[260px]">
                            {tx.description}
                          </span>
                        </div>
                      </td>
                      <td className={`${compact ? 'py-3' : 'py-3.5'} px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap`}>
                        {tx.category}
                      </td>
                      <td className={`${compact ? 'py-3' : 'py-3.5'} px-4 text-slate-500 dark:text-slate-400 font-mono tabular-nums text-xs whitespace-nowrap`}>
                        {formatShortDate(tx.date)}
                      </td>
                      <td
                        className={`${compact ? 'py-3' : 'py-3.5'} pl-4 text-right font-mono tabular-nums font-medium whitespace-nowrap ${
                          isIncome
                            ? 'text-[#15803D] dark:text-[#4ADE80]'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {isIncome ? '+' : '-'}
                        {formatCurrency(tx.amount, currency)}
                      </td>
                      <td className={`${compact ? 'py-3' : 'py-3.5'} pl-4 text-right whitespace-nowrap`}>
                        <div className="inline-flex items-center justify-end gap-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            aria-label={`Edit ${tx.description}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDelete(tx)}
                            aria-label={`Delete ${tx.description}`}
                            className="p-1.5 rounded-md text-slate-400 hover:text-[#B91C1C] dark:hover:text-[#F87171] hover:bg-red-50 dark:hover:bg-red-950/40 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Card Rows */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
            {transactions.map((tx) => {
              const isIncome = tx.type === 'income';
              return (
                <div key={tx.id} className="py-3.5 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <span
                      className={`mt-0.5 inline-flex items-center justify-center w-8 h-8 rounded-md shrink-0 ${
                        isIncome
                          ? 'bg-[#15803D]/10 text-[#15803D] dark:bg-[#4ADE80]/15 dark:text-[#4ADE80]'
                          : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}
                      aria-hidden="true"
                    >
                      {isIncome ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                        {tx.description}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5 flex-wrap">
                        <span>{tx.category}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{formatShortDate(tx.date)}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    <span
                      className={`text-sm font-mono tabular-nums font-medium ${
                        isIncome
                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {isIncome ? '+' : '-'}
                      {formatCurrency(tx.amount, currency)}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => onEdit(tx)}
                        aria-label={`Edit ${tx.description}`}
                        className="p-2 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(tx)}
                        aria-label={`Delete ${tx.description}`}
                        className="p-2 rounded-md text-slate-400 hover:text-[#B91C1C] dark:hover:text-[#F87171] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
