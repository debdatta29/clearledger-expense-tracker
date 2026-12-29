import { useState } from 'react';
import { CurrencyCode, CURRENCIES } from '../types';
import { formatCurrency } from '../utils/storage';

export interface MonthlyFlowPoint {
  monthKey: string;
  label: string;
  income: number;
  expense: number;
}

interface CashFlowChartProps {
  data: MonthlyFlowPoint[];
  currency: CurrencyCode;
}

export function CashFlowChart({ data, currency }: CashFlowChartProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  if (data.length === 0) {
    return (
      <div className="h-[220px] flex items-center justify-center text-sm text-slate-500 dark:text-slate-400">
        Add transactions to visualize your monthly cash flow.
      </div>
    );
  }

  const maxVal = Math.max(
    100,
    ...data.flatMap((d) => [d.income, d.expense])
  );
  // Round nice ceiling
  const magnitude = Math.pow(10, Math.floor(Math.log10(maxVal)));
  const niceMax = Math.ceil(maxVal / (magnitude / 2)) * (magnitude / 2);

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => niceMax * ratio);

  const symbol = CURRENCIES[currency].symbol;

  const formatCompact = (val: number) => {
    if (currency === 'INR') {
      if (val >= 10000000) {
        const cr = val / 10000000;
        return `${symbol}${cr % 1 === 0 ? cr.toFixed(0) : cr.toFixed(1)}Cr`;
      }
      if (val >= 100000) {
        const l = val / 100000;
        return `${symbol}${l % 1 === 0 ? l.toFixed(0) : l.toFixed(1)}L`;
      }
    }
    if (val >= 1000) {
      const k = val / 1000;
      return `${symbol}${k % 1 === 0 ? k.toFixed(0) : k.toFixed(1)}k`;
    }
    return `${symbol}${Math.round(val)}`;
  };

  const activePoint = hoveredIdx !== null ? data[hoveredIdx] : null;

  return (
    <div className="flex flex-col">
      {/* Legend + dynamic hover summary */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 min-h-[22px]">
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#0F766E]" aria-hidden="true" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-slate-300 dark:bg-slate-600" aria-hidden="true" />
            Expenses
          </span>
        </div>
        {activePoint ? (
          <div className="flex items-center gap-3 text-xs font-mono tabular-nums text-slate-700 dark:text-slate-200">
            <span className="font-sans font-medium">{activePoint.label}</span>
            <span className="text-[#15803D] dark:text-[#4ADE80]">
              +{formatCurrency(activePoint.income, currency)}
            </span>
            <span className="text-[#B91C1C] dark:text-[#F87171]">
              -{formatCurrency(activePoint.expense, currency)}
            </span>
          </div>
        ) : (
          <span className="text-xs text-slate-400 dark:text-slate-500">
            Hover a month to compare
          </span>
        )}
      </div>

      {/* Responsive CSS-aligned Bar Chart */}
      <div className="relative h-[196px] flex">
        {/* Y-Axis Labels */}
        <div className="flex flex-col justify-between pr-3 pb-6 text-[11px] font-mono tabular-nums text-slate-400 dark:text-slate-500 select-none shrink-0 text-right w-14">
          {[...ticks].reverse().map((t) => (
            <span key={t} className="leading-none">
              {formatCompact(t)}
            </span>
          ))}
        </div>

        {/* Plot Area */}
        <div className="relative flex-1 flex flex-col">
          {/* Horizontal grid lines */}
          <div className="absolute inset-x-0 top-0 bottom-6 flex flex-col justify-between pointer-events-none">
            {ticks.map((t) => (
              <div
                key={t}
                className="w-full border-t border-slate-100 dark:border-slate-800/90"
              />
            ))}
          </div>

          {/* Bars */}
          <div className="relative z-10 flex-1 flex items-end justify-around gap-2 sm:gap-4 px-2">
            {data.map((point, idx) => {
              const incomePct = Math.max(
                point.income > 0 ? 3 : 0,
                (point.income / niceMax) * 100
              );
              const expensePct = Math.max(
                point.expense > 0 ? 3 : 0,
                (point.expense / niceMax) * 100
              );
              const isHovered = hoveredIdx === idx;

              return (
                <div
                  key={point.monthKey}
                  className="flex-1 max-w-[78px] h-full flex flex-col items-center justify-end cursor-pointer group"
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                >
                  <div className="w-full h-full flex items-end justify-center gap-1.5 sm:gap-2 px-1">
                    <div
                      className={`flex-1 max-w-[22px] rounded-t-sm transition-all duration-200 ${
                        isHovered
                          ? 'bg-[#0D9488]'
                          : 'bg-[#0F766E] dark:bg-[#14B8A6]'
                      }`}
                      style={{ height: `${incomePct}%` }}
                      title={`${point.label} income: ${formatCurrency(point.income, currency)}`}
                    />
                    <div
                      className={`flex-1 max-w-[22px] rounded-t-sm transition-all duration-200 ${
                        isHovered
                          ? 'bg-slate-400 dark:bg-slate-500'
                          : 'bg-slate-300 dark:bg-slate-600'
                      }`}
                      style={{ height: `${expensePct}%` }}
                      title={`${point.label} expenses: ${formatCurrency(point.expense, currency)}`}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* X-Axis labels */}
          <div className="h-6 flex items-center justify-around gap-2 sm:gap-4 px-2 pt-2">
            {data.map((point, idx) => (
              <span
                key={point.monthKey}
                className={`flex-1 max-w-[78px] text-center text-xs transition-colors ${
                  hoveredIdx === idx
                    ? 'font-semibold text-slate-900 dark:text-slate-100'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {point.label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
