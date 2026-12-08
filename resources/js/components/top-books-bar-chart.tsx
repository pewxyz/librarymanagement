import { Link } from '@inertiajs/react';
import { Award, BookOpen, ChevronRight, TrendingUp } from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { Book } from '@/types';

type Props = {
    books: Book[];
    catalogUrl?: string;
    className?: string;
};

export function TopBooksBarChart({ books, catalogUrl = '/books', className }: Props) {
    const [hoveredId, setHoveredId] = useState<string | null>(null);

    // Sort by borrowed count descending and take top 5
    const topBooks = useMemo(() => {
        return [...books]
            .sort((a, b) => (b.borrowed_count ?? 0) - (a.borrowed_count ?? 0))
            .slice(0, 5);
    }, [books]);

    const maxBorrowCount = useMemo(() => {
        const top = topBooks[0]?.borrowed_count ?? 0;
        return Math.max(top, 1);
    }, [topBooks]);

    const totalCheckouts = useMemo(() => {
        return topBooks.reduce((sum, b) => sum + (b.borrowed_count ?? 0), 0);
    }, [topBooks]);

    return (
        <article
            className={cn(
                'relative flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300',
                className,
            )}
        >
            {/* Header */}
            <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[#10182d]">
                            <Award className="size-4 text-[#ff9700]" />
                            Top Circulating Titles (Checkout Volume)
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Highest circulation books and inventory availability
                        </p>
                    </div>
                    <span className="rounded-full bg-amber-50 border border-amber-200/70 px-2.5 py-0.5 text-[10px] font-semibold text-amber-800">
                        Top {topBooks.length} Titles
                    </span>
                </div>

                {/* Horizontal Bar Chart List */}
                <div className="mt-5 space-y-3.5">
                    {topBooks.map((book, index) => {
                        const isHovered = hoveredId === book.id;
                        const count = book.borrowed_count ?? 0;
                        const barWidth = Math.min(100, Math.max(8, Math.round((count / maxBorrowCount) * 100)));
                        const shareOfTop = totalCheckouts > 0 ? Math.round((count / totalCheckouts) * 100) : 0;

                        return (
                            <div
                                key={book.id}
                                onMouseEnter={() => setHoveredId(book.id)}
                                onMouseLeave={() => setHoveredId(null)}
                                className={cn(
                                    'group rounded-xl p-2.5 transition-all duration-200 cursor-pointer border border-transparent',
                                    isHovered
                                        ? 'bg-slate-50/90 border-slate-200/80 shadow-xs translate-x-0.5'
                                        : 'hover:bg-slate-50/60',
                                )}
                            >
                                {/* Row Header */}
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                        <span
                                            className={cn(
                                                'flex size-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px] font-bold transition-colors',
                                                index === 0
                                                    ? 'bg-amber-400 text-slate-900 font-extrabold shadow-xs'
                                                    : index === 1
                                                    ? 'bg-slate-200 text-slate-800'
                                                    : index === 2
                                                    ? 'bg-amber-100 text-amber-800'
                                                    : 'bg-slate-100 text-slate-500',
                                            )}
                                        >
                                            {index + 1}
                                        </span>
                                        <span
                                            className={cn(
                                                'truncate font-semibold transition-colors',
                                                isHovered ? 'text-[#ff9700]' : 'text-[#10182d]',
                                            )}
                                            title={book.title}
                                        >
                                            {book.title}
                                        </span>
                                        <span className="hidden sm:inline text-[11px] text-slate-400 truncate">
                                            by {book.author}
                                        </span>
                                    </div>

                                    {/* Availability & Count Badges */}
                                    <div className="flex items-center gap-2 shrink-0">
                                        <span
                                            className={cn(
                                                'rounded-full px-2 py-0.5 text-[10px] font-semibold',
                                                book.qty > 0
                                                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/60'
                                                    : 'bg-rose-50 text-rose-700 border border-rose-200/60',
                                            )}
                                        >
                                            {book.qty > 0 ? `${book.qty} in stock` : 'Out of stock'}
                                        </span>
                                        <span className="rounded bg-[#10182d] px-2 py-0.5 font-mono text-[11px] font-bold text-white shadow-xs">
                                            {count} {count === 1 ? 'loan' : 'loans'}
                                        </span>
                                    </div>
                                </div>

                                {/* Horizontal Proportional Progress Bar */}
                                <div className="mt-2 flex items-center gap-2">
                                    <div className="relative h-2.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                                        <div
                                            className={cn(
                                                'h-full rounded-full transition-all duration-500 ease-out',
                                                index === 0
                                                    ? 'bg-gradient-to-r from-amber-500 to-amber-400'
                                                    : 'bg-gradient-to-r from-[#10182d] via-slate-700 to-slate-600',
                                                isHovered && 'brightness-110 shadow-xs',
                                            )}
                                            style={{ width: `${barWidth}%` }}
                                        />
                                    </div>
                                    <span className="w-9 text-right font-mono text-[10px] font-medium text-slate-400">
                                        {shareOfTop}%
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Footer with Catalog Link */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
                <span>
                    Cumulative circulation: <strong className="font-semibold text-slate-700">{totalCheckouts} borrowings</strong>
                </span>
                {catalogUrl && (
                    <Link
                        href={catalogUrl}
                        className="inline-flex items-center gap-1 font-semibold text-amber-600 hover:text-amber-700 hover:underline"
                    >
                        Browse Complete Catalog <ChevronRight className="size-3.5" />
                    </Link>
                )}
            </div>
        </article>
    );
}
