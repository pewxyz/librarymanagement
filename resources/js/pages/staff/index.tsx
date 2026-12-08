import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Users, UserPlus, Pencil, Trash2, Shield, X, Check, Save, MoreHorizontal } from 'lucide-react';
import { useForm } from '@inertiajs/react';
import { toast } from 'sonner';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { LibraryStats } from '@/types';

type UserRow = {
    id: number;
    name: string;
    email: string;
    role: string;
    role_label: string;
    spatie_roles: string[];
    permissions: string[];
    created_at: string | null;
};

type RoleOption = { id: number; name: string };

type Props = {
    users: UserRow[];
    allRoles: RoleOption[];
    allPermissions: string[];
    isSuperAdmin: boolean;
    stats?: LibraryStats;
};

const PERMISSION_GROUPS: Record<string, string[]> = {
    'Dashboard':   ['view dashboard'],
    'Books':       ['view books', 'add books', 'edit books', 'delete books'],
    'Users':       ['view users', 'add users', 'edit users', 'delete users'],
    'Borrowing':   ['process borrow', 'process return', 'view borrowers'],
    'Reports':     ['view reports'],
    'Staff':       ['view staff', 'add staff', 'edit staff', 'delete staff'],
    'Settings':    ['manage settings'],
};

const ROLE_COLORS: Record<string, string> = {
    admin:       'bg-rose-100 text-rose-700',
    staff:       'bg-amber-100 text-amber-700',
    user:        'bg-slate-100 text-slate-600',
    super_admin: 'bg-purple-100 text-purple-700',
};

