import { Link } from '@inertiajs/react';
import {
    ArrowDownLeft,
    ArrowUpRight,
    Calendar,
    CheckCircle2,
    RotateCcw,
    TrendingUp,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { CirculationTrendDay } from '@/types';

type Props = {
    trendDays: CirculationTrendDay[];
    className?: string;
};

export function CirculationBarChart({ trendDays, className }: Props) {
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
    const [highlightSeries, setHighlightSeries] = useState<'all' | 'checkouts' | 'returns'>('all');

    // Aggregate statistics
    const { totalCheckouts, totalReturns, maxVal, yTicks, peakDay } = useMemo(() => {
        let checkoutsSum = 0;
        let returnsSum = 0;
        let highestDay = trendDays[0];
        let highestDayTotal = 0;

        let maxCount = 0;
        trendDays.forEach((d) => {
            checkoutsSum += d.checkouts;
            returnsSum += d.returns;
            const dayTotal = d.checkouts + d.returns;
            if (dayTotal > highestDayTotal) {
                highestDayTotal = dayTotal;
                highestDay = d;
            }
            if (d.checkouts > maxCount) maxCount = d.checkouts;
            if (d.returns > maxCount) maxCount = d.returns;
        });

        // Determine nice rounded upper bound for Y-axis (at least 6)
        let upper = Math.max(maxCount, 6);
        // Round up to nice even or multiple of 5
        if (upper <= 6) upper = 6;
        else if (upper <= 10) upper = 10;
        else if (upper <= 15) upper = 15;
        else if (upper <= 20) upper = 20;
        else upper = Math.ceil(upper / 5) * 5;

        const ticks = [
            upper,
            Math.round((upper * 2) / 3),
            Math.round(upper / 3),
            0,
        ];

        return {
            totalCheckouts: checkoutsSum,
            totalReturns: returnsSum,
            maxVal: upper,
            yTicks: ticks,
            peakDay: highestDayTotal > 0 ? highestDay : null,
        };
    }, [trendDays]);

    const activeDay = hoveredIndex !== null ? trendDays[hoveredIndex] : null;

    // Helper to format date display (e.g., 'Oct 21, 2026')
    const formatFullDate = (dayItem: CirculationTrendDay) => {
        if (!dayItem.date) return dayItem.day;
        try {
            const parsed = new Date(dayItem.date + 'T00:00:00');
            if (!isNaN(parsed.getTime())) {
                return parsed.toLocaleDateString('en-US', {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                });
            }
        } catch {
            // fallback
        }
        return `${dayItem.day} (${dayItem.date})`;
    };

    return (
        <article
            className={cn(
                'relative flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300',
                className,
            )}
        >
            {/* Header with Title and Quick Totals */}
            <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[#10182d]">
                            <TrendingUp className="size-4 text-[#ff9700]" />
                            Circulation &amp; Loan Activity (Past 7 Days)
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Daily checkouts issued vs. returns completed by circulation desk
                        </p>
                    </div>

                    {/* Quick Metric Pills */}
                    <div className="flex items-center gap-2">
                        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-slate-200/80 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                            <span className="size-2 rounded-full bg-[#10182d]" />
                            Loans: <strong className="text-slate-900">{totalCheckouts}</strong>
                        </span>
                        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-emerald-200/80 bg-emerald-50 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                            <span className="size-2 rounded-full bg-emerald-500" />
                            Returns: <strong className="text-emerald-900">{totalReturns}</strong>
                        </span>
                        <span className="rounded-lg bg-amber-50 border border-amber-200/70 px-2.5 py-1 text-[11px] font-semibold text-amber-800 shadow-xs">
                            7 Days
                        </span>
                    </div>
                </div>

                {/* Main Chart Area with Y-Axis and Interactive Bars */}
                <div className="relative mt-6">
                    {/* Floating Info Tooltip Banner */}
                    <div className="mb-2 flex min-h-[32px] items-center justify-between rounded-xl bg-slate-50/90 px-3 py-1.5 border border-slate-100 text-xs transition-all">
                        {activeDay ? (
                            <div className="flex flex-wrap items-center justify-between w-full gap-2 animate-in fade-in duration-150">
                                <div className="flex items-center gap-2 font-semibold text-[#10182d]">
                                    <Calendar className="size-3.5 text-[#ff9700]" />
                                    <span>{formatFullDate(activeDay)}</span>
                                    {peakDay?.day === activeDay.day && (
                                        <span className="rounded-md bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                                            Peak Activity
                                        </span>
                                    )}
                                </div>
                                <div className="flex items-center gap-3 font-medium">
                                    <span className="inline-flex items-center gap-1.5 text-slate-800">
                                        <span className="size-2 rounded-full bg-[#10182d]" />
                                        <span>Checkouts:</span>
                                        <strong className="font-bold text-slate-900">{activeDay.checkouts}</strong>
                                    </span>
                                    <span className="inline-flex items-center gap-1.5 text-emerald-700">
                                        <span className="size-2 rounded-full bg-emerald-500" />
                                        <span>Returns:</span>
                                        <strong className="font-bold text-emerald-800">{activeDay.returns}</strong>
                                    </span>
                                    <span className="text-[11px] text-slate-400">
                                        (Total: {activeDay.checkouts + activeDay.returns})
                                    </span>
                                </div>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between w-full text-slate-400 text-xs">
                                <span className="inline-flex items-center gap-1.5">
                                    <span className="size-1.5 rounded-full bg-slate-300 animate-pulse" />
                                    Hover or tap any bar to inspect daily checkouts and returns
                                </span>
                                {peakDay && (
                                    <span className="text-[11px] text-slate-500 hidden sm:inline">
                                        Peak Day: <strong className="text-slate-700">{peakDay.day}</strong> ({peakDay.checkouts + peakDay.returns} movements)
                                    </span>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Chart Container with Y-Axis */}
                    <div className="relative flex h-48 w-full items-end pt-5 pb-6">
                        {/* Y-Axis Gridlines & Labels */}
                        <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-6 pl-1 pr-1">
                            {yTicks.map((tick, i) => (
                                <div key={i} className="flex items-center w-full">
                                    <span className="w-5 text-right font-mono text-[10px] text-slate-400 shrink-0 select-none">
                                        {tick}
                                    </span>
                                    <div
                                        className={cn(
                                            'ml-2.5 flex-1 border-b',
                                            tick === 0
                                                ? 'border-slate-200'
                                                : 'border-slate-100 border-dashed',
                                        )}
                                    />
                                </div>
                            ))}
                        </div>

                        {/* Bars Container */}
                        <div className="relative ml-8 flex h-full flex-1 items-end justify-between gap-1 sm:gap-2">
                            {trendDays.map((item, index) => {
                                const isHovered = hoveredIndex === index;
                                const isPeak = peakDay?.day === item.day;

                                // Height calculation (0% if 0, scaled up to 100% of chart max)
                                const checkoutPct = item.checkouts > 0
                                    ? Math.min(100, Math.max(6, Math.round((item.checkouts / maxVal) * 100)))
                                    : 0;
                                const returnPct = item.returns > 0
                                    ? Math.min(100, Math.max(6, Math.round((item.returns / maxVal) * 100)))
                                    : 0;

                                return (
                                    <div
                                        key={index}
                                        onMouseEnter={() => setHoveredIndex(index)}
                                        onMouseLeave={() => setHoveredIndex(null)}
                                        className={cn(
                                            'group relative flex h-full flex-1 flex-col items-center justify-end rounded-xl transition-all duration-200 cursor-pointer px-0.5 sm:px-1',
                                            isHovered && 'bg-slate-50/90 shadow-xs ring-1 ring-slate-200/80',
                                        )}
                                    >
                                        {/* Value Badges Floating Directly Over Bars on Hover */}
                                        <div
                                            className={cn(
                                                'pointer-events-none absolute -top-5 flex items-center gap-1 transition-all duration-200',
                                                isHovered ? 'opacity-100 -translate-y-1' : 'opacity-0 translate-y-0',
                                            )}
                                        >
                                            <span className="rounded bg-[#10182d] px-1 py-0.2 font-mono text-[9px] font-bold text-white shadow-xs">
                                                {item.checkouts}
                                            </span>
                                            <span className="rounded bg-emerald-600 px-1 py-0.2 font-mono text-[9px] font-bold text-white shadow-xs">
                                                {item.returns}
                                            </span>
                                        </div>

                                        {/* Bar Pair (Loans vs Returns) */}
                                        <div className="flex h-full w-full items-end justify-center gap-1 sm:gap-1.5 pb-0.5">
                                            {/* Checkout Bar */}
                                            <div
                                                className="relative flex flex-col justify-end w-3 sm:w-4 transition-all duration-300"
                                                style={{ height: `${checkoutPct}%` }}
                                            >
                                                {item.checkouts > 0 ? (
                                                    <div
                                                        className={cn(
                                                            'w-full h-full rounded-t-md bg-gradient-to-t from-[#10182d] to-[#1e293b] shadow-xs transition-all duration-200',
                                                            highlightSeries === 'returns' && 'opacity-30',
                                                            isHovered && 'brightness-125 ring-1 ring-slate-400',
                                                        )}
                                                    />
                                                ) : (
                                                    // Zero Indicator baseline
                                                    <div className="w-full h-1 rounded-full bg-slate-200/80" />
                                                )}
                                            </div>

                                            {/* Return Bar */}
                                            <div
                                                className="relative flex flex-col justify-end w-3 sm:w-4 transition-all duration-300"
                                                style={{ height: `${returnPct}%` }}
                                            >
                                                {item.returns > 0 ? (
                                                    <div
                                                        className={cn(
                                                            'w-full h-full rounded-t-md bg-gradient-to-t from-emerald-500 to-emerald-400 shadow-xs transition-all duration-200',
                                                            highlightSeries === 'checkouts' && 'opacity-30',
                                                            isHovered && 'brightness-110 ring-1 ring-emerald-300',
                                                        )}
                                                    />
                                                ) : (
                                                    // Zero Indicator baseline
                                                    <div className="w-full h-1 rounded-full bg-slate-200/80" />
                                                )}
                                            </div>
                                        </div>

                                        {/* Day Label Below Bar */}
                                        <div className="mt-2 flex flex-col items-center">
                                            <span
                                                className={cn(
                                                    'text-[11px] font-semibold transition-colors duration-150',
                                                    isHovered
                                                        ? 'text-[#ff9700]'
                                                        : isPeak
                                                        ? 'text-slate-800'
                                                        : 'text-slate-500',
                                                )}
                                            >
                                                {item.day}
                                            </span>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </div>
            </div>

            {/* Interactive Footer Legend with Series Filter Hover */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                <div className="flex items-center gap-4">
                    <button
                        type="button"
                        onMouseEnter={() => setHighlightSeries('checkouts')}
                        onMouseLeave={() => setHighlightSeries('all')}
                        className={cn(
                            'inline-flex items-center gap-1.5 transition-all text-xs font-medium cursor-pointer',
                            highlightSeries === 'checkouts' ? 'text-slate-900 font-bold scale-105' : 'text-slate-600 hover:text-slate-900',
                        )}
                    >
                        <span className="size-2.5 rounded-full bg-[#10182d] shadow-xs" />
                        <span>Loans Issued (Checkouts)</span>
                    </button>
                    <button
                        type="button"
                        onMouseEnter={() => setHighlightSeries('returns')}
                        onMouseLeave={() => setHighlightSeries('all')}
                        className={cn(
                            'inline-flex items-center gap-1.5 transition-all text-xs font-medium cursor-pointer',
                            highlightSeries === 'returns' ? 'text-emerald-700 font-bold scale-105' : 'text-slate-600 hover:text-emerald-700',
                        )}
                    >
                        <span className="size-2.5 rounded-full bg-emerald-500 shadow-xs" />
                        <span>Returns Completed</span>
                    </button>
                </div>

                <Link
                    href="/loans"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff9700] hover:text-[#d97706] hover:underline"
                >
                    View All Circulation Desk Records →
                </Link>
            </div>
        </article>
    );
}
