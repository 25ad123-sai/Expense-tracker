import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { CurrencyCode, ThemeMode } from '../types';
import type {
  CategoryBreakdownItem,
  DailySpendItem,
  MonthlyBarItem,
} from '../utils/analytics';
import { formatCompactCurrency, formatCurrency, formatMonthLabel } from '../utils/format';

interface ChartsProps {
  categoryBreakdown: CategoryBreakdownItem[];
  last6Months: MonthlyBarItem[];
  dailySpending: DailySpendItem[];
  currency: CurrencyCode;
  theme: ThemeMode;
  selectedMonth: string;
}

export function Charts({
  categoryBreakdown,
  last6Months,
  dailySpending,
  currency,
  theme,
  selectedMonth,
}: ChartsProps) {
  const isDark = theme === 'dark';
  const gridColor = isDark ? '#1E293B' : '#E2E8F0';
  const axisColor = isDark ? '#94A3B8' : '#64748B';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0F172A' : '#FFFFFF',
    borderColor: isDark ? '#334155' : '#E2E8F0',
    borderRadius: '12px',
    color: isDark ? '#F1F5F9' : '#0F172A',
    fontSize: '12px',
    boxShadow: '0 10px 25px -5px rgba(15, 23, 42, 0.12)',
  };

  const totalCategorySpend = categoryBreakdown.reduce((sum, item) => sum + item.amount, 0);
  const hasMonthlyData = last6Months.some((m) => m.spent > 0);
  const hasDailyData = dailySpending.some((d) => d.amount > 0);

  return (
    <section aria-label="Spending charts" className="grid grid-cols-1 gap-6 xl:grid-cols-12">
      {/* Donut chart: Spending by category */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 xl:col-span-5">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Spending by category
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              {formatMonthLabel(selectedMonth)}
            </p>
          </div>
          {totalCategorySpend > 0 && (
            <span className="font-mono text-sm font-medium text-slate-700 tabular-nums dark:text-slate-300">
              {formatCurrency(totalCategorySpend, currency)}
            </span>
          )}
        </div>

        {categoryBreakdown.length === 0 ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No category spending yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Expenses recorded for {formatMonthLabel(selectedMonth)} will appear here.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-12">
            <div className="h-56 w-full sm:col-span-6" data-testid="category-donut-chart">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryBreakdown}
                    dataKey="amount"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={56}
                    outerRadius={84}
                    paddingAngle={2}
                    stroke={isDark ? '#0F172A' : '#FFFFFF'}
                    strokeWidth={2}
                  >
                    {categoryBreakdown.map((entry) => (
                      <Cell key={entry.categoryId} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: isDark ? '#F1F5F9' : '#0F172A' }}
                    formatter={(value: unknown) => [formatCurrency(Number(value), currency), 'Spent']}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <ul className="space-y-2.5 sm:col-span-6">
              {categoryBreakdown.slice(0, 6).map((item) => (
                <li
                  key={item.categoryId}
                  className="flex items-center justify-between gap-2 text-sm"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-slate-700 dark:text-slate-300">
                      {item.name}
                    </span>
                  </div>
                  <div className="flex shrink-0 items-baseline gap-2 font-mono text-xs tabular-nums">
                    <span className="font-medium text-slate-900 dark:text-slate-100">
                      {formatCurrency(item.amount, currency, { showDecimals: false })}
                    </span>
                    <span className="w-10 text-right text-slate-500 dark:text-slate-400">
                      {item.percentage.toFixed(0)}%
                    </span>
                  </div>
                </li>
              ))}
              {categoryBreakdown.length > 6 && (
                <li className="pt-1 text-xs text-slate-500 dark:text-slate-400">
                  +{categoryBreakdown.length - 6} more categories
                </li>
              )}
            </ul>
          </div>
        )}
      </div>

      {/* Bar chart: Last 6 months of spending */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 xl:col-span-7">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Last 6 months of spending
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Monthly expense comparison ending {formatMonthLabel(selectedMonth)}
            </p>
          </div>
        </div>

        {!hasMonthlyData ? (
          <div className="flex h-64 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No monthly history yet
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Add expenses across months to compare spending trends.
            </p>
          </div>
        ) : (
          <div className="h-64 w-full" data-testid="six-month-bar-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={last6Months} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactCurrency(v, currency)}
                />
                <Tooltip
                  cursor={{ fill: isDark ? 'rgba(148, 163, 184, 0.08)' : 'rgba(15, 23, 42, 0.04)' }}
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? '#F1F5F9' : '#0F172A' }}
                  formatter={(value: unknown) => [formatCurrency(Number(value), currency), 'Spent']}
                />
                <Bar
                  dataKey="spent"
                  radius={[6, 6, 0, 0]}
                  maxBarSize={44}
                >
                  {last6Months.map((entry) => (
                    <Cell
                      key={entry.monthKey}
                      fill={
                        entry.monthKey === selectedMonth
                          ? isDark
                            ? '#14B8A6'
                            : '#0F766E'
                          : isDark
                            ? '#334155'
                            : '#CBD5E1'
                      }
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>

      {/* Line chart: Daily spending in current month */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800 dark:bg-slate-900 xl:col-span-12">
        <div className="mb-4 flex items-baseline justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Daily spending
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Day-by-day outflow throughout {formatMonthLabel(selectedMonth)}
            </p>
          </div>
        </div>

        {!hasDailyData ? (
          <div className="flex h-56 flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 px-4 text-center dark:border-slate-800">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
              No daily expenses in {formatMonthLabel(selectedMonth)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Daily spending spikes and quiet days will plot here once you log entries.
            </p>
          </div>
        ) : (
          <div className="h-56 w-full" data-testid="daily-line-chart">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailySpending} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis
                  dataKey="label"
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  interval={2}
                />
                <YAxis
                  tick={{ fill: axisColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v: number) => formatCompactCurrency(v, currency)}
                />
                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: isDark ? '#F1F5F9' : '#0F172A' }}
                  labelFormatter={(label) => `Day ${label} · ${formatMonthLabel(selectedMonth)}`}
                  formatter={(value: unknown) => [formatCurrency(Number(value), currency), 'Spent']}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke={isDark ? '#2DD4BF' : '#0F766E'}
                  strokeWidth={2.25}
                  dot={{ r: 2.5, fill: isDark ? '#2DD4BF' : '#0F766E', strokeWidth: 0 }}
                  activeDot={{ r: 5, fill: isDark ? '#5EEAD4' : '#0F766E' }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </section>
  );
}
