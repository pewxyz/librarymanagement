import { Head } from '@inertiajs/react';
import { Mail, Phone, Search, UserRound, X } from 'lucide-react';
import { useState } from 'react';
import type { User } from '@/types';

type StatusFilter = 'all' | 'active' | 'inactive';
type Props = { borrowers: User[] };

export default function BorrowersIndex({ borrowers }: Props) {
    const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filtered = borrowers.filter((b) => {
        const hasActiveLoans = (b.active_loans_count ?? 0) > 0;
        const matchesStatus =
            statusFilter === 'all' ||
            (statusFilter === 'active' && hasActiveLoans) ||
            (statusFilter === 'inactive' && !hasActiveLoans);

        if (!matchesStatus) return false;

        if (searchQuery.trim() === '') return true;

        const q = searchQuery.toLowerCase();
        return (
            b.name.toLowerCase().includes(q) ||
            b.email.toLowerCase().includes(q) ||
            (b.student_id ?? '').toLowerCase().includes(q) ||
            (b.course_program ?? '').toLowerCase().includes(q)
        );
    });

    const activeCount   = borrowers.filter((b) => (b.active_loans_count ?? 0) > 0).length;
    const inactiveCount = borrowers.filter((b) => (b.active_loans_count ?? 0) === 0).length;

    return (
        <>
            <Head title="Borrowers" />

            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h1 className="text-xl font-bold text-[#10182d]">Borrowers &amp; Patrons Directory</h1>
                <p className="mt-1 text-xs text-slate-400">Manage library members, students, faculty, and their borrowing status</p>
            </section>

            <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">

                {/* ── Filter bar ── */}
                <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 p-5">
                    {/* Search */}
                    <div className="relative flex h-10 flex-1 min-w-[200px] items-center rounded-xl border border-slate-200 px-3 text-xs text-slate-400 focus-within:border-amber-400 focus-within:ring-1 focus-within:ring-amber-400 transition-all">
                        <Search className="mr-2 size-4 shrink-0 text-slate-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search by patron name, ID, or email..."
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

                    {/* Membership */}
                    <select className="h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs text-slate-500">
                        <option>Membership: All</option>
                    </select>

                    {/* Active / Inactive tab pills */}
                    <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1">
                        {(
                            [
                                { key: 'all',      label: 'All Patrons', count: borrowers.length },
                                { key: 'active',   label: 'Active',      count: activeCount },
                                { key: 'inactive', label: 'Inactive',    count: inactiveCount },
                            ] as { key: StatusFilter; label: string; count: number }[]
                        ).map(({ key, label, count }) => (
                            <button
                                key={key}
                                type="button"
                                onClick={() => setStatusFilter(key)}
                                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                                    statusFilter === key
                                        ? key === 'active'
                                            ? 'bg-emerald-500 text-white shadow-sm'
                                            : key === 'inactive'
                                            ? 'bg-slate-500 text-white shadow-sm'
                                            : 'bg-[#ffab00] text-[#10182d] shadow-sm'
                                        : 'text-slate-500 hover:text-slate-700'
                                }`}
                            >
                                {label}
                                <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${statusFilter === key ? 'bg-white/30' : 'bg-slate-200 text-slate-600'}`}>
                                    {count}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Row count */}
                <div className="px-5 py-3 text-xs text-slate-400">
                    {searchQuery.trim() ? (
                        <>
                            Found <strong className="text-slate-600">{filtered.length}</strong> result{filtered.length !== 1 ? 's' : ''} for{' '}
                            <strong className="text-amber-600">"{searchQuery}"</strong>
                        </>
                    ) : (
                        <>
                            Showing <strong className="text-slate-600">{filtered.length}</strong> of{' '}
                            <strong className="text-slate-600">{borrowers.length}</strong> registered borrowers
                        </>
                    )}
                    {statusFilter !== 'all' && (
                        <span className={`ml-2 rounded-full px-2 py-0.5 font-semibold ${statusFilter === 'active' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                            {statusFilter === 'active' ? 'Active only' : 'Inactive only'}
                        </span>
                    )}
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                    <table className="w-full min-w-[780px] text-left text-xs">
                        <thead className="bg-slate-50 text-[10px] font-semibold tracking-wide text-slate-400 uppercase">
                            <tr>
                                <th className="px-5 py-3">Borrower Details</th>
                                <th className="px-5 py-3">Member ID</th>
                                <th className="px-5 py-3">Membership Type</th>
                                <th className="px-5 py-3">Contact Info</th>
                                <th className="px-5 py-3">Active Loans</th>
                                <th className="px-5 py-3">Status</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.length === 0 ? (
                                <tr>
                                    <td colSpan={6} className="px-5 py-14 text-center">
                                        <div className="flex flex-col items-center gap-2 text-slate-400">
                                            <Search className="size-8 opacity-30" />
                                            <p className="font-medium">
                                                {searchQuery.trim()
                                                    ? `No borrowers matching "${searchQuery}"`
                                                    : `No ${statusFilter === 'all' ? '' : statusFilter} borrowers found.`}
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
                            ) : filtered.map((borrower) => {
                                const isActive = (borrower.active_loans_count ?? 0) > 0;
                                return (
                                    <tr key={borrower.id} className="border-t border-slate-100 hover:bg-slate-50/70">
                                        <td className="px-5 py-4">
                                            <div className="flex items-center gap-3">
                                                <span className="flex size-9 items-center justify-center rounded-full bg-orange-100 text-orange-700">
                                                    <UserRound className="size-4" />
                                                </span>
                                                <div>
                                                    <p className="font-semibold text-[#10182d]">
                                                        <Highlight text={borrower.name} query={searchQuery} />
                                                    </p>
                                                    <p className="text-[10px] text-slate-400">{borrower.course_program ?? 'Student member'}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-5 py-4 font-mono text-[11px] font-semibold text-slate-600">
                                            <Highlight text={borrower.student_id ?? `LIB-${borrower.id}`} query={searchQuery} />
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className="rounded-full bg-blue-50 px-2 py-1 text-[10px] text-blue-700">Student</span>
                                        </td>
                                        <td className="px-5 py-4 text-slate-500">
                                            <p><Mail className="mr-1 inline size-3" /><Highlight text={borrower.email} query={searchQuery} /></p>
                                            <p><Phone className="mr-1 inline size-3" />{borrower.contact_number ?? 'Not provided'}</p>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className={`rounded-full px-2 py-1 font-semibold ${isActive ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-500'}`}>
                                                {borrower.active_loans_count ?? 0} {(borrower.active_loans_count ?? 0) === 1 ? 'book' : 'books'}
                                            </span>
                                        </td>
                                        <td className="px-5 py-4">
                                            <span className={`rounded-full px-2 py-1 font-semibold ${isActive ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                                                {isActive ? 'Active' : 'Inactive'}
                                            </span>
                                        </td>
                                    </tr>
                                );
            })}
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
