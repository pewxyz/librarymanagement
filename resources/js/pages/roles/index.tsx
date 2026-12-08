import { Head, router, usePage } from '@inertiajs/react';
import { useState } from 'react';
import { Shield, ChevronDown, ChevronUp, Check, Save } from 'lucide-react';
import { toast } from 'sonner';
import type { LibraryStats } from '@/types';

type RoleData = {
    id: number;
    name: string;
    permissions: string[];
    users_count: number;
};

type Props = {
    roles: RoleData[];
    allPermissions: string[];
    stats?: LibraryStats;
};

const PERMISSION_GROUPS: Record<string, string[]> = {
    'Dashboard':   ['view dashboard'],
    'Books':       ['view books', 'add books', 'edit books', 'delete books'],
    'Users':       ['view users', 'add users', 'edit users', 'delete users'],
    'Borrowing':   ['process borrow', 'process return', 'view borrowers'],
    'Reports':     ['view reports'],
    'Staff':       ['view staff', 'add staff', 'edit staff', 'delete staff'],
    'Admin Mgmt':  ['view admins', 'add admins', 'edit admins', 'delete admins'],
    'Roles & Permissions': ['view roles', 'create roles', 'edit roles', 'delete roles', 'manage permissions'],
    'Settings':    ['manage settings'],
    'Trash Management': ['view trash', 'restore trash', 'permanently delete trash', 'empty trash'],
};

function PermissionToggle({
    perm,
    checked,
    disabled,
    onChange,
}: {
    perm: string;
    checked: boolean;
    disabled: boolean;
    onChange: (perm: string, val: boolean) => void;
}) {
    return (
        <label className={`flex items-center gap-2 cursor-pointer ${disabled ? 'opacity-40 cursor-not-allowed' : ''}`}>
            <span
                role="checkbox"
                aria-checked={checked}
                onClick={() => !disabled && onChange(perm, !checked)}
                className={`flex size-4 shrink-0 items-center justify-center rounded border transition-all ${
                    checked
                        ? 'border-[#ffab00] bg-[#ffab00]'
                        : 'border-slate-300 bg-white'
                }`}
            >
                {checked && <Check className="size-3 text-[#10182d]" />}
            </span>
            <span className="text-xs text-slate-700 select-none capitalize">{perm}</span>
        </label>
    );
}

