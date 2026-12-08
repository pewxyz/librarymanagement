import { Head, Link, router } from '@inertiajs/react';
import { BookOpen, Search } from 'lucide-react';
import { useState } from 'react';
import type { FormEvent } from 'react';
import { BookRowActions } from '@/components/library/book-row-actions';
import { usePermission } from '@/hooks/use-permission';
import { formatFee, statusBadgeClass } from '@/lib/library';
import { create as booksCreate, index as booksIndex } from '@/routes/books';
import type { LibraryPageProps } from '@/types';

export default function BooksIndex({ books, stats, isAdmin, search }: LibraryPageProps) {
    const { can } = usePermission();
    const [searchTerm, setSearchTerm] = useState(search);

    const submitSearch = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        router.get(booksIndex.url(), { search: searchTerm }, { preserveState: true, replace: true });
    };

    return (
        <>
            <Head title="Library Catalog & Loans" />
            <div className="mb-5 flex flex-wrap items-end justify-between gap-3 rounded-2xl border border-zinc-200 bg-white p-5 shadow-sm">
                <div>
                    <h1 className="text-2xl font-semibold">Books Inventory & Catalog</h1>
                    <p className="text-sm text-zinc-500">
                        {isAdmin ? `${stats.totalTitles} titles • ${stats.totalCopies} copies • ${stats.borrowed} active loans` : 'Available books ready to borrow'}
                    </p>
                </div>
                {can('add books') && (
                    <Link
                        href={booksCreate.url()}
                        className="rounded-xl bg-[#ffab00] px-4 py-2 text-sm font-semibold text-[#10182d] shadow-sm hover:bg-[#f59e0b]"
                    >
                        + Add New Book
                    </Link>
                )}
            </div>
            <form onSubmit={submitSearch} className="mb-5 flex max-w-xl gap-2">
                <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-zinc-400" />
                    <input
                        value={searchTerm}
                        onChange={(event) => setSearchTerm(event.target.value)}
                        placeholder={isAdmin ? 'Search the catalog...' : 'Search available books...'}
                        className="h-10 w-full rounded-xl border border-zinc-200 bg-white pl-9 pr-3 text-sm outline-none ring-amber-500 focus:ring-2"
                    />
                </div>
                <button type="submit" className="rounded-xl bg-[#10182d] px-4 text-sm font-semibold text-white hover:bg-[#26344a]">
                    Search
                </button>
            </form>
            <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {books.map((book) => (
                    <article key={book.id} className="group overflow-hidden rounded-2xl border border-zinc-200 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                        <div className="relative aspect-[4/3] overflow-hidden bg-[#e9eef4]">
                            {book.image_url ? (
                                <img
                                    src={book.image_url}
                                    alt={`${book.title} book cover`}
                                    className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                                />
                            ) : (
                                <div className="flex h-full flex-col items-center justify-center gap-2 text-[#8a98ab]">
                                    <BookOpen className="size-12" strokeWidth={1.25} />
                                    <span className="text-xs font-medium">Cover not uploaded</span>
                                </div>
                            )}
                            <span className="absolute top-3 left-3 rounded-md bg-[#10182d]/90 px-2 py-1 text-[10px] font-semibold text-white shadow-sm">
                                {book.category}
                            </span>
                            <span className="absolute top-3 right-3 rounded-md bg-emerald-500 px-2 py-1 text-[10px] font-bold text-white shadow-sm">
                                {book.qty} Available
                            </span>
                        </div>
                        <div className="p-4">
                            <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                    <h2 className="truncate text-base font-bold text-[#10182d]" title={book.title}>{book.title}</h2>
                                    <p className="mt-1 truncate text-sm text-zinc-500">{book.author}</p>
                                </div>
                            </div>
                            <div className="mt-3 flex items-center border-t border-zinc-100 pt-3">
                                <span className={`rounded-full px-2 py-1 text-[10px] font-medium ${statusBadgeClass(book.status)}`}>{book.status}</span>
                            </div>
                            <div className="mt-3">
                                <BookRowActions book={book} />
                            </div>
                        </div>
                    </article>
                ))}
            </div>
        </>
    );
}
