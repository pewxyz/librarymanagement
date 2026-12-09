import { Form } from '@inertiajs/react';
import { store, update } from '@/actions/App/Http/Controllers/BookController';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { BOOK_CATEGORIES, BOOK_STATUSES } from '@/lib/library';
import type { Book } from '@/types';

type Props = {
    book?: Book;
    onSuccess?: () => void;
    submitLabel: string;
};

export function BookForm({ book, onSuccess, submitLabel }: Props) {
    const form = book ? update.form(book.id) : store.form();
    const categories = Array.from(
        new Set([...BOOK_CATEGORIES, ...(book ? [book.category] : [])]),
    );

    return (
        <Form {...form} className="grid gap-4" onSuccess={onSuccess}>
            {({ errors, processing }) => (
                <>
                    <div className="grid gap-2">
                        <Label htmlFor="title">Title</Label>
                        <Input
                            id="title"
                            name="title"
                            required
                            defaultValue={book?.title ?? ''}
                            placeholder="Book title"
                        />
                        <InputError message={errors.title} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="author">Author</Label>
                        <Input
                            id="author"
                            name="author"
                            required
                            defaultValue={book?.author ?? ''}
                            placeholder="Author name"
                        />
                        <InputError message={errors.author} />
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="category">Category</Label>
                            <select
                                id="category"
                                name="category"
                                required
                                defaultValue={
                                    book?.category ?? BOOK_CATEGORIES[0]
                                }
                                className="border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none"
                            >
                                {categories.map((category) => (
                                    <option key={category} value={category}>
                                        {category}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.category} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="status">Status</Label>
                            <select
                                id="status"
                                name="status"
                                required
                                defaultValue={book?.status ?? 'Available'}
                                className="border-input h-9 rounded-md border bg-transparent px-3 text-sm shadow-xs outline-none"
                            >
                                {BOOK_STATUSES.map((status) => (
                                    <option key={status} value={status}>
                                        {status}
                                    </option>
                                ))}
                            </select>
                            <InputError message={errors.status} />
                        </div>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="qty">Available Copies</Label>
                        <Input
                            id="qty"
                            name="qty"
                            type="number"
                            min="0"
                            step="1"
                            required
                            defaultValue={book?.qty ?? 1}
                        />
                        <InputError message={errors.qty} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="borrow_fee">Borrow Fee per Day</Label>
                        <Input
                            id="borrow_fee"
                            name="borrow_fee"
                            type="number"
                            min="0"
                            step="0.01"
                            required
                            defaultValue={book?.borrow_fee ?? ''}
                        />
                        <InputError message={errors.borrow_fee} />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="image">Book Cover</Label>
                        <Input
                            id="image"
                            name="image"
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                        />
                        <p className="text-xs text-zinc-500">
                            JPEG, PNG, or WebP up to 5 MB.
                        </p>
                        <InputError message={errors.image} />
                    </div>
                    <Button
                        type="submit"
                        disabled={processing}
                        className="bg-violet-600 hover:bg-violet-700"
                    >
                        {processing ? 'Saving…' : submitLabel}
                    </Button>
                </>
            )}
        </Form>
    );
}
