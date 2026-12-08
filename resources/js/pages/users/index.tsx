import { Head, router, useForm, usePage } from '@inertiajs/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
    Users,
    UserPlus,
    Pencil,
    Trash2,
    Shield,
    ShieldCheck,
    X,
    Check,
    Save,
    Search,
    Filter,
    ArrowUpDown,
    Eye,
    Power,
    CheckCircle2,
    XCircle,
    ChevronLeft,
    ChevronRight,
    ChevronDown,
    ChevronUp,
    BookOpen,
    AlertTriangle,
    Lock,
    GraduationCap,
    UserCheck,
    RotateCcw,
    MoreHorizontal,
} from 'lucide-react';
import { toast } from 'sonner';
import AuthenticatedLayout from '@/layouts/authenticated-layout';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useInitials } from '@/hooks/use-initials';
import { usePermission } from '@/hooks/use-permission';
import { ConfirmActionDialog } from '@/components/confirm-action-dialog';

export type UserRow = {
    id: number;
    name: string;
    email: string;
    role: 'super_admin' | 'admin' | 'staff' | 'user';
    role_label: string;
    is_active: boolean;
    student_id?: string | null;
    contact_number?: string | null;
    course_program?: string | null;
    year_level?: string | null;
    spatie_roles: string[];
    /** All effective permissions (role-inherited + direct). Used for display only. */
    permissions: string[];
    /** Only permissions directly granted to this user (not from their role). */
    direct_permissions: string[];
    active_loans_count: number;
    total_loans_count: number;
    created_at: string | null;
    created_at_raw?: string | null;
};

export type RoleData = {
    id: number;
    name: string;
    permissions: string[];
    users_count: number;
};

type PaginationLink = {
    url: string | null;
    label: string;
    active: boolean;
};

type PaginatedUsers = {
    data: UserRow[];
    links: PaginationLink[];
    current_page: number;
    last_page: number;
    from: number | null;
    to: number | null;
    total: number;
    prev_page_url: string | null;
    next_page_url: string | null;
};

type Props = {
    users: PaginatedUsers;
    allRoles: RoleData[];
    allPermissions: string[];
    visibleRoles: Array<'super_admin' | 'admin' | 'staff' | 'user'>;
    isSuperAdmin: boolean;
    canManageRoles: boolean;
    counts: {
        total: number;
        active: number;
        inactive: number;
        students: number;
        staff: number;
        admins: number;
    };
    filters: {
        search: string;
        role: string;
        status: string;
        sort_by: string;
        sort_direction: string;
        tab: string;
    };
};

const PERMISSION_GROUPS: Record<string, string[]> = {
    'Dashboard': ['view dashboard'],
    'Books': ['view books', 'add books', 'edit books', 'delete books'],
    'Users': ['view users', 'add users', 'edit users', 'delete users'],
    'Borrowing': ['process borrow', 'process return', 'view borrowers'],
    'Reports': ['view reports'],
    'Staff': ['view staff', 'add staff', 'edit staff', 'delete staff'],
    'Admin Mgmt': ['view admins', 'add admins', 'edit admins', 'delete admins'],
    'Roles & Permissions': ['view roles', 'create roles', 'edit roles', 'delete roles', 'manage permissions'],
    'Settings': ['manage settings'],
    'Trash Management': ['view trash', 'restore trash', 'permanently delete trash', 'empty trash'],
};

const ROLE_PRESETS: Record<UserRow['role'], string[]> = {
    super_admin: ['Super Admin'],
    admin: ['Admin', 'Librarian/Staff', 'Viewer'],
    staff: ['Librarian/Staff', 'Viewer'],
    user: ['Viewer'],
};

const COURSE_PROGRAMS = [
    'Bachelor of Science in Information Technology',
    'Bachelor of Science in Computer Science',
    'Bachelor of Science in Business Administration',
    'Bachelor of Science in Accountancy',
    'Bachelor of Science in Nursing',
    'Bachelor of Science in Psychology',
    'Bachelor of Science in Criminology',
    'Bachelor of Science in Hospitality Management',
    'Bachelor of Science in Civil Engineering',
    'Bachelor of Science in Mechanical Engineering',
    'Bachelor of Elementary Education',
    'Bachelor of Secondary Education',
];

const YEAR_LEVELS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Graduate'];

function RoleBadge({ role, label }: { role: string; label: string }) {
    if (role === 'super_admin') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-purple-100 px-2.5 py-0.5 text-[11px] font-bold text-purple-700">
                <ShieldCheck className="size-3" />
                {label}
            </span>
        );
    }
    if (role === 'admin') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                <Shield className="size-3" />
                {label}
            </span>
        );
    }
    if (role === 'staff') {
        return (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-700">
                <Users className="size-3" />
                {label}
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-[11px] font-bold text-blue-700">
            <GraduationCap className="size-3" />
            {label}
        </span>
    );
}

function StatusBadge({ isActive }: { isActive: boolean }) {
    if (isActive) {
        return (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                <span className="size-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Active
            </span>
        );
    }
    return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 border border-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-500">
            <span className="size-1.5 rounded-full bg-slate-400" />
            Inactive
        </span>
    );
}