export default function RolesIndex({ roles, allPermissions }: Props) {
    const [expandedRole, setExpandedRole] = useState<number | null>(null);
    const [rolePerms, setRolePerms] = useState<Record<number, Set<string>>>(
        Object.fromEntries(roles.map((r) => [r.id, new Set(r.permissions)]))
    );
    const [saving, setSaving] = useState<number | null>(null);

    function togglePerm(roleId: number, perm: string, val: boolean) {
        setRolePerms((prev) => {
            const next = new Set(prev[roleId]);
            if (val) next.add(perm);
            else next.delete(perm);
            return { ...prev, [roleId]: next };
        });
    }

    function savePermissions(role: RoleData) {
        setSaving(role.id);
        router.put(
            `/roles/${role.id}/permissions`,
            { permissions: Array.from(rolePerms[role.id] ?? []) },
            {
                preserveScroll: true,
                onSuccess: () => {
                    toast.success(`Permissions for "${role.name}" saved.`);
                    setSaving(null);
                },
                onError: () => {
                    toast.error('Failed to save permissions.');
                    setSaving(null);
                },
            }
        );
    }

    return (
        <>
            <Head title="Roles & Permissions" />

            <div className="space-y-6">
                {/* Page header */}
                <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-xl bg-[#ffab00]/20 text-[#ffab00]">
                        <Shield className="size-5" />
                    </span>
                    <div>
                        <h2 className="text-lg font-bold text-[#10182d]">Roles &amp; Permissions</h2>
                        <p className="text-xs text-slate-500">Manage what each role can access. Super Admin always has full access.</p>
                    </div>
                </div>

                {/* Role cards */}
                <div className="grid gap-4">
                    {roles.map((role) => {
                        const isSuperAdminRole = role.name === 'Super Admin';
                        const isExpanded = expandedRole === role.id;
                        const currentPerms = rolePerms[role.id] ?? new Set<string>();
                        const allPermsForRole = allPermissions.length;
                        const assignedCount = currentPerms.size;

                        return (
                            <div
                                key={role.id}
                                className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden"
                            >
                                {/* Card header */}
                                <button
                                    type="button"
                                    className="flex w-full items-center justify-between px-5 py-4 hover:bg-slate-50 transition-colors"
                                    onClick={() => setExpandedRole(isExpanded ? null : role.id)}
                                >
                                    <div className="flex items-center gap-3">
                                        <span className={`flex size-8 items-center justify-center rounded-lg text-xs font-bold ${
                                            isSuperAdminRole
                                                ? 'bg-purple-100 text-purple-700'
                                                : role.name === 'Admin'
                                                ? 'bg-rose-100 text-rose-700'
                                                : role.name === 'Librarian/Staff'
                                                ? 'bg-amber-100 text-amber-700'
                                                : 'bg-slate-100 text-slate-600'
                                        }`}>
                                            {role.name.substring(0, 2).toUpperCase()}
                                        </span>
                                        <div className="text-left">
                                            <p className="text-sm font-semibold text-[#10182d]">{role.name}</p>
                                            <p className="text-[10px] text-slate-400">
                                                {isSuperAdminRole
                                                    ? 'Full access â€” cannot be restricted'
                                                    : `${assignedCount} / ${allPermsForRole} permissions Â· ${role.users_count} users`}
                                            </p>
                                        </div>
                                    </div>
                                    <div className="flex items-center gap-3">
                                        {isSuperAdminRole && (
                                            <span className="rounded-full bg-purple-100 px-2 py-0.5 text-[10px] font-semibold text-purple-700">
                                                LOCKED
                                            </span>
                                        )}
                                        {isExpanded
                                            ? <ChevronUp className="size-4 text-slate-400" />
                                            : <ChevronDown className="size-4 text-slate-400" />}
                                    </div>
                                </button>

                                {/* Expanded permission editor */}
                                {isExpanded && (
                                    <div className="border-t border-slate-100 px-5 py-4 space-y-5">
                                        {isSuperAdminRole && (
                                            <div className="rounded-xl bg-purple-50 border border-purple-100 px-4 py-3 text-xs text-purple-700">
                                                ðŸ”’ The Super Admin role has unrestricted access to all features and cannot be modified here.
                                            </div>
                                        )}
                                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                                            {Object.entries(PERMISSION_GROUPS).map(([group, perms]) => (
                                                <div key={group} className="space-y-2">
                                                    <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 border-b border-slate-100 pb-1">
                                                        {group}
                                                    </p>
                                                    <div className="space-y-1.5">
                                                        {perms.map((perm) => (
                                                            <PermissionToggle
                                                                key={perm}
                                                                perm={perm}
                                                                checked={currentPerms.has(perm)}
                                                                disabled={isSuperAdminRole}
                                                                onChange={(p, val) => togglePerm(role.id, p, val)}
                                                            />
                                                        ))}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>

                                        {!isSuperAdminRole && (
                                            <div className="flex justify-end pt-2">
                                                <button
                                                    type="button"
                                                    disabled={saving === role.id}
                                                    onClick={() => savePermissions(role)}
                                                    className="flex items-center gap-2 rounded-xl bg-[#ffab00] px-5 py-2 text-xs font-bold text-[#10182d] hover:brightness-110 disabled:opacity-50 transition-all"
                                                >
                                                    <Save className="size-3.5" />
                                                    {saving === role.id ? 'Savingâ€¦' : 'Save Permissions'}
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
        </>
    );
}
