import { usePage } from '@inertiajs/react';
import type { Auth } from '@/types/auth';

/**
 * Returns a `can(permission)` function that checks whether the currently
 * authenticated user has the given Spatie permission.
 *
 * Permissions are resolved server-side (role permissions + direct user
 * permissions) and shared via Inertia's auth.user.permissions array.
 * This hook simply reads that array — all enforcement still happens on
 * the backend. The UI uses this only to show/hide controls.
 *
 * Usage:
 *   const { can, isSuperAdmin, isAdmin, isStaff } = usePermission();
 *   if (can('delete users')) { ... }
 */
export function usePermission() {
    const page = usePage();
    const user = (page.props as { auth?: Auth | null }).auth?.user ?? null;

    const isSuperAdmin = user?.is_super_admin ?? user?.role === 'super_admin';
    const isAdmin = user?.is_admin ?? (user?.role === 'admin' || user?.role === 'super_admin');
    const isStaff = user?.is_staff ?? user?.role === 'staff';

    /**
     * Check whether the current user has `permission`.
     *
     * Super Admin always returns true (they have all permissions via Spatie).
     * For everyone else, the permission must appear in the `permissions` array
     * that the backend shares for the authenticated user.
     */
    function can(permission: string): boolean {
        if (isSuperAdmin) return true;
        const perms = user?.permissions ?? [];
        return perms.includes(permission);
    }

    return { can, isSuperAdmin, isAdmin, isStaff };
}
