import { Head } from '@inertiajs/react';
import { BookForm } from '@/components/library/book-form';
import type { LibraryPageProps } from '@/types';

export default function BooksCreate(_props: LibraryPageProps) {
    return (
        <>
            <Head title="Add Book" />
            <div className="mx-auto max-w-xl rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm">
                <h1 className="text-2xl font-semibold">Add a new book</h1>
                <p className="mt-1 mb-6 text-sm text-zinc-500">
                    New titles get the next BK-XXXX identifier automatically.
                </p>
                <BookForm submitLabel="Add Book" />
            </div>
        </>
    );
}
