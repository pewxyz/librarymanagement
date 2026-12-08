import { Head } from '@inertiajs/react';
import { AlertCircle, Search, X } from 'lucide-react';
import { useState } from 'react';

type Loan = {
    id: number;
    transaction_code: string;
    book: { id: string; title: string; author: string };
    user: { name: string; student_id?: string };
    due_at: string;
    fine: number;
};

type Props = { loans: Loan[] };

export default function OverdueIndex({ loans }: Props) {
    const [searchQuery, setSearchQuery] = useState('');

    const filtered = loans.filter((loan) => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            loan.book.title.toLowerCase().includes(q) ||
            loan.book.id.toLowerCase().includes(q) ||
            loan.user.name.toLowerCase().includes(q) ||
            (loan.user.student_id ?? '').toLowerCase().includes(q) ||
            loan.transaction_code.toLowerCase().includes(q)
        );
    });

    return (
        <>
            <Head title="Overdue Loans" />
            <section className="rounded-2xl border border-rose-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-xl font-bold text-[#10182d]">Overdue Loans</h1>
                        <p className="mt-1 text-xs text-slate-400">Review overdue books, student borrowers, and due dates</p>
                    </div>
                    <span className="rounded-full bg-rose-100 px-3 py-2 text-xs font-semibold text-rose-700">
                        <AlertCircle className="mr-1 inline size-3.5" /> {loans.length} overdue
                    </span>
                </div>

                {/* Search bar */}
                <div className="relative mt-5 flex h-10 items-center rounded-xl border border-slate-200 px-3 text-xs text-slate-400 focus-within:border-rose-400 focus-within:ring-1 focus-within:ring-rose-400 transition-all">
                    <Search className="mr-2 size-4 shrink-0" />
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search overdue books or borrowers..."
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
                        <strong className="text-rose-600">"{searchQuery}"</strong>
                    </p>
                )}
            </section>

            <section className="mt-5 overflow-hidden rounded-2xl border border-rose-100 bg-white shadow-sm">
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] text-left text-xs">
                        <thead className="bg-rose-50 text-[10px] font-semibold tracking-wide text-rose-500 uppercase">
                            <tr>
                                <th className="px-5 py-3">Transaction</th>
                                <th className="px-5 py-3">Book</th>
                                <th className="px-5 py-3">Borrower</th>
                                <th className="px-5 py-3">Due Date</th>
                                <th className="px-5 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-5 py-14 text-center">
                                        <div className="flex flex-col items-center gap-2 text-slate-400">
                                            <Search className="size-8 opacity-30" />
                                            <p className="font-medium">
                                                {searchQuery.trim()
                                                    ? `No overdue loans matching "${searchQuery}"`
                                                    : 'No overdue loans.'}
                                            </p>
                                            {searchQuery.trim() && (
                                                <button
                                                    type="button"
                                                    onClick={() => setSearchQuery('')}
                                                    className="mt-1 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-100 transition-colors"
                                                >
                                                    Clear search
                                                </button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ) : filtered.map((loan) => (
                                <tr key={loan.id} className="border-t border-slate-100 hover:bg-rose-50/40">
                                    <td className="px-5 py-4 font-mono font-semibold text-slate-600">
                                        <Highlight text={loan.transaction_code} query={searchQuery} />
                                    </td>
                                    <td className="px-5 py-4">
                                        <p className="font-semibold text-[#10182d]">
                                            <Highlight text={loan.book.title} query={searchQuery} />
                                        </p>
                                        <p className="text-[10px] text-slate-400">{loan.book.author}</p>
                                    </td>
                                    <td className="px-5 py-4">
                                        <p className="font-medium text-slate-700">
                                            <Highlight text={loan.user.name} query={searchQuery} />
                                        </p>
                                        <p className="text-[10px] text-slate-400">
                                            <Highlight text={loan.user.student_id ?? 'Student borrower'} query={searchQuery} />
                                        </p>
                                    </td>
                                    <td className="px-5 py-4 font-semibold text-rose-600">{loan.due_at}</td>
                                    <td className="px-5 py-4">
                                        <span className="rounded-full bg-rose-100 px-2 py-1 font-semibold text-rose-700">Overdue</span>
                                    </td>
                                </tr>
                            ))}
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
            <mark className="rounded bg-rose-200 px-0.5 text-rose-900">{text.slice(idx, idx + query.length)}</mark>
            {text.slice(idx + query.length)}
        </>
    );
}
