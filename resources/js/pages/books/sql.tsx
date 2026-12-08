import { Head } from '@inertiajs/react';
import type { LibraryPageProps } from '@/types';

export default function BooksSql({ stats }: LibraryPageProps) {
    const queries = [
        {
            title: 'All titles & availability',
            sql: 'SELECT id, title, author, borrow_fee, qty, status FROM books ORDER BY id;',
        },
        {
            title: 'Currently borrowed books',
            sql: "SELECT title, author, borrowed_count FROM books WHERE status = 'Borrowed';",
        },
        {
            title: 'Total borrowing activity',
            sql: 'SELECT SUM(borrowed_count) AS total_checkouts FROM books;',
        },
        {
            title: 'Titles by category',
            sql: 'SELECT category, COUNT(*) AS titles FROM books GROUP BY category;',
        },
    ];

    return (
        <>
            <Head title="SQL & Database" />
            <div className="mb-6">
                <h1 className="text-2xl font-semibold">SQL & Database</h1>
                <p className="text-sm text-zinc-500">
                    Schema and sample queries for the borrowing library system.
                </p>
            </div>
            <div className="mb-6 grid gap-3 sm:grid-cols-3">
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                    <p className="text-xs text-zinc-500">Total Titles</p>
                    <p className="text-2xl font-semibold">{stats.totalTitles}</p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                    <p className="text-xs text-zinc-500">Available Copies</p>
                    <p className="text-2xl font-semibold">{stats.totalCopies}</p>
                </div>
                <div className="rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm">
                    <p className="text-xs text-zinc-500">Total Borrowings</p>
                    <p className="text-2xl font-semibold">
                        {stats.totalBorrowedCount || 0}
                    </p>
                </div>
            </div>
            <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm">
                <pre className="border-b border-zinc-100 bg-zinc-50 p-4 text-xs text-zinc-700">
{`CREATE TABLE books (
  id VARCHAR PRIMARY KEY,
  title VARCHAR NOT NULL,
  author VARCHAR NOT NULL,
  category VARCHAR NOT NULL,
  borrow_fee DECIMAL(8,2) NOT NULL DEFAULT 0.00,
  qty INTEGER NOT NULL DEFAULT 0,
  borrowed_count INTEGER NOT NULL DEFAULT 0,
  status VARCHAR NOT NULL DEFAULT 'Available'
);`}
                </pre>
                <ul className="divide-y divide-zinc-100">
                    {queries.map((query) => (
                        <li key={query.title} className="p-4">
                            <p className="text-sm font-medium">{query.title}</p>
                            <code className="mt-2 block rounded-lg bg-zinc-950 p-3 text-xs text-emerald-300">
                                {query.sql}
                            </code>
                        </li>
                    ))}
                </ul>
            </div>
        </>
    );
}
