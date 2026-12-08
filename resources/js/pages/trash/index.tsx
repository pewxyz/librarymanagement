import { Head, router } from '@inertiajs/react';
import { useState } from 'react';
import { Trash2, RotateCcw, X, BookOpen, Users, AlertTriangle, Flame, MoreHorizontal } from 'lucide-react';
import { toast } from 'sonner';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import AuthenticatedLayout from '@/layouts/authenticated-layout';
import { usePermission } from '@/hooks/use-permission';
import { ConfirmActionDialog } from '@/components/confirm-action-dialog';

type TrashedItem = {
    type: 'book' | 'user';
    id: string | number;
    label: string;
    sub_label: string;
    deleted_at: string | null;
    deleted_at_raw: string | null;
};

type Counts = {
    books: number;
    users: number;
    total: number;
};

type Props = {
    trashedItems: TrashedItem[];
    counts: Counts;
};

function ItemIcon({ type }: { type: string }) {
    if (type === 'book') return <BookOpen className="size-4 text-amber-600" />;
    return <Users className="size-4 text-blue-600" />;
}

function TypeBadge({ type }: { type: string }) {
    if (type === 'book') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                <BookOpen className="size-2.5" />
                Book
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2 py-0.5 text-[10px] font-bold text-blue-700">
            <Users className="size-2.5" />
            User
        </span>
    );
}

