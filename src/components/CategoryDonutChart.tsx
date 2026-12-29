import { useState } from 'react';
import { CurrencyCode, getCategoryColor } from '../types';
import { formatCurrency } from '../utils/storage';

export interface CategorySlice {
  category: string;
  amount: number;
  count: number;
  percentage: number;
  color: string;
}

interface CategoryDonutChartProps {
  slices: CategorySlice[];
  totalExpenses: number;
  currency: CurrencyCode;
  onSelectCategory?: (category: string) => void;
}

export function CategoryDonutChart({
  slices,
  totalExpenses,
  currency,
  onSelectCategory,
}: CategoryDonutChartProps) {
  const [hoveredCategory, setHoveredCategory] = useState<string | null>(null);

  const size = 216;
  const strokeWidth = 26;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const activeSlice = hoveredCategory
    ? slices.find((s) => s.category === hoveredCategory) ?? null
    : null;

  let cumulativeOffset = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-6">
      {/* SVG Donut */}
      <div className="relative shrink-0" style={{ width: size, height: size }}>
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="-rotate-90"
          role="img"
          aria-label="Expenses by category donut chart"
        >
          {/* Base track */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            className="stroke-slate-100 dark:stroke-slate-800"
            strokeWidth={strokeWidth}
          />
          {slices.map((slice) => {
            const segmentLength = (slice.percentage / 100) * circumference;
            const gap = slices.length > 1 ? 2 : 0;
            const drawLength = Math.max(0, segmentLength - gap);
            const dashOffset = -cumulativeOffset;
            cumulativeOffset += segmentLength;

            const isHovered = hoveredCategory === slice.category;
            const isDimmed = hoveredCategory !== null && !isHovered;

            return (
              <circle
                key={slice.category}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color || getCategoryColor(slice.category, 'expense')}
                strokeWidth={isHovered ? strokeWidth + 4 : strokeWidth}
                strokeDasharray={`${drawLength} ${circumference}`}
                strokeDashoffset={dashOffset}
                strokeLinecap="butt"
                className="cursor-pointer transition-all duration-150"
                style={{ opacity: isDimmed ? 0.35 : 1 }}
                onMouseEnter={() => setHoveredCategory(slice.category)}
                onMouseLeave={() => setHoveredCategory(null)}
                onClick={() => onSelectCategory?.(slice.category)}
              />
            );
          })}
        </svg>

        {/* Central readout */}
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-6">
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 truncate max-w-[130px]">
            {activeSlice ? activeSlice.category : 'Total spent'}
          </span>
          <span className="mt-0.5 text-lg font-semibold font-mono tabular-nums text-slate-900 dark:text-slate-100 leading-tight">
            {formatCurrency(activeSlice ? activeSlice.amount : totalExpenses, currency)}
          </span>
          {activeSlice && (
            <span className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
              {activeSlice.percentage.toFixed(1)}%
            </span>
          )}
        </div>
      </div>

      {/* Clean Interactive Legend */}
      <div className="w-full flex-1 space-y-2.5 min-w-0">
        {slices.slice(0, 6).map((slice) => {
          const isHovered = hoveredCategory === slice.category;
          return (
            <button
              key={slice.category}
              type="button"
              onMouseEnter={() => setHoveredCategory(slice.category)}
              onMouseLeave={() => setHoveredCategory(null)}
              onClick={() => onSelectCategory?.(slice.category)}
              className={`w-full flex items-center justify-between gap-3 py-1 px-2 -mx-2 rounded-md text-left transition-colors cursor-pointer ${
                isHovered
                  ? 'bg-slate-100 dark:bg-slate-800/70'
                  : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden="true"
                />
                <span className="text-sm text-slate-700 dark:text-slate-200 truncate">
                  {slice.category}
                </span>
              </div>
              <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-xs">
                <span className="text-slate-500 dark:text-slate-400 w-10 text-right">
                  {slice.percentage.toFixed(0)}%
                </span>
                <span className="font-medium text-slate-900 dark:text-slate-100 min-w-[72px] text-right">
                  {formatCurrency(slice.amount, currency)}
                </span>
              </div>
            </button>
          );
        })}
        {slices.length > 6 && (
          <p className="text-xs text-slate-500 dark:text-slate-400 pt-1">
            + {slices.length - 6} more {slices.length - 6 === 1 ? 'category' : 'categories'} in Categories view
          </p>
        )}
      </div>
    </div>
  );
}
