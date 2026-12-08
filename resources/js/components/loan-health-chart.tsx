import { Link } from '@inertiajs/react';
import {
    Activity,
    AlertTriangle,
    ArrowUpRight,
    CheckCircle2,
    Clock,
    RotateCcw,
    ShieldCheck,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { LoanHealthData } from '@/types';

type Props = {
    loanHealth?: LoanHealthData;
    className?: string;
};

export function LoanHealthChart({ loanHealth, className }: Props) {
    const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);

    const data = useMemo(() => {
        if (!loanHealth) {
            return {
                totalLoans: 0,
                returned: 0,
                active: 0,
                overdue: 0,
                onTimeRate: 100,
                totalFines: 0,
            };
        }
        return loanHealth;
    }, [loanHealth]);

    const total = Math.max(data.totalLoans, 1);
    const returnedPct = Math.round((data.returned / total) * 100);
    const activePct = Math.round((data.active / total) * 100);
    const overduePct = Math.round((data.overdue / total) * 100);

    // Circumference for semi-gauge or circular meter
    const radius = 38;
    const circumference = 2 * Math.PI * radius;
    const strokeDashoffset = circumference - (data.onTimeRate / 100) * circumference;

    return (
        <article
            className={cn(
                'relative flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300',
                className,
            )}
        >
            {/* Header */}
            <div>
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[#10182d]">
                            <Activity className="size-4 text-[#ff9700]" />
                            Circulation Health &amp; Compliance
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Fulfillment fidelity, return punctuality, and delinquency rate
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-800">
                        <ShieldCheck className="size-3 text-emerald-600" />
                        {data.onTimeRate}% Punctual
                    </span>
                </div>

                {/* Gauge and Status Breakdown */}
                <div className="mt-5 flex flex-col items-center justify-center gap-5 sm:flex-row sm:items-center">
                    {/* Circular Radial Gauge */}
                    <div className="relative flex size-36 shrink-0 items-center justify-center">
                        <svg className="size-full -rotate-90" viewBox="0 0 100 100">
                            {/* Track background */}
                            <circle
                                cx="50"
                                cy="50"
                                r={radius}
                                fill="none"
                                stroke="#f1f5f9"
                                strokeWidth="10"
                            />
                            {/* Animated Progress Ring */}
                            <circle
                                cx="50"
                                cy="50"
                                r={radius}
                                fill="none"
                                stroke="#10b981"
                                strokeWidth="10"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                                strokeLinecap="round"
                                className="transition-all duration-1000 ease-out"
                            />
                        </svg>

                        {/* Center Display */}
                        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                            <span className="text-2xl font-black leading-none text-[#10182d]">
                                {data.onTimeRate}%
                            </span>
                            <span className="mt-1 text-[9px] font-bold uppercase tracking-wider text-slate-400">
                                On-Time Rate
                            </span>
                        </div>
                    </div>

                    {/* Breakdown Indicators */}
                    <div className="flex-1 w-full space-y-2.5">
                        {/* Returned Slice */}
                        <div
                            onMouseEnter={() => setHoveredStatus('returned')}
                            onMouseLeave={() => setHoveredStatus(null)}
                            className={cn(
                                'flex items-center justify-between rounded-xl px-2.5 py-1.5 transition-all text-xs cursor-pointer',
                                hoveredStatus === 'returned' ? 'bg-emerald-50/80 shadow-xs' : 'hover:bg-slate-50',
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <span className="size-2.5 rounded-full bg-emerald-500 shadow-xs" />
                                <span className="font-medium text-slate-700">Returned Successfully</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-slate-400 font-mono text-[11px]">{data.returned}</span>
                                <span className="w-10 text-right font-mono text-[11px] font-bold text-emerald-700">
                                    {returnedPct}%
                                </span>
                            </div>
                        </div>

                        {/* Active Slice */}
                        <div
                            onMouseEnter={() => setHoveredStatus('active')}
                            onMouseLeave={() => setHoveredStatus(null)}
                            className={cn(
                                'flex items-center justify-between rounded-xl px-2.5 py-1.5 transition-all text-xs cursor-pointer',
                                hoveredStatus === 'active' ? 'bg-sky-50/80 shadow-xs' : 'hover:bg-slate-50',
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <span className="size-2.5 rounded-full bg-sky-500 shadow-xs" />
                                <span className="font-medium text-slate-700">Active Borrowings</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-slate-400 font-mono text-[11px]">{data.active}</span>
                                <span className="w-10 text-right font-mono text-[11px] font-bold text-sky-700">
                                    {activePct}%
                                </span>
                            </div>
                        </div>

                        {/* Overdue Slice */}
                        <div
                            onMouseEnter={() => setHoveredStatus('overdue')}
                            onMouseLeave={() => setHoveredStatus(null)}
                            className={cn(
                                'flex items-center justify-between rounded-xl px-2.5 py-1.5 transition-all text-xs cursor-pointer',
                                hoveredStatus === 'overdue' ? 'bg-rose-50/80 shadow-xs' : 'hover:bg-slate-50',
                            )}
                        >
                            <div className="flex items-center gap-2">
                                <span className="size-2.5 rounded-full bg-rose-500 shadow-xs" />
                                <span className="font-medium text-slate-700">Overdue Delinquent</span>
                            </div>
                            <div className="flex items-center gap-2">
                                <span className="text-slate-400 font-mono text-[11px]">{data.overdue}</span>
                                <span className="w-10 text-right font-mono text-[11px] font-bold text-rose-700">
                                    {overduePct}%
                                </span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Multi-Segment Proportion Bar */}
                <div className="mt-4">
                    <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                            className="bg-emerald-500 transition-all duration-500"
                            style={{ width: `${returnedPct}%` }}
                            title={`Returned: ${data.returned}`}
                        />
                        <div
                            className="bg-sky-500 transition-all duration-500"
                            style={{ width: `${activePct}%` }}
                            title={`Active: ${data.active}`}
                        />
                        <div
                            className="bg-rose-500 transition-all duration-500"
                            style={{ width: `${overduePct}%` }}
                            title={`Overdue: ${data.overdue}`}
                        />
                    </div>
                </div>
            </div>

            {/* Footer Summary */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
                <span>
                    Lifetime loans: <strong className="font-semibold text-slate-700">{data.totalLoans} processed</strong>
                </span>
                <Link
                    href="/loans"
                    className="inline-flex items-center gap-1 font-semibold text-amber-600 hover:text-amber-700 hover:underline"
                >
                    Circulation Slips →
                </Link>
            </div>
        </article>
    );
}