export default function TrashIndex({ trashedItems, counts }: Props) {
    const { can, isSuperAdmin } = usePermission();

    const canView              = isSuperAdmin || can('view trash');
    const canRestore           = isSuperAdmin || can('restore trash');
    const canPermanentlyDelete = isSuperAdmin || can('permanently delete trash');
    const canEmpty             = isSuperAdmin || can('empty trash');

    const [processing, setProcessing] = useState<string | null>(null);

    // Floating dialog states
    const [restoreTarget, setRestoreTarget] = useState<TrashedItem | null>(null);
    const [deleteTarget, setDeleteTarget] = useState<TrashedItem | null>(null);
    const [emptyTrashOpen, setEmptyTrashOpen] = useState(false);

    function confirmRestore() {
        if (!restoreTarget) return;

        const item = restoreTarget;
        const key = `restore-${item.type}-${item.id}`;
        setProcessing(key);

        router.post(
            `/trash/${item.type}/${item.id}/restore`,
            {},
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`"${item.label}" restored successfully.`);
                    setProcessing(null);
                    setRestoreTarget(null);
                },
                onError: () => {
                    toast.error('Failed to restore item.');
                    setProcessing(null);
                },
            }
        );
    }

    function confirmForceDelete() {
        if (!deleteTarget) return;

        const item = deleteTarget;
        const key = `delete-${item.type}-${item.id}`;
        setProcessing(key);

        router.delete(`/trash/${item.type}/${item.id}`, {
            preserveScroll: true,
            onSuccess: () => {
                toast.success(`"${item.label}" permanently deleted.`);
                setProcessing(null);
                setDeleteTarget(null);
            },
            onError: () => {
                toast.error('Failed to permanently delete item.');
                setProcessing(null);
            },
        });
    }

    function confirmEmptyTrash() {
        if (counts.total === 0) {
            toast.info('Trash is already empty.');
            setEmptyTrashOpen(false);
            return;
        }

        setProcessing('empty');

        router.delete('/trash/empty', {
            preserveScroll: true,
            onSuccess: () => {
                toast.success('Trash emptied successfully.');
                setProcessing(null);
                setEmptyTrashOpen(false);
            },
            onError: () => {
                toast.error('Some items could not be deleted. Check for active loans or protected accounts.');
                setProcessing(null);
            },
        });
    }

    return (
        <>
            <Head title="Trash" />

            <div className="space-y-6">
                {/* Page header */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                        <span className="flex size-11 items-center justify-center rounded-2xl bg-rose-100 text-rose-600 shadow-sm">
                            <Trash2 className="size-6" />
                        </span>
                        <div>
                            <h2 className="text-xl font-bold text-[#10182d]">Trash</h2>
                            <p className="text-xs text-slate-500">
                                Soft-deleted records. Restore or permanently delete them.
                            </p>
                        </div>
                    </div>

                    {canEmpty && counts.total > 0 && (
                        <button
                            type="button"
                            id="empty-trash-btn"
                            disabled={processing === 'empty'}
                            onClick={() => setEmptyTrashOpen(true)}
                            className="flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50 transition-all shadow-sm cursor-pointer"
                        >
                            <Flame className="size-4" />
                            Empty Trash ({counts.total})
                        </button>
                    )}
                </div>

                {/* Summary cards */}
                <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-center">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Trashed</p>
                        <p className="mt-1 text-2xl font-bold text-rose-600">{counts.total}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-center">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Books</p>
                        <p className="mt-1 text-2xl font-bold text-amber-600">{counts.books}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm text-center">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Users</p>
                        <p className="mt-1 text-2xl font-bold text-blue-600">{counts.users}</p>
                    </div>
                </div>

                {/* Warning banner */}
                <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50/60 px-4 py-3">
                    <AlertTriangle className="size-4 text-amber-600 mt-0.5 shrink-0" />
                    <p className="text-xs text-amber-800">
                        <span className="font-bold">Permanent deletion is irreversible.</span> Restore items you want to
                        keep. Users with active loans and the last Super Admin account are protected from permanent
                        deletion.
                    </p>
                </div>

                {/* Trash items list */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                    {trashedItems.length === 0 ? (
                        <div className="flex flex-col items-center gap-3 py-20 text-slate-400">
                            <Trash2 className="size-12 opacity-20" />
                            <p className="text-sm font-semibold text-slate-500">Trash is empty</p>
                            <p className="text-xs text-slate-400">
                                Deleted books and user accounts will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50/80">
                                        <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500">
                                            Type
                                        </th>
                                        <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500">
                                            Name / Title
                                        </th>
                                        <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500">
                                            Details
                                        </th>
                                        <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500">
                                            Deleted At
                                        </th>
                                        <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500 text-right">
                                            Actions
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {trashedItems.map((item) => {
                                        const key = `${item.type}-${item.id}`;
                                        const isProcessingRestore = processing === `restore-${key}`;
                                        const isProcessingDelete  = processing === `delete-${key}`;

                                        return (
                                            <tr key={key} className="hover:bg-slate-50/60 transition-colors">
                                                <td className="px-5 py-3.5">
                                                    <TypeBadge type={item.type} />
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center gap-2.5">
                                                        <ItemIcon type={item.type} />
                                                        <span className="font-semibold text-[#10182d]">
                                                            {item.label}
                                                        </span>
                                                    </div>
                                                </td>
                                                <td className="px-5 py-3.5 text-slate-500 max-w-xs truncate">
                                                    {item.sub_label}
                                                </td>
                                                <td className="px-5 py-3.5 text-slate-400">
                                                    {item.deleted_at ?? '—'}
                                                </td>
                                                <td className="px-5 py-3.5">
                                                    <div className="flex items-center justify-end">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <button
                                                                    type="button"
                                                                    id={`actions-${key}`}
                                                                    className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-[#10182d] transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
                                                                    aria-label={`Actions for ${item.label}`}
                                                                >
                                                                    <MoreHorizontal className="size-4" />
                                                                </button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="w-48">
                                                                {canRestore && (
                                                                    <DropdownMenuItem
                                                                        id={`restore-${key}`}
                                                                        disabled={isProcessingRestore || isProcessingDelete}
                                                                        onClick={() => setRestoreTarget(item)}
                                                                        className="cursor-pointer gap-2.5 text-xs font-medium text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50"
                                                                    >
                                                                        <RotateCcw className="size-3.5 text-emerald-600" />
                                                                        <span>{isProcessingRestore ? 'Restoring…' : 'Restore Item'}</span>
                                                                    </DropdownMenuItem>
                                                                )}

                                                                {canPermanentlyDelete && (
                                                                    <>
                                                                        {canRestore && <DropdownMenuSeparator />}
                                                                        <DropdownMenuItem
                                                                            id={`force-delete-${key}`}
                                                                            variant="destructive"
                                                                            disabled={isProcessingRestore || isProcessingDelete}
                                                                            onClick={() => setDeleteTarget(item)}
                                                                            className="cursor-pointer gap-2.5 text-xs font-medium text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                                                                        >
                                                                            <X className="size-3.5 text-rose-500" />
                                                                            <span>{isProcessingDelete ? 'Deleting…' : 'Permanently Delete'}</span>
                                                                        </DropdownMenuItem>
                                                                    </>
                                                                )}
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* ── Floating Restore Dialog ── */}
            <ConfirmActionDialog
                open={!!restoreTarget}
                onOpenChange={(open) => !open && setRestoreTarget(null)}
                variant="success"
                icon={RotateCcw}
                badgeText="Restore Record"
                title={`Restore this ${restoreTarget?.type === 'book' ? 'book' : 'user account'}?`}
                itemName={restoreTarget?.label}
                itemDetails={restoreTarget?.sub_label}
                description="This record will be recovered from Trash and restored to the active library system immediately."
                warningNote="Once restored, it will reappear in searches, catalog listings, and active circulation."
                confirmText="Yes, Restore Record"
                cancelText="Cancel"
                loading={restoreTarget ? processing === `restore-${restoreTarget.type}-${restoreTarget.id}` : false}
                onConfirm={confirmRestore}
            />

            {/* ── Floating Permanently Delete Warning Dialog ── */}
            <ConfirmActionDialog
                open={!!deleteTarget}
                onOpenChange={(open) => !open && setDeleteTarget(null)}
                variant="danger"
                icon={Trash2}
                badgeText="Permanent Deletion Warning"
                title="Are you sure you want to delete this?"
                itemName={deleteTarget?.label}
                itemDetails={deleteTarget?.sub_label}
                description="This record will be permanently deleted from the database. This action CANNOT be undone."
                warningNote="Danger: Permanent deletion is irreversible. All associated record history and settings will be removed forever."
                confirmText="Yes, Permanently Delete"
                cancelText="Never Mind"
                loading={deleteTarget ? processing === `delete-${deleteTarget.type}-${deleteTarget.id}` : false}
                onConfirm={confirmForceDelete}
            />

            {/* ── Floating Empty Trash Warning Dialog ── */}
            <ConfirmActionDialog
                open={emptyTrashOpen}
                onOpenChange={setEmptyTrashOpen}
                variant="danger"
                icon={Flame}
                badgeText="Empty All Records"
                title="Empty Entire Trash?"
                description={`Are you sure you want to permanently delete all ${counts.total} item(s) currently in the Trash?`}
                warningNote="Warning: All eligible soft-deleted books and users will be permanently purged. Borrowers with active or overdue loans and the primary Super Administrator are protected by safety rules and will be skipped."
                confirmText={`Yes, Empty Trash (${counts.total})`}
                cancelText="Keep Trash"
                loading={processing === 'empty'}
                onConfirm={confirmEmptyTrash}
            />
        </>
    );
}

TrashIndex.layout = (page: React.ReactNode) => <AuthenticatedLayout>{page}</AuthenticatedLayout>;