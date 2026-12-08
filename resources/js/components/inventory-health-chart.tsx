import { Link } from '@inertiajs/react';
import {
    AlertCircle,
    Boxes,
    CheckCircle2,
    Database,
    Layers,
    RotateCcw,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { InventoryUtilization } from '@/types';

type Props = {
    inventoryUtilization?: InventoryUtilization;
    className?: string;
};

export function InventoryHealthChart({ inventoryUtilization, className }: Props) {
    const [hoveredMetric, setHoveredMetric] = useState<string | null>(null);

    const data = useMemo(() => {
        if (!inventoryUtilization) {
            return {
                totalTitles: 0,
                totalCopies: 0,
                availableCopies: 0,
                borrowedCopies: 0,
                outOfStockTitles: 0,
                utilizationRate: 0,
            };
        }
        return inventoryUtilization;
    }, [inventoryUtilization]);

    const totalStock = Math.max(data.totalCopies + data.borrowedCopies, 1);
    const availablePct = Math.round((data.availableCopies / totalStock) * 100);
    const borrowedPct = Math.round((data.borrowedCopies / totalStock) * 100);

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
                            <Boxes className="size-4 text-[#ff9700]" />
                            Catalog Asset &amp; Inventory Health
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Physical shelf density, circulation demand, and stock depletion
                        </p>
                    </div>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                        {data.totalTitles} Titles
                    </span>
                </div>

                {/* Primary Metric Highlights */}
                <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
                    <div
                        onMouseEnter={() => setHoveredMetric('available')}
                        onMouseLeave={() => setHoveredMetric(null)}
                        className={cn(
                            'rounded-xl border p-3 transition-all cursor-pointer',
                            hoveredMetric === 'available'
                                ? 'border-emerald-300 bg-emerald-50/60 shadow-xs'
                                : 'border-slate-100 bg-slate-50/50',
                        )}
                    >
                        <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                            Available On Shelf
                        </span>
                        <p className="mt-1 text-2xl font-black text-emerald-700">
                            {data.availableCopies}
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium text-emerald-600">
                            {availablePct}% of collection
                        </p>
                    </div>

                    <div
                        onMouseEnter={() => setHoveredMetric('borrowed')}
                        onMouseLeave={() => setHoveredMetric(null)}
                        className={cn(
                            'rounded-xl border p-3 transition-all cursor-pointer',
                            hoveredMetric === 'borrowed'
                                ? 'border-slate-400 bg-slate-100/80 shadow-xs'
                                : 'border-slate-100 bg-slate-50/50',
                        )}
                    >
                        <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                            In Circulation
                        </span>
                        <p className="mt-1 text-2xl font-black text-[#10182d]">
                            {data.borrowedCopies}
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium text-slate-500">
                            {borrowedPct}% active loans
                        </p>
                    </div>

                    <div
                        onMouseEnter={() => setHoveredMetric('depleted')}
                        onMouseLeave={() => setHoveredMetric(null)}
                        className={cn(
                            'col-span-2 sm:col-span-1 rounded-xl border p-3 transition-all cursor-pointer',
                            hoveredMetric === 'depleted'
                                ? 'border-rose-300 bg-rose-50/60 shadow-xs'
                                : 'border-slate-100 bg-slate-50/50',
                        )}
                    >
                        <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
                            Out of Stock
                        </span>
                        <p className="mt-1 text-2xl font-black text-rose-600">
                            {data.outOfStockTitles}
                        </p>
                        <p className="mt-0.5 text-[10px] font-medium text-rose-500">
                            Requires procurement
                        </p>
                    </div>
                </div>

                {/* Proportional Inventory Gauge */}
                <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-medium text-slate-600">
                        <span>Shelf Stock vs. Active Loans</span>
                        <span className="font-mono text-slate-400 text-[11px]">
                            {data.totalCopies} Total Registered Copies
                        </span>
                    </div>

                    <div className="flex h-3 w-full overflow-hidden rounded-full bg-slate-100 p-0.5">
                        <div
                            className="rounded-l-full bg-emerald-500 transition-all duration-500 shadow-xs"
                            style={{ width: `${availablePct}%` }}
                            title={`Available: ${data.availableCopies}`}
                        />
                        <div
                            className="bg-[#10182d] transition-all duration-500 shadow-xs"
                            style={{ width: `${borrowedPct}%` }}
                            title={`In Circulation: ${data.borrowedCopies}`}
                        />
                        {data.outOfStockTitles > 0 && (
                            <div
                                className="rounded-r-full bg-rose-500 transition-all duration-500"
                                style={{ width: '4%' }}
                                title="Out of Stock Titles"
                            />
                        )}
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                        <span className="inline-flex items-center gap-1.5">
                            <span className="size-2 rounded-full bg-emerald-500" /> Shelf Stock ({availablePct}%)
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                            <span className="size-2 rounded-full bg-[#10182d]" /> In Loan ({borrowedPct}%)
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-rose-600">
                            <span className="size-2 rounded-full bg-rose-500" /> Out of Stock ({data.outOfStockTitles})
                        </span>
                    </div>
                </div>
            </div>

            {/* Footer */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
                <span>
                    Overall Collection Health: <strong className="font-semibold text-emerald-700">{availablePct}% Ready to Loan</strong>
                </span>
                <Link
                    href="/books"
                    className="inline-flex items-center gap-1 font-semibold text-amber-600 hover:text-amber-700 hover:underline"
                >
                    Audit Inventory →
                </Link>
            </div>
        </article>
    );
}
