import { Head, usePage } from '@inertiajs/react';
import { AlertCircle, BookCheck, BookOpen, CheckCircle2, Clock, History, Search, ShieldCheck, X } from 'lucide-react';
import { useMemo, useState } from 'react';

type Loan = {
    id: number;
    transaction_code: string;
    book: { id: string; title: string; image_url?: string | null };
    user?: { name: string } | null;
    borrowed_at: string;
    due_at: string;
    returned_at?: string | null;
    status: 'returned' | 'active' | 'overdue' | string;
    fine?: number;
    days_remaining?: number | null;
};

type Props = {
    books: Loan[];
};

export default function ReturnsHistoryIndex({ books }: Props) {
    const { auth } = usePage().props as any;
    const isAdmin = auth?.user?.role === 'admin';
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState<'all' | 'returned' | 'not_returned'>('all');

    // Counts
    const returnedCount = useMemo(() => books.filter((b) => b.status === 'returned' || Boolean(b.returned_at)).length, [books]);
    const notReturnedCount = useMemo(() => books.filter((b) => b.status !== 'returned' && !b.returned_at).length, [books]);

    const filtered = useMemo(() => {
        return books.filter((loan) => {
            const isReturned = loan.status === 'returned' || Boolean(loan.returned_at);

            // Filter by condition tab
            if (statusFilter === 'returned' && !isReturned) return false;
            if (statusFilter === 'not_returned' && isReturned) return false;

            // Filter by search query
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase();
            return (
                loan.book.title.toLowerCase().includes(q) ||
                loan.book.id.toLowerCase().includes(q) ||
                (loan.user?.name ?? '').toLowerCase().includes(q) ||
                loan.transaction_code.toLowerCase().includes(q)
            );
        });
    }, [books, searchQuery, statusFilter]);

    return (
        <>
            <Head title="Circulation History" />

            {/* Header section */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-8 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                                <History className="size-4" />
                            </span>
                            <h1 className="text-xl font-bold text-[#10182d]">Circulation History &amp; Records</h1>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">
                            {isAdmin
                                ? 'Master ledger of all student & patron book borrowing, return conditions, and circulation status'
                                : 'Complete history log of all your borrowed books, active loans, and completed returns'}
                        </p>
                    </div>
                </div>

                {/* Summary Metrics */}
                <div className="mt-5 grid gap-3 sm:grid-cols-3">
                    <Summary
                        label="Total History Records"
                        value={`${books.length} records`}
                        icon={<History className="size-4 text-slate-600" />}
                        badgeClass="bg-slate-100 text-slate-700"
                    />
                    <Summary
                        label="Returned (Checked In)"
                        value={`${returnedCount} volumes`}
                        icon={<CheckCircle2 className="size-4 text-emerald-600" />}
                        badgeClass="bg-emerald-100 text-emerald-700"
                    />
                    <Summary
                        label="Not Returned (Active)"
                        value={`${notReturnedCount} volumes`}
                        icon={<Clock className="size-4 text-amber-600" />}
                        badgeClass={notReturnedCount > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}
                    />
                </div>

                {/* Filter and Search controls */}
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-slate-100 pt-4">
                    {/* Status filter tabs */}
                    <div className="flex items-center gap-1.5 rounded-xl bg-slate-100 p-1 text-xs font-semibold">
                        <button
                            type="button"
                            onClick={() => setStatusFilter('all')}
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                                statusFilter === 'all'
                                    ? 'bg-white text-[#10182d] shadow-xs'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            <span>All History</span>
                            <span className="rounded-full bg-slate-200 px-1.5 py-0.2 text-[10px] text-slate-700">
                                {books.length}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('returned')}
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                                statusFilter === 'returned'
                                    ? 'bg-emerald-600 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            <BookCheck className="size-3.5" />
                            <span>Returned</span>
                            <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${statusFilter === 'returned' ? 'bg-emerald-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                                {returnedCount}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setStatusFilter('not_returned')}
                            className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 transition-all ${
                                statusFilter === 'not_returned'
                                    ? 'bg-amber-600 text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-900'
                            }`}
                        >
                            <Clock className="size-3.5" />
                            <span>Not Returned</span>
                            <span className={`rounded-full px-1.5 py-0.2 text-[10px] ${statusFilter === 'not_returned' ? 'bg-amber-700 text-white' : 'bg-slate-200 text-slate-700'}`}>
                                {notReturnedCount}
                            </span>
                        </button>
                    </div>

                    {/* Search bar */}
                    <div className="relative flex h-9 w-full max-w-sm items-center rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-400 focus-within:border-amber-400 focus-within:ring-1 focus-within:ring-amber-400 transition-all">
                        <Search className="mr-2 size-3.5 shrink-0" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by title, ID, borrower, slip..."
                            className="flex-1 bg-transparent text-slate-700 outline-none placeholder:text-slate-400"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                onClick={() => setSearchQuery('')}
                                className="ml-2 flex size-4 items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300 transition-colors"
                                aria-label="Clear search"
                            >
                                <X className="size-2.5" />
                            </button>
                        )}
                    </div>
                </div>

                {searchQuery.trim() && (
                    <p className="mt-3 text-xs text-slate-400">
                        Found <strong className="text-slate-600">{filtered.length}</strong> record{filtered.length !== 1 ? 's' : ''} matching{' '}
                        <strong className="text-amber-600">"{searchQuery}"</strong>
                    </p>
                )}
            </section>

            {/* History Table */}
            <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[860px] text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                            <tr>
                                <th className="px-5 py-3.5">Transaction Code</th>
                                <th className="px-5 py-3.5">Book Details</th>
                                <th className="px-5 py-3.5">Borrower</th>
                                <th className="px-5 py-3.5">Borrowed Date</th>
                                <th className="px-5 py-3.5">Due Date</th>
                                <th className="px-5 py-3.5">Returned Date</th>
                                <th className="px-5 py-3.5 text-center">Return Condition / Status</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={7} className="px-5 py-16 text-center">
                                        <div className="flex flex-col items-center gap-2 text-slate-400">
                                            <Search className="size-8 opacity-30" />
                                            <p className="font-medium">
                                                {searchQuery.trim()
                                                    ? `No circulation records matching "${searchQuery}"`
                                                    : statusFilter === 'not_returned'
                                                    ? 'No unreturned books found. All clear!'
                                                    : 'No circulation history records found.'}
                                            </p>
                                            {(searchQuery.trim() || statusFilter !== 'all') && (
                                                <button
                                                    type="button"
                                                    onClick={() => {
                                                        setSearchQuery('');
                                                        setStatusFilter('all');
                                                    }}
                                                    className="mt-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-600 hover:bg-amber-100 transition-colors"
                                                >
                                                    Reset filters
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ) : (
                                filtered.map((loan) => {
                                    const isReturned = loan.status === 'returned' || Boolean(loan.returned_at);
                                    const isOverdue = loan.status === 'overdue';

                                    return (
                                        <tr key={loan.id} className="hover:bg-slate-50/70 transition-colors">
                                            {/* Transaction code */}
                                            <td className="px-5 py-4 font-mono text-[11px] font-semibold text-slate-600">
                                                <Highlight text={loan.transaction_code} query={searchQuery} />
                                            </td>

                                            {/* Book Title & ID */}
                                            <td className="px-5 py-4">
                                                <div className="flex items-center gap-2.5">
                                                    <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
                                                        <BookOpen className="size-4" />
                                                    </div>
                                                    <div className="min-w-0">
                                                        <p className="font-bold text-[#10182d]">
                                                            <Highlight text={loan.book.title} query={searchQuery} />
                                                        </p>

                                                    </div>
                                                </div>
                                            </td>

                                            {/* Borrower */}
                                            <td className="px-5 py-4 text-slate-600 font-medium">
                                                <Highlight text={loan.user?.name ?? 'Library Member'} query={searchQuery} />
                                            </td>

                                            {/* Borrowed Date */}
                                            <td className="px-5 py-4 text-slate-500 font-mono text-[11px]">
                                                {loan.borrowed_at}
                                            </td>

                                            {/* Due Date */}
                                            <td className="px-5 py-4 text-slate-600 font-mono text-[11px]">
                                                {loan.due_at}
                                            </td>

                                            {/* Returned Date */}
                                            <td className="px-5 py-4 font-mono text-[11px]">
                                                {isReturned && loan.returned_at ? (
                                                    <span className="font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">
                                                        {loan.returned_at}
                                                    </span>
                                                ) : (
                                                    <span className="text-slate-400 italic">Not Returned</span>
                                                )}
                                            </td>

                                            {/* Return Condition Badge */}
                                            <td className="px-5 py-4 text-center">
                                                {isReturned ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-[11px] font-bold text-emerald-800 shadow-2xs">
                                                        <CheckCircle2 className="size-3.5 text-emerald-600" />
                                                        Returned (Checked In)
                                                    </span>
                                                ) : isOverdue ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-3 py-1 text-[11px] font-bold text-rose-800 shadow-2xs">
                                                        <AlertCircle className="size-3.5 text-rose-600" />
                                                        Not Returned (Overdue)
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-[11px] font-bold text-amber-800 shadow-2xs">
                                                        <Clock className="size-3.5 text-amber-600" />
                                                        Not Returned (Borrowed)
                                                    </span>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    );
}

/** Highlights the matched query substring */
function Highlight({ text, query }: { text: string; query: string }) {
    if (!query.trim()) return <>{text}</>;
    const idx = text.toLowerCase().indexOf(query.toLowerCase());
    if (idx === -1) return <>{text}</>;
    return (
        <>
            {text.slice(0, idx)}
            <mark className="rounded bg-amber-200 px-0.5 text-amber-900">{text.slice(idx, idx + query.length)}</mark>
            {text.slice(idx + query.length)}
        </>
    );
}

function Summary({
    label,
    value,
    icon,
    badgeClass = 'bg-slate-100 text-slate-600',
}: {
    label: string;
    value: string;
    icon: React.ReactNode;
    badgeClass?: string;
}) {
    return (
        <article className="flex items-center justify-between rounded-xl bg-slate-50 p-4 border border-slate-100">
            <div>
                <p className="text-[10px] font-semibold tracking-wide text-slate-400 uppercase">{label}</p>
                <p className="mt-1 text-lg font-bold text-[#10182d]">{value}</p>
            </div>
            <span className={`rounded-xl p-2.5 ${badgeClass}`}>{icon}</span>
        </article>
    );
}