/** Reusable Add / Edit User Form Modal */
function UserFormModal({
    onClose,
    editUser,
    allPermissions,
    isSuperAdmin,
}: {
    onClose: () => void;
    editUser: UserRow | null;
    allPermissions: string[];
    isSuperAdmin: boolean;
}) {
    const isEditing = !!editUser;
    const { can } = usePermission();
    const initialRole = editUser?.role ?? 'user';
    const initialRolePreset = editUser?.spatie_roles.find((role) => ROLE_PRESETS[initialRole].includes(role))
        ?? ROLE_PRESETS[initialRole][0];

    const { data, setData, post, put, processing, errors, reset } = useForm({
        name: editUser?.name ?? '',
        email: editUser?.email ?? '',
        role: initialRole,
        student_id: editUser?.student_id ?? '',
        contact_number: editUser?.contact_number ?? '',
        course_program: editUser?.course_program ?? '',
        year_level: editUser?.year_level ?? '',
        spatie_role: initialRolePreset,
        password: '',
        password_confirmation: '',
        // Use direct_permissions (individual overrides only, NOT role-inherited permissions).
        // This ensures the checkboxes only reflect what is explicitly granted to this specific
        // user beyond their role, so saving doesn't inadvertently duplicate role permissions.
        permissions: (editUser?.direct_permissions ?? []) as string[],
        is_active: editUser?.is_active ?? true,
    });

    const [showPermissions, setShowPermissions] = useState(false);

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
            put(`/users/${editUser!.id}`, {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    onClose();
                },
            });
        } else {
            post('/users', {
                preserveScroll: true,
                onSuccess: () => {
                    reset();
                    onClose();
                },
            });
        }
    }

    const availableRoles = [
        { value: 'user', label: 'Student / Borrower', icon: GraduationCap, permission: 'add users' },
        { value: 'staff', label: 'Library Staff', icon: Users, permission: 'add staff' },
        { value: 'admin', label: 'Administrator', icon: Shield, permission: 'add admins' },
        { value: 'super_admin', label: 'Super Administrator', icon: ShieldCheck, permission: null },
    ].filter((role) => (
        (isSuperAdmin && role.value === 'super_admin')
        || role.value === editUser?.role
        || isSuperAdmin
        || (role.permission !== null && can(role.permission))
    ));

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
            <div className="w-full max-w-2xl rounded-2xl border border-slate-200 bg-white shadow-2xl my-8 overflow-hidden">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-slate-100 p-5 bg-slate-50/70">
                    <div className="flex items-center gap-3">
                        <span className="flex size-9 items-center justify-center rounded-xl bg-[#ffab00]/20 text-[#ffab00]">
                            {isEditing ? <Pencil className="size-4" /> : <UserPlus className="size-4" />}
                        </span>
                        <div>
                            <h3 className="text-base font-bold text-[#10182d]">
                                {isEditing ? `Edit User: ${editUser!.name}` : 'Create New User Account'}
                            </h3>
                            <p className="text-xs text-slate-500">
                                {isEditing
                                    ? 'Update user information, assigned role, and permissions'
                                    : 'Create an account for a student, staff member, or administrator'}
                            </p>
                        </div>
                    </div>
                    <button
                        type="button"
                        onClick={onClose}
                        className="flex size-7 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                    >
                        <X className="size-3.5" />
                    </button>
                </div>

                {/* Form */}
                <form onSubmit={submit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
                    {/* Basic details */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Full Name <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="text"
                                required
                                value={data.name}
                                onChange={(e) => setData('name', e.target.value)}
                                placeholder="e.g. Maria Santos"
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all"
                            />
                            {errors.name && <p className="text-[10px] text-rose-500">{errors.name}</p>}
                        </div>

                        <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Email Address <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="email"
                                required
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                placeholder="name@library.edu"
                                className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all"
                            />
                            {errors.email && <p className="text-[10px] text-rose-500">{errors.email}</p>}
                        </div>
                    </div>

                    {/* Account Type / Role */}
                    <div className="space-y-2">
                        <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                            Account Type / Role <span className="text-rose-500">*</span>
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {availableRoles.map((r) => {
                                const Icon = r.icon;
                                const isSelected = data.role === r.value;
                                return (
                                    <button
                                        key={r.value}
                                        type="button"
                                        onClick={() => {
                                            if (r.value !== data.role) {
                                                setData('role', r.value as UserRow['role']);
                                                setData('spatie_role', ROLE_PRESETS[r.value as UserRow['role']][0]);
                                            }
                                        }}
                                        className={`flex flex-col items-center gap-1.5 p-3 rounded-xl border text-center transition-all ${
                                            isSelected
                                                ? 'border-[#ffab00] bg-[#ffab00]/10 text-[#10182d] font-bold shadow-sm'
                                                : 'border-slate-200 hover:border-slate-300 text-slate-600 bg-white'
                                        }`}
                                    >
                                        <Icon className={`size-4 ${isSelected ? 'text-[#ffab00]' : 'text-slate-400'}`} />
                                        <span className="text-xs leading-tight">{r.label}</span>
                                    </button>
                                );
                            })}
                        </div>
                        {errors.role && <p className="text-[10px] text-rose-500">{errors.role}</p>}
                    </div>

                    {/* Account Status */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {isSuperAdmin && (
                            <div className="space-y-1.5">
                                <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                    System Role Preset
                                </label>
                                <select
                                    value={data.spatie_role}
                                    onChange={(e) => setData('spatie_role', e.target.value)}
                                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400 transition-all bg-white"
                                >
                                    {ROLE_PRESETS[data.role].map((roleName) => (
                                        <option key={roleName} value={roleName}>
                                            {roleName}
                                        </option>
                                    ))}
                                </select>
                                {errors.spatie_role && <p className="text-[10px] text-rose-500">{errors.spatie_role}</p>}
                            </div>
                        )}
                        <div className="space-y-1.5">
                            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                                Account Status
                            </label>
                            <div className="flex items-center gap-3 pt-1">
                                <label className="inline-flex items-center gap-2 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={data.is_active}
                                        onChange={(e) => setData('is_active', e.target.checked)}
                                        className="size-4 rounded text-amber-500 focus:ring-amber-400 border-slate-300"
                                    />
                                    <span className="text-xs font-medium text-slate-700">
                                        {data.is_active ? 'Active (Can login & borrow)' : 'Inactive (Deactivated)'}
                                    </span>
                                </label>
                            </div>
                        </div>
                    </div>

                    {/* Student profile fields (conditionally shown for students) */}
                    {data.role === 'user' && (
                        <div className="rounded-2xl border border-blue-100 bg-blue-50/40 p-4 space-y-4">
                            <p className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                                <GraduationCap className="size-4 text-blue-600" />
                                Student / Borrower Profile Information
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div className="space-y-1">
                                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                        Student ID
                                    </label>
                                    <input
                                        type="text"
                                        value={data.student_id}
                                        onChange={(e) => setData('student_id', e.target.value)}
                                        placeholder="e.g. 2026-10492"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-amber-400"
                                    />
                                    {errors.student_id && <p className="text-[10px] text-rose-500">{errors.student_id}</p>}
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                        Contact Number
                                    </label>
                                    <input
                                        type="text"
                                        value={data.contact_number}
                                        onChange={(e) => setData('contact_number', e.target.value)}
                                        placeholder="e.g. 0912-345-6789"
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-amber-400"
                                    />
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                        Course / Program
                                    </label>
                                    <select
                                        value={data.course_program}
                                        onChange={(e) => setData('course_program', e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-amber-400"
                                    >
                                        <option value="">Select course or program</option>
                                        {COURSE_PROGRAMS.map((course) => (
                                            <option key={course} value={course}>
                                                {course}
                                            </option>
                                        ))}
                                    </select>
                                </div>

                                <div className="space-y-1">
                                    <label className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                                        Year Level
                                    </label>
                                    <select
                                        value={data.year_level}
                                        onChange={(e) => setData('year_level', e.target.value)}
                                        className="w-full rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 outline-none focus:border-amber-400"
                                    >
                                        <option value="">Select year level</option>
                                        {YEAR_LEVELS.map((lvl) => (
                                            <option key={lvl} value={lvl}>
                                                {lvl}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Password Fields */}
                    <div className="rounded-xl border border-slate-100 bg-slate-50/50 p-4 space-y-3">
                        <div className="flex items-center justify-between">
                            <label className="text-[11px] font-semibold uppercase tracking-wide text-slate-600">
                                {isEditing ? 'Change Password (Optional)' : 'Password Setup *'}
                            </label>
                            {isEditing && (
                                <span className="text-[10px] text-slate-400">Leave blank to keep existing password</span>
                            )}
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1">
                                <input
                                    type="password"
                                    required={!isEditing}
                                    value={data.password}
                                    onChange={(e) => setData('password', e.target.value)}
                                    placeholder={isEditing ? 'New password (optional)' : 'Enter password'}
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                                />
                                {errors.password && <p className="text-[10px] text-rose-500">{errors.password}</p>}
                            </div>

                            <div className="space-y-1">
                                <input
                                    type="password"
                                    required={!isEditing || !!data.password}
                                    value={data.password_confirmation}
                                    onChange={(e) => setData('password_confirmation', e.target.value)}
                                    placeholder="Confirm password"
                                    className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-400 focus:ring-1 focus:ring-amber-400"
                                />
                                {errors.password_confirmation && (
                                    <p className="text-[10px] text-rose-500">{errors.password_confirmation}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Individual Permissions (overrides on top of role) */}
                    <div className="rounded-xl border border-slate-200 overflow-hidden">
                        <button
                            type="button"
                            onClick={() => setShowPermissions((prev) => !prev)}
                            className="flex w-full items-center justify-between p-3.5 bg-slate-50 hover:bg-slate-100 transition-colors text-left"
                        >
                            <div>
                                <span className="text-xs font-bold text-slate-800">
                                    Individual Permission Overrides
                                </span>
                                <span className="ml-2 text-[10px] text-slate-400">
                                    ({(data.permissions as string[]).length} direct grant{(data.permissions as string[]).length !== 1 ? 's' : ''} beyond role)
                                </span>
                            </div>
                            {showPermissions ? (
                                <ChevronUp className="size-4 text-slate-400" />
                            ) : (
                                <ChevronDown className="size-4 text-slate-400" />
                            )}
                        </button>

                        {showPermissions && (
                            <div className="p-4 space-y-4 bg-white border-t border-slate-100">
                                {/* Role-inherited permissions info banner */}
                                {editUser && editUser.permissions.length > 0 && (
                                    <div className="rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2 text-[10px] text-blue-700">
                                        <span className="font-bold">Role permissions (read-only): </span>
                                        <span className="opacity-80">
                                            {editUser.permissions
                                                .filter(p => !(editUser.direct_permissions ?? []).includes(p))
                                                .join(', ') || 'None beyond individual grants'}
                                        </span>
                                        <p className="mt-1 opacity-60">
                                            These are inherited from the assigned system role. Use the Roles &amp; Permissions tab to change role-level defaults.
                                        </p>
                                    </div>
                                )}

                                {/* Individual override checkboxes */}
                                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 max-h-60 overflow-y-auto">
                                    {Object.entries(PERMISSION_GROUPS).map(([group, perms]) => (
                                        <div key={group} className="space-y-1.5">
                                            <p className="text-[10px] font-bold uppercase text-slate-400 border-b border-slate-100 pb-0.5">
                                                {group}
                                            </p>
                                            {perms.map((perm) => {
                                                const isChecked = (data.permissions as string[]).includes(perm);
                                                if (!allPermissions.includes(perm) || (!isSuperAdmin && !can(perm))) {
                                                    return null;
                                                }

                                                return (
                                                    <label key={perm} className="flex items-center gap-2 cursor-pointer">
                                                        <span
                                                            onClick={() => togglePerm(perm)}
                                                            className={`flex size-3.5 shrink-0 items-center justify-center rounded border transition-all ${
                                                                isChecked
                                                                    ? 'border-[#ffab00] bg-[#ffab00]'
                                                                    : 'border-slate-300 bg-white'
                                                            }`}
                                                        >
                                                            {isChecked && (
                                                                <Check className="size-2.5 text-[#10182d]" />
                                                            )}
                                                        </span>
                                                        <span className="text-[11px] select-none capitalize text-slate-700">
                                                            {perm}
                                                        </span>
                                                    </label>
                                                );
                                            })}
                                        </div>
                                    ))}
                                </div>
                                <p className="text-[10px] text-slate-400">
                                    <span className="inline-flex items-center gap-1">
                                        <span className="inline-flex size-2.5 rounded border border-amber-400 bg-amber-400 items-center justify-center"><Check className="size-1.5 text-white" /></span>
                                        = individual grant (saved to this user)
                                    </span>
                                </p>
                            </div>
                        )}
                    </div>

                    {/* Footer Buttons */}
                    <div className="flex gap-3 pt-3 border-t border-slate-100">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={processing}
                            className="flex-1 rounded-xl bg-[#ffab00] py-2.5 text-xs font-bold text-[#10182d] hover:brightness-110 disabled:opacity-50 transition-all shadow-sm"
                        >
                            {processing
                                ? isEditing
                                    ? 'Saving Changesâ€¦'
                                    : 'Creating Accountâ€¦'
                                : isEditing
                                ? 'Save Changes'
                                : 'Create User Account'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}

/** User Details Modal */
function UserDetailsModal({ user, onClose, onEdit }: { user: UserRow; onClose: () => void; onEdit: () => void }) {
    const getInitials = useInitials();

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white shadow-2xl overflow-hidden">
                {/* Header Profile banner */}
                <div className="relative bg-gradient-to-r from-[#0d162b] to-[#1c2c52] p-6 text-white">
                    <button
                        type="button"
                        onClick={onClose}
                        className="absolute top-4 right-4 flex size-7 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20 transition-colors"
                    >
                        <X className="size-3.5" />
                    </button>
                    <div className="flex items-center gap-4">
                        <Avatar className="size-16 border-2 border-[#ffab00] shadow-md">
                            <AvatarFallback className="bg-[#ffab00] text-xl font-bold text-[#10182d]">
                                {getInitials(user.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div>
                            <div className="flex items-center gap-2">
                                <h3 className="text-lg font-bold text-white">{user.name}</h3>
                                <RoleBadge role={user.role} label={user.role_label} />
                            </div>
                            <p className="text-xs text-slate-300">{user.email}</p>
                            {user.student_id && (
                                <p className="mt-1 text-[11px] text-amber-300">
                                    Student ID: <span className="font-mono font-bold">{user.student_id}</span>
                                </p>
                            )}
                        </div>
                    </div>
                </div>

                {/* Body Details */}
                <div className="p-6 space-y-5">
                    {/* Status & Stats */}
                    <div className="grid grid-cols-3 gap-3">
                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                            <p className="text-[10px] uppercase font-semibold text-slate-400">Status</p>
                            <p className="mt-1 text-xs font-bold text-slate-800">
                                <StatusBadge isActive={user.is_active} />
                            </p>
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                            <p className="text-[10px] uppercase font-semibold text-slate-400">Active Loans</p>
                            <p className="mt-1 text-sm font-bold text-amber-600">{user.active_loans_count}</p>
                        </div>
                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 text-center">
                            <p className="text-[10px] uppercase font-semibold text-slate-400">Total Borrows</p>
                            <p className="mt-1 text-sm font-bold text-blue-600">{user.total_loans_count}</p>
                        </div>
                    </div>

                    {/* Additional Profile Info */}
                    <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 space-y-2 text-xs">
                        <div className="flex justify-between py-1 border-b border-slate-200/50">
                            <span className="text-slate-500">Contact Number:</span>
                            <span className="font-semibold text-slate-800">{user.contact_number || 'None'}</span>
                        </div>
                        {user.role === 'user' && (
                            <>
                                <div className="flex justify-between py-1 border-b border-slate-200/50">
                                    <span className="text-slate-500">Course / Program:</span>
                                    <span className="font-semibold text-slate-800">{user.course_program || 'Not assigned'}</span>
                                </div>
                                <div className="flex justify-between py-1 border-b border-slate-200/50">
                                    <span className="text-slate-500">Year Level:</span>
                                    <span className="font-semibold text-slate-800">{user.year_level || 'Not assigned'}</span>
                                </div>
                            </>
                        )}
                        <div className="flex justify-between py-1 border-b border-slate-200/50">
                            <span className="text-slate-500">Date Joined:</span>
                            <span className="font-semibold text-slate-800">{user.created_at || 'â€”'}</span>
                        </div>
                        <div className="flex justify-between py-1">
                            <span className="text-slate-500">System Role:</span>
                            <div className="flex flex-wrap gap-1 justify-end">
                                {user.spatie_roles.length > 0 ? (
                                    user.spatie_roles.map((r) => (
                                        <span key={r} className="rounded-md bg-blue-100 px-2 py-0.5 text-[10px] font-semibold text-blue-800">
                                            {r}
                                        </span>
                                    ))
                                ) : (
                                    <span className="text-slate-400 italic">None</span>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Permissions list */}
                    {user.permissions.length > 0 && (
                        <div className="space-y-1.5">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400">
                                Effective Extra Permissions ({user.permissions.length})
                            </p>
                            <div className="flex flex-wrap gap-1 max-h-24 overflow-y-auto">
                                {user.permissions.map((p) => (
                                    <span key={p} className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                                        {p}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Actions */}
                    <div className="flex gap-2 pt-2">
                        <button
                            type="button"
                            onClick={onClose}
                            className="flex-1 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors"
                        >
                            Close
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                onClose();
                                onEdit();
                            }}
                            className="flex-1 rounded-xl bg-[#ffab00] py-2.5 text-xs font-bold text-[#10182d] hover:brightness-110 transition-all shadow-sm flex items-center justify-center gap-1.5"
                        >
                            <Pencil className="size-3.5" />
                            Edit User
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function UserManagementIndex({
    users,
    allRoles,
    allPermissions,
    visibleRoles,
    isSuperAdmin,
    canManageRoles,
    counts,
    filters,
}: Props) {
    const page = usePage();
    const currentUserId = (page.props.auth as any)?.user?.id;
    const { can } = usePermission();

    // Permission-based capabilities for the current logged-in user
    const canCreateAccounts = isSuperAdmin || can('add users') || can('add staff') || can('add admins');

    const [activeTab, setActiveTab] = useState<'users' | 'roles'>(
        filters.tab === 'roles' && canManageRoles ? 'roles' : 'users'
    );

    // Filter and search state
    const [search, setSearch] = useState(filters.search || '');
    const [selectedRole, setSelectedRole] = useState(filters.role || 'all');
    const [selectedStatus, setSelectedStatus] = useState(filters.status || 'all');
    const [sortBy, setSortBy] = useState(filters.sort_by || 'created_at');
    const [sortDirection, setSortDirection] = useState(filters.sort_direction || 'desc');

    const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

    // Keep search input state in sync with URL search query params on navigation / initial load
    useEffect(() => {
        setSearch(filters.search || '');
    }, [filters.search]);

    // Clean up debounce timer on component unmount
    useEffect(() => {
        return () => {
            if (debounceTimerRef.current) {
                clearTimeout(debounceTimerRef.current);
            }
        };
    }, []);

    // Modals
    const [showFormModal, setShowFormModal] = useState(false);
    const [editUser, setEditUser] = useState<UserRow | null>(null);
    const [detailsUser, setDetailsUser] = useState<UserRow | null>(null);
    const [deleteUserTarget, setDeleteUserTarget] = useState<UserRow | null>(null);
    const [isDeletingUser, setIsDeletingUser] = useState(false);
    const [statusToggleTarget, setStatusToggleTarget] = useState<UserRow | null>(null);
    const [isTogglingStatus, setIsTogglingStatus] = useState(false);

    // Roles & Permissions state
    const [expandedRole, setExpandedRole] = useState<number | null>(null);
    const [rolePerms, setRolePerms] = useState<Record<number, Set<string>>>(
        Object.fromEntries(allRoles.map((r) => [r.id, new Set(r.permissions)]))
    );
    const [savingRoleId, setSavingRoleId] = useState<number | null>(null);

    const applyFilters = useCallback((updates: Partial<typeof filters> = {}) => {
        const query = {
            search,
            role: selectedRole,
            status: selectedStatus,
            sort_by: sortBy,
            sort_direction: sortDirection,
            tab: activeTab,
            ...updates,
        };

        router.get('/users', query, {
            preserveState: true,
            preserveScroll: true,
            replace: true,
        });
    }, [search, selectedRole, selectedStatus, sortBy, sortDirection, activeTab]);

    // Debounced input handler (300ms delay) for real-time search
    const handleSearchChange = (value: string) => {
        setSearch(value);

        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }

        debounceTimerRef.current = setTimeout(() => {
            applyFilters({ search: value });
        }, 300);
    };

    function handleSearchSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        applyFilters({ search });
    }

    function handleRoleChange(newRole: string) {
        setSelectedRole(newRole);
        applyFilters({ role: newRole });
    }

    function handleStatusChange(newStatus: string) {
        setSelectedStatus(newStatus);
        applyFilters({ status: newStatus });
    }

    function handleSort(column: string) {
        const nextDirection = sortBy === column && sortDirection === 'asc' ? 'desc' : 'asc';
        setSortBy(column);
        setSortDirection(nextDirection);
        applyFilters({ sort_by: column, sort_direction: nextDirection });
    }

    function clearFilters() {
        if (debounceTimerRef.current) {
            clearTimeout(debounceTimerRef.current);
        }
        setSearch('');
        setSelectedRole('all');
        setSelectedStatus('all');
        setSortBy('created_at');
        setSortDirection('desc');
        router.get(
            '/users',
            { tab: activeTab },
            { preserveState: true, preserveScroll: true, replace: true }
        );
    }

    function openCreate() {
        setEditUser(null);
        setShowFormModal(true);
    }

    function openEdit(user: UserRow) {
        setEditUser(user);
        setShowFormModal(true);
    }

    function openDetails(user: UserRow) {
        setDetailsUser(user);
    }

    function handleToggleStatus(user: UserRow) {
        setStatusToggleTarget(user);
    }

    function confirmToggleStatus() {
        if (!statusToggleTarget) return;
        setIsTogglingStatus(true);
        router.patch(`/users/${statusToggleTarget.id}/status`, {}, {
            preserveScroll: true,
            onFinish: () => {
                setIsTogglingStatus(false);
                setStatusToggleTarget(null);
            },
        });
    }

    function handleDelete(user: UserRow) {
        if (user.active_loans_count > 0) {
            toast.error(
                `Cannot delete "${user.name}". This borrower currently has ${user.active_loans_count} active or overdue borrowed book(s). Please return all books first.`
            );
            return;
        }

        if (user.total_loans_count > 0) {
            toast.warning(
                `"${user.name}" has ${user.total_loans_count} historical borrowing record(s). To preserve library records, deactivate the account instead of permanently deleting it.`
            );
            return;
        }

        setDeleteUserTarget(user);
    }

    function confirmDeleteUser() {
        if (!deleteUserTarget) return;
        setIsDeletingUser(true);
        router.delete(`/users/${deleteUserTarget.id}`, {
            preserveScroll: true,
            onFinish: () => {
                setIsDeletingUser(false);
                setDeleteUserTarget(null);
            },
        });
    }

    // Role permission update helper
    function toggleRolePerm(roleId: number, perm: string, val: boolean) {
        setRolePerms((prev) => {
            const next = new Set(prev[roleId]);
            if (val) next.add(perm);
            else next.delete(perm);
            return { ...prev, [roleId]: next };
        });
    }

    function saveRolePermissions(role: RoleData) {
        setSavingRoleId(role.id);
        router.put(
            `/users/roles/${role.id}/permissions`,
            { permissions: Array.from(rolePerms[role.id] ?? []) },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Permissions for role "${role.name}" saved successfully.`);
                    setSavingRoleId(null);
                },
                onError: () => {
                    toast.error('Failed to save role permissions.');
                    setSavingRoleId(null);
                },
            }
        );
    }

    const hasActiveFilters = search !== '' || selectedRole !== 'all' || selectedStatus !== 'all';

    return (
        <>
            <Head title="User Management" />

            <div className="space-y-6">
                {/* â”€â”€ Page Header â”€â”€ */}
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-3.5">
                        <span className="flex size-11 items-center justify-center rounded-2xl bg-[#ffab00]/20 text-[#ffab00] shadow-sm">
                            <Users className="size-6" />
                        </span>
                        <div>
                            <h2 className="text-xl font-bold text-[#10182d]">User Management</h2>
                            <p className="text-xs text-slate-500">
                                Manage all users, staff accounts, roles, and access permissions.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                        {canCreateAccounts && (
                        <button
                            type="button"
                            onClick={openCreate}
                            className="flex items-center gap-2 rounded-xl bg-[#ffab00] px-4 py-2.5 text-xs font-bold text-[#10182d] hover:brightness-110 transition-all shadow-sm"
                        >
                            <UserPlus className="size-4" />
                            Add User
                        </button>
                        )}
                    </div>
                </div>

                {/* â”€â”€ KPI Metric Cards â”€â”€ */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Users</p>
                        <p className="mt-1 text-xl font-bold text-[#10182d]">{counts.total}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600">Active</p>
                        <p className="mt-1 text-xl font-bold text-emerald-600">{counts.active}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Inactive</p>
                        <p className="mt-1 text-xl font-bold text-slate-600">{counts.inactive}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Students</p>
                        <p className="mt-1 text-xl font-bold text-blue-600">{counts.students}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600">Library Staff</p>
                        <p className="mt-1 text-xl font-bold text-amber-600">{counts.staff}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-purple-600">Admins</p>
                        <p className="mt-1 text-xl font-bold text-purple-600">{counts.admins}</p>
                    </div>
                </div>

                {/* â”€â”€ Navigation Tabs (Users Table vs Roles & Permissions) â”€â”€ */}
                {canManageRoles && (
                    <div className="flex border-b border-slate-200 gap-6">
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('users');
                                applyFilters({ tab: 'users' });
                            }}
                            className={`flex items-center gap-2 pb-3 text-sm font-bold transition-all relative ${
                                activeTab === 'users'
                                    ? 'text-[#10182d] border-b-2 border-[#ffab00]'
                                    : 'text-slate-400 hover:text-slate-700'
                            }`}
                        >
                            <Users className="size-4" />
                            User Accounts
                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">
                                {users.total}
                            </span>
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setActiveTab('roles');
                                applyFilters({ tab: 'roles' });
                            }}
                            className={`flex items-center gap-2 pb-3 text-sm font-bold transition-all relative ${
                                activeTab === 'roles'
                                    ? 'text-[#10182d] border-b-2 border-[#ffab00]'
                                    : 'text-slate-400 hover:text-slate-700'
                            }`}
                        >
                            <ShieldCheck className="size-4" />
                            Roles &amp; Permissions
                            <span className="rounded-full bg-purple-50 px-2 py-0.5 text-[10px] text-purple-700 font-semibold">
                                {allRoles.length} Roles
                            </span>
                        </button>
                    </div>
                )}

                {/* â”€â”€ Tab Content: All Users Table â”€â”€ */}
                {activeTab === 'users' && (
                    <div className="space-y-4">
                        {/* Search and Filters Bar */}
                        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between rounded-2xl border border-slate-200 bg-white p-3 shadow-sm">
                            {/* Search Box */}
                            <form onSubmit={handleSearchSubmit} className="relative flex-1">
                                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                                <input
                                    type="text"
                                    value={search}
                                    onChange={(e) => handleSearchChange(e.target.value)}
                                    placeholder="Search by name, email, or student IDâ€¦"
                                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 pl-9 pr-3.5 py-2 text-xs text-slate-800 outline-none focus:border-amber-400 focus:bg-white focus:ring-1 focus:ring-amber-400 transition-all"
                                />
                            </form>

                            {/* Dropdown Filters */}
                            <div className="flex flex-wrap items-center gap-2">
                                {/* Role filter */}
                                <select
                                    value={selectedRole}
                                    onChange={(e) => handleRoleChange(e.target.value)}
                                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-amber-400"
                                >
                                    <option value="all">All Roles</option>
                                    {visibleRoles.includes('super_admin') && <option value="super_admin">Super Administrator</option>}
                                    {visibleRoles.includes('admin') && <option value="admin">Administrator</option>}
                                    {visibleRoles.includes('staff') && <option value="staff">Library Staff</option>}
                                    {visibleRoles.includes('user') && <option value="user">Student / Borrower</option>}
                                </select>

                                {/* Status filter */}
                                <select
                                    value={selectedStatus}
                                    onChange={(e) => handleStatusChange(e.target.value)}
                                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-amber-400"
                                >
                                    <option value="all">All Statuses</option>
                                    <option value="active">Active Only</option>
                                    <option value="inactive">Inactive Only</option>
                                </select>

                                {/* Clear Filters */}
                                {hasActiveFilters && (
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-500 hover:bg-slate-50 transition-colors"
                                        title="Reset filters"
                                    >
                                        <RotateCcw className="size-3" />
                                        Reset
                                    </button>
                                )}
                            </div>
                        </div>

                        {/* Paginated Users Table */}
                        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
                            {users.data.length === 0 ? (
                                <div className="flex flex-col items-center gap-3 py-16 text-slate-400">
                                    <Users className="size-10 opacity-30" />
                                    <p className="text-sm font-semibold text-slate-600">No user accounts found</p>
                                    <p className="text-xs text-slate-400">
                                        Try adjusting your search criteria or add a new account.
                                    </p>
                                    {hasActiveFilters && (
                                        <button
                                            type="button"
                                            onClick={clearFilters}
                                            className="mt-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-200 transition-colors"
                                        >
                                            Clear all filters
                                        </button>
                                    )}
                                </div>
                            ) : (
                                <div className="overflow-x-auto">
                                    <table className="w-full text-left text-xs">
                                        <thead>
                                            <tr className="border-b border-slate-100 bg-slate-50/80">
                                                <th
                                                    onClick={() => handleSort('name')}
                                                    className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500 cursor-pointer select-none hover:text-[#10182d]"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <span>Name &amp; Email</span>
                                                        <ArrowUpDown className="size-3 opacity-60" />
                                                    </div>
                                                </th>
                                                <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500">
                                                    Student ID
                                                </th>
                                                <th
                                                    onClick={() => handleSort('role')}
                                                    className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500 cursor-pointer select-none hover:text-[#10182d]"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <span>Account Role</span>
                                                        <ArrowUpDown className="size-3 opacity-60" />
                                                    </div>
                                                </th>
                                                <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500">
                                                    Status
                                                </th>
                                                <th
                                                    onClick={() => handleSort('created_at')}
                                                    className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500 cursor-pointer select-none hover:text-[#10182d]"
                                                >
                                                    <div className="flex items-center gap-1.5">
                                                        <span>Joined</span>
                                                        <ArrowUpDown className="size-3 opacity-60" />
                                                    </div>
                                                </th>
                                                <th className="px-5 py-3.5 font-bold uppercase tracking-wider text-slate-500 text-right">
                                                    Actions
                                                </th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {users.data.map((user) => {
                                                const isSelf = user.id === currentUserId;
                                                const isTargetSuperAdmin = user.role === 'super_admin';
                                                // Edit: requires edit users permission AND target cannot be Super Admin (unless current is Super Admin)
                                                const userType = user.role === 'staff'
                                                    ? 'staff'
                                                    : user.role === 'admin' || user.role === 'super_admin'
                                                      ? 'admins'
                                                      : 'users';
                                                const canEditThisUser = can(`edit ${userType}`) && (isSuperAdmin || !isTargetSuperAdmin);
                                                const canDeleteThisUser =
                                                    can(`delete ${userType}`) &&
                                                    !isSelf &&
                                                    (isSuperAdmin || (!isTargetSuperAdmin && user.role !== 'admin'));

                                                return (
                                                    <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                                                        {/* Name & Email */}
                                                        <td className="px-5 py-3.5">
                                                            <div className="flex items-center gap-3">
                                                                <Avatar className="size-9 shrink-0 border border-slate-200">
                                                                    <AvatarFallback className="bg-amber-100 text-xs font-bold text-amber-800">
                                                                        {user.name.slice(0, 2).toUpperCase()}
                                                                    </AvatarFallback>
                                                                </Avatar>
                                                                <div className="min-w-0">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="font-bold text-[#10182d] truncate">
                                                                            {user.name}
                                                                        </span>
                                                                        {isSelf && (
                                                                            <span className="rounded-full bg-slate-100 px-1.5 py-0.2 text-[9px] font-bold text-slate-500">
                                                                                YOU
                                                                            </span>
                                                                        )}
                                                                    </div>
                                                                    <p className="text-[11px] text-slate-400 truncate">{user.email}</p>
                                                                </div>
                                                            </div>
                                                        </td>

                                                        {/* Student ID */}
                                                        <td className="px-5 py-3.5 font-mono text-slate-600">
                                                            {user.student_id ? (
                                                                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700">
                                                                    {user.student_id}
                                                                </span>
                                                            ) : (
                                                                <span className="text-slate-300">â€”</span>
                                                            )}
                                                        </td>

                                                        {/* Account Role */}
                                                        <td className="px-5 py-3.5">
                                                            <RoleBadge role={user.role} label={user.role_label} />
                                                        </td>

                                                        {/* Status */}
                                                        <td className="px-5 py-3.5">
                                                            <StatusBadge isActive={user.is_active} />
                                                        </td>

                                                        {/* Joined Date */}
                                                        <td className="px-5 py-3.5 text-slate-400 whitespace-nowrap">
                                                            {user.created_at}
                                                        </td>

                                                        {/* Action Dropdown Menu (3 Dots) */}
                                                        <td className="px-5 py-3.5 text-right">
                                                            <div className="flex items-center justify-end">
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
                                                                    <DropdownMenuContent align="end" className="w-52">
                                                                        {/* View Details */}
                                                                        <DropdownMenuItem
                                                                            onClick={() => openDetails(user)}
                                                                            className="cursor-pointer gap-2.5 text-xs font-medium"
                                                                        >
                                                                            <Eye className="size-3.5 text-slate-500" />
                                                                            <span>View User Profile</span>
                                                                        </DropdownMenuItem>

                                                                        {/* Edit Account */}
                                                                        {canEditThisUser && (
                                                                            <DropdownMenuItem
                                                                                onClick={() => openEdit(user)}
                                                                                className="cursor-pointer gap-2.5 text-xs font-medium"
                                                                            >
                                                                                <Pencil className="size-3.5 text-slate-500" />
                                                                                <span>Edit Account &amp; Roles</span>
                                                                            </DropdownMenuItem>
                                                                        )}

                                                                        {/* Activate / Deactivate */}
                                                                        {!isSelf && canEditThisUser && (
                                                                            <DropdownMenuItem
                                                                                onClick={() => handleToggleStatus(user)}
                                                                                className="cursor-pointer gap-2.5 text-xs font-medium"
                                                                            >
                                                                                <Power className={`size-3.5 ${user.is_active ? 'text-amber-600' : 'text-emerald-600'}`} />
                                                                                <span>{user.is_active ? 'Deactivate Account' : 'Activate Account'}</span>
                                                                            </DropdownMenuItem>
                                                                        )}

                                                                        {/* Delete Account */}
                                                                        {canDeleteThisUser && (
                                                                            <>
                                                                                <DropdownMenuSeparator />
                                                                                <DropdownMenuItem
                                                                                    variant="destructive"
                                                                                    onClick={() => handleDelete(user)}
                                                                                    className="cursor-pointer gap-2.5 text-xs font-medium text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                                                                                >
                                                                                    <Trash2 className="size-3.5 text-rose-500" />
                                                                                    <span>Delete Account</span>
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

                            {/* Pagination Controls */}
                            {users.total > 0 && (
                                <div className="flex flex-col sm:flex-row items-center justify-between border-t border-slate-100 px-5 py-3.5 gap-3 bg-slate-50/50">
                                    <p className="text-xs text-slate-500">
                                        Showing <span className="font-bold text-slate-700">{users.from ?? 0}</span> to{' '}
                                        <span className="font-bold text-slate-700">{users.to ?? 0}</span> of{' '}
                                        <span className="font-bold text-slate-700">{users.total}</span> users
                                    </p>

                                    <div className="flex items-center gap-1">
                                        {users.links.map((link, idx) => {
                                            const isPrev = link.label.includes('&laquo;') || link.label.includes('Previous');
                                            const isNext = link.label.includes('&raquo;') || link.label.includes('Next');

                                            if (!link.url && (isPrev || isNext)) {
                                                return null;
                                            }

                                            return (
                                                <button
                                                    key={idx}
                                                    disabled={!link.url}
                                                    onClick={() => link.url && router.get(link.url, {}, { preserveState: true, preserveScroll: true })}
                                                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors ${
                                                        link.active
                                                            ? 'bg-[#ffab00] font-bold text-[#10182d]'
                                                            : link.url
                                                            ? 'border border-slate-200 text-slate-600 hover:bg-slate-100 bg-white'
                                                            : 'text-slate-300 cursor-not-allowed'
                                                    }`}
                                                >
                                                    {isPrev ? (
                                                        <ChevronLeft className="size-3.5" />
                                                    ) : isNext ? (
                                                        <ChevronRight className="size-3.5" />
                                                    ) : (
                                                        <span dangerouslySetInnerHTML={{ __html: link.label }} />
                                                    )}
                                                </button>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* â”€â”€ Tab Content: Roles & Permissions Section â”€â”€ */}
                {activeTab === 'roles' && canManageRoles && (
                    <div className="space-y-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-1">
                            <h3 className="text-sm font-bold text-[#10182d]">Roles &amp; Access Permissions</h3>
                            <p className="text-xs text-slate-500">
                                Configure which permissions are granted to each role. Super Admin permissions are permanent and cannot be modified.
                            </p>
                        </div>

                        <div className="grid gap-4">
                            {allRoles.map((role) => {
                                const isSuperAdminRole = role.name === 'Super Admin';
                                const isExpanded = expandedRole === role.id;
                                const currentPerms = rolePerms[role.id] ?? new Set<string>();
                                const allPermsCount = allPermissions.length;
                                const assignedCount = currentPerms.size;

                                return (
                                    <div
                                        key={role.id}
                                        className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
                                    >
                                        {/* Role Header */}
                                        <button
                                            type="button"
                                            onClick={() => setExpandedRole(isExpanded ? null : role.id)}
                                            className="flex w-full items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
                                        >
                                            <div className="flex items-center gap-3">
                                                <span
                                                    className={`flex size-9 items-center justify-center rounded-xl text-xs font-bold ${
                                                        isSuperAdminRole
                                                            ? 'bg-purple-100 text-purple-700'
                                                            : role.name === 'Admin'
                                                            ? 'bg-rose-100 text-rose-700'
                                                            : role.name === 'Librarian/Staff'
                                                            ? 'bg-amber-100 text-amber-700'
                                                            : 'bg-blue-100 text-blue-700'
                                                    }`}
                                                >
                                                    {role.name.substring(0, 2).toUpperCase()}
                                                </span>
                                                <div className="text-left">
                                                    <p className="text-sm font-bold text-[#10182d]">{role.name}</p>
                                                    <p className="text-[11px] text-slate-400">
                                                        {isSuperAdminRole
                                                            ? 'Full System Access (Unrestricted)'
                                                            : `${assignedCount} of ${allPermsCount} permissions Â· ${role.users_count} users`}
                                                    </p>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-3">
                                                {isSuperAdminRole && (
                                                    <span className="flex items-center gap-1 rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-bold text-purple-700">
                                                        <Lock className="size-2.5" />
                                                        LOCKED
                                                    </span>
                                                )}
                                                {isExpanded ? (
                                                    <ChevronUp className="size-4 text-slate-400" />
                                                ) : (
                                                    <ChevronDown className="size-4 text-slate-400" />
                                                )}
                                            </div>
                                        </button>

                                        {/* Expanded Permissions Editor */}
                                        {isExpanded && (
                                            <div className="border-t border-slate-100 px-5 py-5 space-y-5 bg-slate-50/40">
                                                {isSuperAdminRole && (
                                                    <div className="rounded-xl bg-purple-50 border border-purple-200 px-4 py-3 text-xs text-purple-800 flex items-center gap-2">
                                                        <Lock className="size-4 shrink-0 text-purple-600" />
                                                        <span>
                                                            The Super Admin role holds full unrestricted administrative rights across all modules.
                                                        </span>
                                                    </div>
                                                )}

                                                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                                    {Object.entries(PERMISSION_GROUPS).map(([group, perms]) => (
                                                        <div key={group} className="space-y-2">
                                                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 border-b border-slate-200 pb-1">
                                                                {group}
                                                            </p>
                                                            <div className="space-y-1.5">
                                                                {perms.map((perm) => (
                                                                    <label
                                                                        key={perm}
                                                                        className={`flex items-center gap-2 ${
                                                                            isSuperAdminRole
                                                                                ? 'cursor-not-allowed opacity-60'
                                                                                : 'cursor-pointer'
                                                                        }`}
                                                                    >
                                                                        <span
                                                                            onClick={() =>
                                                                                !isSuperAdminRole &&
                                                                                toggleRolePerm(
                                                                                    role.id,
                                                                                    perm,
                                                                                    !currentPerms.has(perm)
                                                                                )
                                                                            }
                                                                            className={`flex size-4 shrink-0 items-center justify-center rounded border transition-all ${
                                                                                currentPerms.has(perm)
                                                                                    ? 'border-[#ffab00] bg-[#ffab00]'
                                                                                    : 'border-slate-300 bg-white'
                                                                            }`}
                                                                        >
                                                                            {currentPerms.has(perm) && (
                                                                                <Check className="size-3 text-[#10182d]" />
                                                                            )}
                                                                        </span>
                                                                        <span className="text-xs text-slate-700 select-none capitalize">
                                                                            {perm}
                                                                        </span>
                                                                    </label>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    ))}
                                                </div>

                                                {!isSuperAdminRole && (
                                                    <div className="flex justify-end pt-3 border-t border-slate-200">
                                                        <button
                                                            type="button"
                                                            disabled={savingRoleId === role.id}
                                                            onClick={() => saveRolePermissions(role)}
                                                            className="flex items-center gap-2 rounded-xl bg-[#ffab00] px-5 py-2 text-xs font-bold text-[#10182d] hover:brightness-110 disabled:opacity-50 transition-all shadow-sm"
                                                        >
                                                            <Save className="size-3.5" />
                                                            {savingRoleId === role.id ? 'Savingâ€¦' : `Save ${role.name} Permissions`}
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                )}
            </div>

            {/* Reusable Create / Edit User Modal */}
            {showFormModal && (
                <UserFormModal
                    onClose={() => {
                        setShowFormModal(false);
                        setEditUser(null);
                    }}
                    editUser={editUser}
                    allPermissions={allPermissions}
                    isSuperAdmin={isSuperAdmin}
                />
            )}

            {/* View User Details Modal */}
            {detailsUser && (
                <UserDetailsModal
                    user={detailsUser}
                    onClose={() => setDetailsUser(null)}
                    onEdit={() => openEdit(detailsUser)}
                />
            )}

            {/* ── Floating Delete User Warning Dialog ── */}
            <ConfirmActionDialog
                open={!!deleteUserTarget}
                onOpenChange={(open) => !open && setDeleteUserTarget(null)}
                variant="danger"
                icon={Trash2}
                badgeText="Move to Trash"
                title="Are you sure you want to delete this user?"
                itemName={deleteUserTarget?.name}
                itemDetails={`Email: ${deleteUserTarget?.email} · Role: ${deleteUserTarget?.role_label}`}
                description="This user account will be soft-deleted and moved to the Trash. Authorized administrators can restore or permanently delete it from the Trash page."
                warningNote="The user will immediately be barred from signing into the system while their account is in the Trash."
                confirmText="Yes, Move to Trash"
                cancelText="Keep Account"
                loading={isDeletingUser}
                onConfirm={confirmDeleteUser}
            />

            {/* ── Floating Toggle Status Dialog ── */}
            <ConfirmActionDialog
                open={!!statusToggleTarget}
                onOpenChange={(open) => !open && setStatusToggleTarget(null)}
                variant={statusToggleTarget?.is_active ? 'warning' : 'success'}
                icon={Power}
                badgeText={statusToggleTarget?.is_active ? 'Deactivate Account' : 'Activate Account'}
                title={statusToggleTarget?.is_active ? 'Deactivate this user account?' : 'Activate this user account?'}
                itemName={statusToggleTarget?.name}
                itemDetails={`Email: ${statusToggleTarget?.email} · Role: ${statusToggleTarget?.role_label}`}
                description={
                    statusToggleTarget?.is_active
                        ? 'Deactivating this user will prevent them from signing in and borrowing books until reactivated.'
                        : 'Activating this user will restore full sign-in and library access privileges.'
                }
                warningNote={
                    statusToggleTarget?.is_active
                        ? 'Active sessions for this account will be invalidated.'
                        : 'The user will be able to sign in immediately.'
                }
                confirmText={statusToggleTarget?.is_active ? 'Yes, Deactivate' : 'Yes, Activate'}
                cancelText="Cancel"
                loading={isTogglingStatus}
                onConfirm={confirmToggleStatus}
            />
        </>
    );
}

UserManagementIndex.layout = (page: React.ReactNode) => (
    <AuthenticatedLayout>{page}</AuthenticatedLayout>
);
