import { Link } from '@inertiajs/react';
import { ChevronRight, PieChart as PieIcon, Sparkles, Tag } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { CategoryDist } from '@/types';

export const PIE_PALETTE = [
    { fill: '#4f46e5', light: '#818cf8', glow: 'rgba(79, 70, 229, 0.4)' },
    { fill: '#0284c7', light: '#38bdf8', glow: 'rgba(2, 132, 199, 0.4)' },
    { fill: '#10b981', light: '#34d399', glow: 'rgba(16, 185, 129, 0.4)' },
    { fill: '#f59e0b', light: '#fbbf24', glow: 'rgba(245, 158, 11, 0.4)' },
    { fill: '#8b5cf6', light: '#a78bfa', glow: 'rgba(139, 92, 246, 0.4)' },
    { fill: '#ec4899', light: '#f472b6', glow: 'rgba(236, 72, 153, 0.4)' },
    { fill: '#06b6d4', light: '#22d3ee', glow: 'rgba(6, 182, 212, 0.4)' },
    { fill: '#f97316', light: '#fb923c', glow: 'rgba(249, 115, 22, 0.4)' },
];

type Props = {
    categoryDist: CategoryDist[];
    catalogUrl?: string;
    className?: string;
};

export function CollectionPieChart({ categoryDist, catalogUrl, className }: Props) {
    const chartId = useId().replace(/:/g, '');
    const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

    // Calculate total copies across categories
    const totalCopies = useMemo(
        () => categoryDist.reduce((acc, item) => acc + (item.count || 0), 0),
        [categoryDist],
    );

    // Calculate angles and SVG paths for each wedge
    const slices = useMemo(() => {
        if (!categoryDist.length) return [];

        const validTotal = totalCopies > 0 ? totalCopies : 1;
        let cumulativeAngle = -Math.PI / 2; // Start from 12 o'clock

        const cx = 100;
        const cy = 100;
        const outerR = 80;
        const innerR = 48; // Donut hole

        return categoryDist.map((item, index) => {
            const fraction = item.count > 0 ? item.count / validTotal : 0;
            // Angle span in radians
            const angleSpan = fraction * 2 * Math.PI;
            const startAngle = cumulativeAngle;
            // Tiny aesthetic gap between slices if multiple slices exist
            const gap = categoryDist.length > 1 ? 0.035 : 0;
            const effectiveStart = startAngle + gap / 2;
            const effectiveEnd = startAngle + angleSpan - gap / 2;

            cumulativeAngle += angleSpan;

            // Coordinates
            const x1 = cx + outerR * Math.cos(effectiveStart);
            const y1 = cy + outerR * Math.sin(effectiveStart);
            const x2 = cx + outerR * Math.cos(effectiveEnd);
            const y2 = cy + outerR * Math.sin(effectiveEnd);

            const x3 = cx + innerR * Math.cos(effectiveEnd);
            const y3 = cy + innerR * Math.sin(effectiveEnd);
            const x4 = cx + innerR * Math.cos(effectiveStart);
            const y4 = cy + innerR * Math.sin(effectiveStart);

            const largeArcFlag = angleSpan > Math.PI ? 1 : 0;

            const path = `
                M ${x1} ${y1}
                A ${outerR} ${outerR} 0 ${largeArcFlag} 1 ${x2} ${y2}
                L ${x3} ${y3}
                A ${innerR} ${innerR} 0 ${largeArcFlag} 0 ${x4} ${y4}
                Z
            `;

            // Center angle for explosion translate effect on hover
            const midAngle = startAngle + angleSpan / 2;
            const explodeDistance = 6;
            const dx = Math.cos(midAngle) * explodeDistance;
            const dy = Math.sin(midAngle) * explodeDistance;

            const colorObj = PIE_PALETTE[index % PIE_PALETTE.length];

            return {
                ...item,
                index,
                fraction,
                path,
                dx,
                dy,
                color: colorObj.fill,
                lightColor: colorObj.light,
                glow: colorObj.glow,
            };
        });
    }, [categoryDist, totalCopies]);

    const activeItem = hoveredIndex !== null ? slices[hoveredIndex] : null;

    return (
        <article
            className={cn(
                'relative flex h-full flex-col justify-between overflow-hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300',
                className,
            )}
        >
            {/* Header */}
            <div>
                <div className="flex items-center justify-between">
                    <div>
                        <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[#10182d]">
                            <Tag className="size-4 text-[#ff9700]" />
                            Collection Distribution
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">Volumes cataloged by subject domain</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-amber-700">
                        <PieIcon className="size-3" />
                        Interactive Donut
                    </span>
                </div>

                {/* Main Interactive Chart Area */}
                <div className="mt-5 flex flex-col items-center justify-center gap-5 sm:flex-row sm:items-center sm:gap-6">
                    {/* SVG Animated Pie / Donut */}
                    <div className="relative flex size-44 sm:size-48 shrink-0 items-center justify-center">
                        <svg
                            viewBox="0 0 200 200"
                            className="size-full overflow-visible transition-transform duration-300"
                        >
                            <defs>
                                {slices.map((slice) => (
                                    <linearGradient
                                        key={`grad-${chartId}-${slice.index}`}
                                        id={`grad-${chartId}-${slice.index}`}
                                        x1="0%"
                                        y1="0%"
                                        x2="100%"
                                        y2="100%"
                                    >
                                        <stop offset="0%" stopColor={slice.lightColor} />
                                        <stop offset="100%" stopColor={slice.color} />
                                    </linearGradient>
                                ))}
                                <filter id={`glow-${chartId}`} x="-20%" y="-20%" width="140%" height="140%">
                                    <feDropShadow dx="0" dy="4" stdDeviation="4" floodOpacity="0.35" />
                                </filter>
                            </defs>

                            {/* Background guide ring */}
                            <circle
                                cx="100"
                                cy="100"
                                r="64"
                                fill="none"
                                stroke="#f1f5f9"
                                strokeWidth="32"
                            />

                            {/* Pie Slices */}
                            <g className="pie-slices-group">
                                {slices.map((slice) => {
                                    const isHovered = hoveredIndex === slice.index;
                                    const hasAnyHover = hoveredIndex !== null;

                                    return (
                                        <path
                                            key={slice.category}
                                            d={slice.path}
                                            fill={`url(#grad-${chartId}-${slice.index})`}
                                            stroke="#ffffff"
                                            strokeWidth={isHovered ? 2.5 : 1.5}
                                            className="cursor-pointer transition-all duration-300 ease-out"
                                            style={{
                                                transform: isHovered
                                                    ? `translate(${slice.dx}px, ${slice.dy}px) scale(1.04)`
                                                    : 'translate(0px, 0px) scale(1)',
                                                transformOrigin: '100px 100px',
                                                opacity: hasAnyHover && !isHovered ? 0.4 : 1,
                                                filter: isHovered
                                                    ? `drop-shadow(0 6px 12px ${slice.glow})`
                                                    : undefined,
                                                animation: `pieWedgeIn 0.8s cubic-bezier(0.16, 1, 0.3, 1) forwards ${slice.index * 0.08}s`,
                                            }}
                                            onMouseEnter={() => setHoveredIndex(slice.index)}
                                            onMouseLeave={() => setHoveredIndex(null)}
                                        />
                                    );
                                })}
                            </g>
                        </svg>

                        {/* Donut Center Display */}
                        <div
                            className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center p-2 text-center transition-all duration-200"
                            style={{ transform: 'translateZ(0)' }}
                        >
                            {activeItem ? (
                                <div className="flex flex-col items-center justify-center animate-in fade-in zoom-in-90 duration-200 max-w-[110px] px-1">
                                    <span
                                        className="text-[10px] font-bold uppercase tracking-wider text-slate-500 line-clamp-2 leading-tight"
                                    >
                                        {activeItem.category}
                                    </span>
                                    <span
                                        className="mt-1 text-2xl font-extrabold leading-none tracking-tight transition-colors duration-200"
                                        style={{ color: activeItem.color }}
                                    >
                                        {activeItem.percent}%
                                    </span>
                                    <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                                        {activeItem.count} {activeItem.count === 1 ? 'copy' : 'copies'}
                                    </span>
                                </div>
                            ) : (
                                <div className="flex flex-col items-center justify-center animate-in fade-in zoom-in-90 duration-200">
                                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                                        Total
                                    </span>
                                    <span className="mt-0.5 text-2xl font-extrabold leading-none tracking-tight text-[#10182d]">
                                        {totalCopies}
                                    </span>
                                    <span className="mt-0.5 text-[10px] font-medium text-slate-400">
                                        Volumes
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Animated Interactive Legend */}
                    <div className="flex-1 w-full min-w-0">
                        <ul className="space-y-1.5">
                            {slices.map((slice) => {
                                const isHovered = hoveredIndex === slice.index;
                                const hasAnyHover = hoveredIndex !== null;

                                return (
                                    <li
                                        key={slice.category}
                                        onMouseEnter={() => setHoveredIndex(slice.index)}
                                        onMouseLeave={() => setHoveredIndex(null)}
                                        className={cn(
                                            'group flex items-center justify-between gap-2.5 rounded-xl px-2.5 py-1.5 text-xs transition-all duration-200 cursor-pointer',
                                            isHovered
                                                ? 'bg-slate-100/90 shadow-xs translate-x-0.5'
                                                : hasAnyHover
                                                ? 'opacity-40'
                                                : 'hover:bg-slate-50',
                                        )}
                                    >
                                        {/* Color Indicator & Full Category Name */}
                                        <div className="flex items-center gap-2 min-w-0 flex-1">
                                            <span
                                                className={cn(
                                                    'size-2.5 rounded-full transition-transform duration-200 shadow-xs shrink-0',
                                                    isHovered && 'scale-125 ring-2 ring-white',
                                                )}
                                                style={{ backgroundColor: slice.color }}
                                            />
                                            <span
                                                className={cn(
                                                    'truncate font-medium text-slate-700 transition-colors',
                                                    isHovered && 'font-bold text-[#10182d]',
                                                )}
                                            >
                                                {slice.category}
                                            </span>
                                        </div>

                                        {/* Count & Percentage Pill */}
                                        <div className="flex items-center gap-2 shrink-0">
                                            <span className="text-[11px] text-slate-400 font-medium">
                                                {slice.count} {slice.count === 1 ? 'copy' : 'copies'}
                                            </span>
                                            <span
                                                className={cn(
                                                    'w-11 text-center rounded-md py-0.5 font-mono text-[11px] font-bold text-slate-700 transition-all',
                                                    isHovered
                                                        ? 'text-white shadow-xs'
                                                        : 'bg-slate-100/80 text-slate-600',
                                                )}
                                                style={{
                                                    backgroundColor: isHovered ? slice.color : undefined,
                                                }}
                                            >
                                                {slice.percent}%
                                            </span>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </div>
            </div>

            {/* Footer Summary - Clean Flexbox without float collision */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
                <span>
                    Classification: <strong className="font-semibold text-slate-700">{categoryDist.length} subject domains</strong> cataloged
                </span>
                {catalogUrl && (
                    <Link
                        href={catalogUrl}
                        className="inline-flex items-center gap-1 font-semibold text-amber-600 hover:text-amber-700 hover:underline"
                    >
                        Explore Catalog <ChevronRight className="size-3.5" />
                    </Link>
                )}
            </div>

            {/* Inline CSS Animation for slice entry */}
            <style>{`
                @keyframes pieWedgeIn {
                    0% {
                        opacity: 0;
                        transform: scale(0.65) rotate(-35deg);
                    }
                    100% {
                        opacity: 1;
                        transform: scale(1) rotate(0deg);
                    }
                }
            `}</style>
        </article>
    );
}
