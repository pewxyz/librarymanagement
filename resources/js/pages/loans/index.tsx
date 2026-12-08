import { Head, router, usePage } from '@inertiajs/react';
import { AlertCircle, BookOpen, CheckCircle2, RotateCcw, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';

type Loan = {
    id: number;
    transaction_code: string;
    book: { id: string; title: string; image_url?: string | null };
    user: { name: string };
    borrowed_at: string;
    due_at: string;
    status: string;
};

type Props = {
    books: Loan[];
    stats: { active: number; inGoodStanding: number; overdue: number };
};

export default function LoansIndex({ books, stats }: Props) {
    const { auth } = usePage().props as any;
    const isAdmin = auth?.user?.role === 'admin';
    const [returningBookId, setReturningBookId] = useState<string | null>(null);
    const [searchQuery, setSearchQuery] = useState('');

    const returnBook = (bookId: string) => {
        if (returningBookId !== null) {
            return;
        }

        router.post(`/books/${bookId}/return`, {}, {
            preserveScroll: true,
            onStart: () => setReturningBookId(bookId),
            onFinish: () => setReturningBookId(null),
        });
    };

    const filtered = books.filter((loan) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            loan.book.title.toLowerCase().includes(q) ||
            loan.book.id.toLowerCase().includes(q) ||
            loan.user.name.toLowerCase().includes(q) ||
            loan.transaction_code.toLowerCase().includes(q)
        );
    });

    return (
        <>
            <Head title="Active Loans" />
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-bold text-[#10182d]">Circulation Desk: Active Loans</h1>
                        <p className="mt-1 text-xs text-slate-400">Monitor currently borrowed books, loan countdowns, due dates, and overdue items</p>
                    </div>
                    <button type="button" className="rounded-xl bg-[#ffab00] px-4 py-2.5 text-xs font-semibold text-[#10182d]">＋ Issue New Book Loan</button>
                </div>
                <div className="mt-5 grid gap-3 md:grid-cols-3">
                    <Summary label="Active Checkouts" value={stats.active} icon={<BookOpen className="size-4" />} className="bg-slate-50" />
                    <Summary label="In Good Standing" value={stats.inGoodStanding} icon={<CheckCircle2 className="size-4" />} className="bg-emerald-50 text-emerald-700" />
                    <Summary label={`Overdue Loans (${stats.overdue})`} value={stats.overdue} icon={<AlertCircle className="size-4" />} className="bg-rose-50 text-rose-600" />
                </div>

                {/* Search bar */}
                <div className="relative mt-5 flex h-10 items-center rounded-xl border border-slate-200 px-3 text-xs text-slate-400 focus-within:border-amber-400 focus-within:ring-1 focus-within:ring-amber-400 transition-all">
                    <Search className="mr-2 size-4 shrink-0" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search by book, borrower name, ID, or slip..."
                        className="flex-1 bg-transparent text-slate-700 outline-none placeholder:text-slate-400"
                    />
                    {searchQuery && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery('')}
                            className="ml-2 flex size-5 items-center justify-center rounded-full bg-slate-200 text-slate-500 hover:bg-slate-300 transition-colors"
                            aria-label="Clear search"
                        >
                            <X className="size-3" />
                        </button>
                    )}
                </div>

                {searchQuery.trim() && (
                    <p className="mt-2 text-xs text-slate-400">
                        Found <strong className="text-slate-600">{filtered.length}</strong> result{filtered.length !== 1 ? 's' : ''} for{' '}
                        <strong className="text-amber-600">"{searchQuery}"</strong>
                    </p>
                )}
            </section>
            <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[820px] text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-semibold tracking-wide text-slate-400 uppercase"><tr><th className="px-5 py-3">Transaction Code</th><th className="px-5 py-3">Book Title</th><th className="px-5 py-3">Borrower Info</th><th className="px-5 py-3">Loan Date</th><th className="px-5 py-3">Due Date</th>{!isAdmin && <th className="px-5 py-3">Status</th>}{!isAdmin && <th className="px-5 py-3">Circulation Actions</th>}</tr></thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={isAdmin ? 5 : 7} className="px-5 py-14 text-center">
                                        <div className="flex flex-col items-center gap-2 text-slate-400">
                                            <Search className="size-8 opacity-30" />
                                            <p className="font-medium">
                                                {searchQuery.trim()
                                                    ? `No loans matching "${searchQuery}"`
                                                    : 'No active loans found.'}
                                            </p>
                                            {searchQuery.trim() && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSearchQuery('')}
                                                    className="mt-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-600 hover:bg-amber-100 transition-colors"
                                                >
                                                    Clear search
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ) : filtered.map((loan) => (
                                <tr key={loan.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                                    <td className="px-5 py-4 font-mono text-[11px] font-semibold text-slate-600">
                                        <Highlight text={loan.transaction_code} query={searchQuery} />
                                    </td>
                                    <td className="px-5 py-4"><div className="flex items-center gap-3"><div className="flex size-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100">{loan.book.image_url ? <img src={loan.book.image_url} alt={`${loan.book.title} book cover`} className="h-full w-full object-cover" /> : <BookOpen className="size-5 text-slate-400" />}</div><div className="min-w-0"><p className="truncate font-semibold text-[#10182d]"><Highlight text={loan.book.title} query={searchQuery} /></p></div></div></td>
                                    <td className="px-5 py-4 text-slate-500"><Highlight text={loan.user.name} query={searchQuery} /><br /><span className="text-[10px]">Student borrower</span></td>
                                    <td className="px-5 py-4 text-slate-500">{loan.borrowed_at}</td>
                                    <td className="px-5 py-4 font-semibold">{loan.due_at}</td>
                                    {!isAdmin && <td className="px-5 py-4"><span className={`rounded-full px-2 py-1 text-[10px] font-semibold ${loan.status === 'overdue' ? 'bg-rose-100 text-rose-600' : 'bg-amber-100 text-amber-700'}`}>{loan.status === 'overdue' ? 'Overdue' : 'Borrowed'}</span></td>}
                                    {!isAdmin && <td className="px-5 py-4"><button type="button" disabled={returningBookId !== null} onClick={() => returnBook(loan.book.id)} className="rounded-full bg-emerald-600 px-3 py-1.5 font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60"><RotateCcw className="mr-1 inline size-3" />{returningBookId === loan.book.id ? 'Returning...' : 'Return Book'}</button></td>}
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    );
}

/** Highlights the matched query substring in yellow */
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

function Summary({ label, value, icon, className }: { label: string; value: number; icon: ReactNode; className: string }) {
    return <article className={`rounded-xl p-4 ${className}`}><div className="flex items-center justify-between"><div><p className="text-[10px] font-semibold tracking-wide uppercase opacity-70">{label}</p><p className="mt-1 text-2xl font-bold">{value}</p></div><span className="rounded-lg bg-white/70 p-2">{icon}</span></div></article>;
}