/** Small create/edit modal */
function UserFormModal({
    onClose,
    editUser,
    allRoles,
    allPermissions,
    isSuperAdmin,
}: {
    onClose: () => void;
    editUser: UserRow | null;
    allRoles: RoleOption[];
    allPermissions: string[];
    isSuperAdmin: boolean;
}) {
    const isEditing = !!editUser;

    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: editUser?.name ?? '',
        email: editUser?.email ?? '',
        role: editUser?.role ?? 'staff',
        password: '',
        password_confirmation: '',
        permissions: editUser?.permissions ?? [] as string[],
    });

    function togglePerm(perm: string) {
        const current = data.permissions as string[];
        if (current.includes(perm)) {
            setData('permissions', current.filter((p) => p !== perm));
        } else {
            setData('permissions', [...current, perm]);
        }
    }

    function submit(e: React.FormEvent) {
        e.preventDefault();
        if (isEditing) {
            put(`/staff/${editUser!.id}`, {
                onSuccess: () => { reset(); onClose(); },
            });
        } else {
            post('/staff', {
                onSuccess: () => { reset(); onClose(); },
            });
        }
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl max-h-[90vh] overflow-y-auto">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 p-5 sticky top-0 bg-white z-10">
                    <div className="flex items-center gap-2">
                        <span className="flex size-8 items-center justify-center rounded-lg bg-amber-100 text-amber-600">
                            <Shield className="size-4" />
                        </span>
                        <div>
                            <p className="text-sm font-bold text-[#10182d]">
                                {isEditing ? `Edit: ${editUser!.name}` : 'Create New Account'}
                            </p>
                            <p className="text-[10px] text-slate-400">
                                {isEditing ? 'Update role and permissions' : 'Fill in the account details below'}
                            </p>
                        </div>
                    </div>
                    <button type="button" onClick={onClose} className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
                        <X className="size-3.5" />
                    </button>
                </div>

                <form onSubmit={submit} className="p-5 space-y-5">
                    {/* Basic fields */}
                    {!isEditing && (
                        <>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-1.5">
                                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Full Name</label>
                                    <input type="text" value={data.name} onChange={e => setData('name', e.target.value)} required placeholder="Full name"
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all" />
                                    {errors.name && <p className="text-[10px] text-rose-500">{errors.name}</p>}
                                </div>
                                <div className="grid gap-1.5">
                                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Email Address</label>
                                    <input type="email" value={data.email} onChange={e => setData('email', e.target.value)} required placeholder="email@library.edu"
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all" />
                                    {errors.email && <p className="text-[10px] text-rose-500">{errors.email}</p>}
                                </div>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-1.5">
                                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Password</label>
                                    <input type="password" value={data.password} onChange={e => setData('password', e.target.value)} required placeholder="Password"
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all" />
                                    {errors.password && <p className="text-[10px] text-rose-500">{errors.password}</p>}
                                </div>
                                <div className="grid gap-1.5">
                                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Confirm Password</label>
                                    <input type="password" value={data.password_confirmation} onChange={e => setData('password_confirmation', e.target.value)} required placeholder="Confirm"
                                        className="w-full rounded-lg border border-slate-200 px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all" />
                                    {errors.password_confirmation && <p className="text-[10px] text-rose-500">{errors.password_confirmation}</p>}
                                </div>
                            </div>
                        </>
                    )}

                    {/* Role selector */}
                    <div className="grid gap-1.5">
                        <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Role</label>
                        <div className="flex gap-2 flex-wrap">
                            {['staff', ...(isSuperAdmin ? ['admin'] : [])].map(r => (
                                <button key={r} type="button" onClick={() => setData('role', r)}
                                    className={`rounded-lg border px-4 py-2 text-xs font-semibold capitalize transition-all ${
                                        data.role === r
                                            ? r === 'admin' ? 'border-rose-400 bg-rose-50 text-rose-600' : 'border-amber-400 bg-amber-50 text-amber-700'
                                            : 'border-slate-200 text-slate-400 hover:border-slate-300'
                                    }`}>
                                    {r === 'admin' ? '🔐 Admin' : '🗂 Staff'}
                                </button>
                            ))}
                        </div>
                        {errors.role && <p className="text-[10px] text-rose-500">{errors.role}</p>}
                    </div>

                    {/* Individual permissions */}
                    <div className="space-y-3">
                        <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 border-b border-slate-100 pb-1.5">
                            Extra Individual Permissions
                            <span className="ml-2 text-slate-400 normal-case font-normal">(on top of role defaults)</span>
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                            {Object.entries(PERMISSION_GROUPS).map(([group, perms]) => (
                                <div key={group} className="space-y-1.5">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">{group}</p>
                                    {perms.map(perm => (
                                        <label key={perm} className="flex items-center gap-2 cursor-pointer">
                                            <span
                                                onClick={() => togglePerm(perm)}
                                                className={`flex size-4 shrink-0 items-center justify-center rounded border transition-all cursor-pointer ${
                                                    (data.permissions as string[]).includes(perm)
                                                        ? 'border-[#ffab00] bg-[#ffab00]'
                                                        : 'border-slate-300 bg-white'
                                                }`}
                                            >
                                                {(data.permissions as string[]).includes(perm) && <Check className="size-3 text-[#10182d]" />}
                                            </span>
                                            <span className="text-xs text-slate-700 select-none capitalize">{perm}</span>
                                        </label>
                                    ))}
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="flex gap-2 pt-2">
                        <button type="button" onClick={onClose} className="flex-1 rounded-lg border border-slate-200 py-2.5 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors">Cancel</button>
                        <button type="submit" disabled={processing} className="flex-1 rounded-lg bg-[#ffab00] py-2.5 text-xs font-bold text-[#10182d] hover:brightness-110 disabled:opacity-50 transition-all">
                            {processing ? (isEditing ? 'Saving…' : 'Creating…') : (isEditing ? 'Save Changes' : 'Create Account')}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

export default function StaffIndex({ users, allRoles, allPermissions, isSuperAdmin }: Props) {
    const [showForm, setShowForm] = useState(false);
    const [editUser, setEditUser] = useState<UserRow | null>(null);
    const [deleting, setDeleting] = useState<number | null>(null);

    function openCreate() {
        setEditUser(null);
        setShowForm(true);
    }

    function openEdit(user: UserRow) {
        setEditUser(user);
        setShowForm(true);
    }

    function closeForm() {
        setShowForm(false);
        setEditUser(null);
    }

    function handleDelete(user: UserRow) {
        if (!confirm(`Are you sure you want to delete "${user.name}"? This action cannot be undone.`)) return;
        setDeleting(user.id);
        router.delete(`/staff/${user.id}`, {
            preserveScroll: true,
            onFinish: () => setDeleting(null),
        });
    }

    return (
        <>
            <Head title="Staff Management" />

            <div className="space-y-6">
                {/* Page header */}
                <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <span className="flex size-10 items-center justify-center rounded-xl bg-[#ffab00]/20 text-[#ffab00]">
                            <Users className="size-5" />
                        </span>
                        <div>
                            <h2 className="text-lg font-bold text-[#10182d]">Staff Management</h2>
                            <p className="text-xs text-slate-500">
                                {isSuperAdmin ? 'Manage all staff and admin accounts' : 'Manage staff accounts'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={openCreate}
                        className="flex items-center gap-2 rounded-xl bg-[#ffab00] px-4 py-2.5 text-xs font-bold text-[#10182d] hover:brightness-110 transition-all"
                    >
                        <UserPlus className="size-3.5" />
                        {isSuperAdmin ? 'Add User' : 'Add Staff'}
                    </button>
                </div>

                {/* Table */}
                <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                    {users.length === 0 ? (
                        <div className="flex flex-col items-center gap-2 py-16 text-slate-400">
                            <Users className="size-8 opacity-30" />
                            <p className="text-sm font-medium">No accounts found</p>
                            <p className="text-xs">Create a new account to get started.</p>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs">
                                <thead>
                                    <tr className="border-b border-slate-100 bg-slate-50">
                                        <th className="px-5 py-3 font-semibold uppercase tracking-wide text-slate-500">Name</th>
                                        <th className="px-5 py-3 font-semibold uppercase tracking-wide text-slate-500">Email</th>
                                        <th className="px-5 py-3 font-semibold uppercase tracking-wide text-slate-500">Role</th>
                                        <th className="px-5 py-3 font-semibold uppercase tracking-wide text-slate-500">Joined</th>
                                        <th className="px-5 py-3 font-semibold uppercase tracking-wide text-slate-500">Actions</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-100">
                                    {users.map((user) => (
                                        <tr key={user.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-5 py-3 font-medium text-[#10182d]">{user.name}</td>
                                            <td className="px-5 py-3 text-slate-500">{user.email}</td>
                                            <td className="px-5 py-3">
                                                <span className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${ROLE_COLORS[user.role] ?? 'bg-slate-100 text-slate-600'}`}>
                                                    {user.role_label}
                                                </span>
                                            </td>
                                            <td className="px-5 py-3 text-slate-400">{user.created_at}</td>
                                            <td className="px-5 py-3">
                                                <div className="flex items-center">
                                                    <DropdownMenu>
                                                        <DropdownMenuTrigger asChild>
                                                            <button
                                                                type="button"
                                                                className="flex size-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-[#10182d] transition-colors focus:outline-none focus:ring-2 focus:ring-amber-500/20 cursor-pointer"
                                                                aria-label={`Actions for ${user.name}`}
                                                            >
                                                                <MoreHorizontal className="size-4" />
                                                            </button>
                                                        </DropdownMenuTrigger>
                                                        <DropdownMenuContent align="end" className="w-44">
                                                            <DropdownMenuItem
                                                                onClick={() => openEdit(user)}
                                                                className="cursor-pointer gap-2.5 text-xs font-medium"
                                                            >
                                                                <Pencil className="size-3.5 text-slate-500" />
                                                                <span>Edit Staff</span>
                                                            </DropdownMenuItem>
                                                            <DropdownMenuSeparator />
                                                            <DropdownMenuItem
                                                                variant="destructive"
                                                                onClick={() => handleDelete(user)}
                                                                disabled={deleting === user.id}
                                                                className="cursor-pointer gap-2.5 text-xs font-medium text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                                                            >
                                                                <Trash2 className="size-3.5 text-rose-500" />
                                                                <span>Delete Account</span>
                                                            </DropdownMenuItem>
                                                        </DropdownMenuContent>
                                                    </DropdownMenu>
                                                </div>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Create / Edit modal */}
            {showForm && (
                <UserFormModal
                    onClose={closeForm}
                    editUser={editUser}
                    allRoles={allRoles}
                    allPermissions={allPermissions}
                    isSuperAdmin={isSuperAdmin}
                />
            )}
        </>
    );
}
