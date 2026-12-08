import { router } from '@inertiajs/react';
import { BookCheck, BookMinus, Eye, Pencil, Trash2, MoreHorizontal } from 'lucide-react';
import { useState } from 'react';
import { destroy } from '@/actions/App/Http/Controllers/BookController';
import { BookForm } from '@/components/library/book-form';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { usePermission } from '@/hooks/use-permission';
import { ConfirmActionDialog } from '@/components/confirm-action-dialog';
import { formatFee, statusBadgeClass } from '@/lib/library';
import type { Book } from '@/types';

type Props = {
    book: Book;
};

export function BookRowActions({ book }: Props) {
    const { can } = usePermission();
    const [viewOpen, setViewOpen] = useState(false);
    const [editOpen, setEditOpen] = useState(false);
    const [deleteOpen, setDeleteOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleBorrow = () => {
        setLoading(true);
        router.post(`/books/${book.id}/borrow`, {}, {
            onFinish: () => setLoading(false),
        });
    };

    const handleReturn = () => {
        setLoading(true);
        router.post(`/books/${book.id}/return`, {}, {
            onFinish: () => setLoading(false),
        });
    };

    const handleConfirmDelete = () => {
        setDeleting(true);
        router.delete(destroy.url(book.id), {
            onFinish: () => {
                setDeleting(false);
                setDeleteOpen(false);
            },
        });
    };

    return (
        <>
            <div className="flex items-center gap-2">
                {can('process borrow') && book.qty > 0 && (
                    <button
                        type="button"
                        disabled={loading}
                        className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-2.5 py-1 text-xs font-semibold text-white shadow-xs hover:bg-amber-600 active:scale-95 disabled:opacity-50 cursor-pointer"
                        title="Borrow a copy of this book"
                        onClick={handleBorrow}
                    >
                        <BookMinus className="size-3.5" />
                        Borrow
                    </button>
                )}

                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <button
                            type="button"
                            className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
                            aria-label={`Actions for ${book.title}`}
                        >
                            <MoreHorizontal className="size-4" />
                        </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                        <DropdownMenuItem
                            onClick={() => setViewOpen(true)}
                            className="cursor-pointer gap-2.5 text-xs font-medium"
                        >
                            <Eye className="size-3.5 text-slate-500" />
                            <span>View Book Details</span>
                        </DropdownMenuItem>

                        {can('process borrow') && book.qty > 0 && (
                            <DropdownMenuItem
                                onClick={handleBorrow}
                                disabled={loading}
                                className="cursor-pointer gap-2.5 text-xs font-medium text-amber-600"
                            >
                                <BookMinus className="size-3.5 text-amber-600" />
                                <span>Borrow This Book</span>
                            </DropdownMenuItem>
                        )}

                        {can('edit books') && (
                            <DropdownMenuItem
                                onClick={() => setEditOpen(true)}
                                className="cursor-pointer gap-2.5 text-xs font-medium"
                            >
                                <Pencil className="size-3.5 text-slate-500" />
                                <span>Edit Book Details</span>
                            </DropdownMenuItem>
                        )}

                        {can('delete books') && (
                            <>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                    variant="destructive"
                                    onClick={() => setDeleteOpen(true)}
                                    className="cursor-pointer gap-2.5 text-xs font-medium text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                                >
                                    <Trash2 className="size-3.5 text-rose-500" />
                                    <span>Move to Trash</span>
                                </DropdownMenuItem>
                            </>
                        )}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>

            <Dialog open={viewOpen} onOpenChange={setViewOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>{book.title}</DialogTitle>
                        <DialogDescription>
                            {book.author} • {book.category}
                        </DialogDescription>
                    </DialogHeader>
                    <dl className="grid grid-cols-2 gap-3 text-sm">

                        <div>
                            <dt className="text-zinc-500">Status</dt>
                            <dd>
                                <span
                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${statusBadgeClass(book.status)}`}
                                >
                                    {book.status}
                                </span>
                            </dd>
                        </div>
                        <div>
                            <dt className="text-zinc-500">Available Copies</dt>
                            <dd className="font-medium">{book.qty}</dd>
                        </div>
                        {book.borrowed_count !== undefined && (
                            <div>
                                <dt className="text-zinc-500">Times Borrowed</dt>
                                <dd className="font-medium">{book.borrowed_count} times</dd>
                            </div>
                        )}
                    </dl>
                    <div className="flex items-center gap-2 pt-2">
                        {can('process borrow') && book.qty > 0 && (
                            <Button
                                type="button"
                                className="bg-amber-600 hover:bg-amber-700 text-white"
                                onClick={() => {
                                    handleBorrow();
                                    setViewOpen(false);
                                }}
                            >
                                <BookMinus className="size-4 mr-1.5" />
                                Borrow Book Copy
                            </Button>
                        )}
                        {can('edit books') && (
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => {
                                    setViewOpen(false);
                                    setEditOpen(true);
                                }}
                            >
                                Edit book
                            </Button>
                        )}
                    </div>
                </DialogContent>
            </Dialog>

            {can('edit books') && (
                <Dialog open={editOpen} onOpenChange={setEditOpen}>
                    <DialogContent>
                        <DialogHeader>
                            <DialogTitle>Edit book</DialogTitle>
                            <DialogDescription>
                                Update catalog details for this book.
                            </DialogDescription>
                        </DialogHeader>
                        <BookForm
                            book={book}
                            submitLabel="Save changes"
                            onSuccess={() => setEditOpen(false)}
                        />
                    </DialogContent>
                </Dialog>
            )}

            {/* ── Floating Delete Book Warning Dialog ── */}
            <ConfirmActionDialog
                open={deleteOpen}
                onOpenChange={setDeleteOpen}
                variant="danger"
                icon={Trash2}
                badgeText="Move to Trash"
                title="Are you sure you want to delete this book?"
                itemName={book.title}
                itemDetails={`Author: ${book.author} · Category: ${book.category} · Status: ${book.status}`}
                description="This book will be removed from the active library catalog and moved to the Trash."
                warningNote="Authorized administrators can view, restore, or permanently purge this book from the Trash page."
                confirmText="Yes, Move to Trash"
                cancelText="Keep Book"
                loading={deleting}
                onConfirm={handleConfirmDelete}
            />
        </>
    );
}
