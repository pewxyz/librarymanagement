<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class StaffController extends Controller
{
    /**
     * Display the staff/user management page.
     * Accessible to Admin and Super Admin.
     */
    public function index(Request $request): Response
    {
        $currentUser = $request->user();

        // Super Admin can see all non-super-admin users
        // Admin can see only staff and regular users (not other admins unless they have view admins perm)
        $query = User::query()->with('roles');

        if ($currentUser->isSuperAdmin()) {
            // Super Admin sees everyone except themselves in this management view
            $query->where('id', '!=', $currentUser->id);
        } else {
            // Admin sees staff and users only (not super_admin or other admins)
            $query->whereIn('role', ['staff', 'user']);
        }

        $users = $query->latest()->get()->map(fn (User $user) => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'role_label' => $user->getRoleLabel(),
            'spatie_roles' => $user->getRoleNames()->values(),
            'permissions' => $user->getAllPermissions()->pluck('name')->values(),
            'created_at' => $user->created_at?->toDateString(),
        ]);

        $allRoles = Role::all()->map(fn (Role $role) => [
            'id' => $role->id,
            'name' => $role->name,
        ]);

        // Filter out Super Admin role for non-super-admins
        if (! $currentUser->isSuperAdmin()) {
            $allRoles = $allRoles->filter(fn ($r) => $r['name'] !== 'Super Admin')->values();
        }

        $allPermissions = Permission::all()->pluck('name')->values();

        return Inertia::render('staff/index', [
            'users' => $users,
            'allRoles' => $allRoles,
            'allPermissions' => $allPermissions,
            'isSuperAdmin' => $currentUser->isSuperAdmin(),
        ]);
    }

    /**
     * Create a new staff / admin / user account.
     * Admin can create staff. Super Admin can create admin and staff.
     */
    public function store(Request $request): RedirectResponse
    {
        $currentUser = $request->user();

        // Determine which roles the current user is allowed to create
        $allowedRoles = $currentUser->isSuperAdmin()
            ? ['admin', 'staff', 'user']
            : ['staff', 'user'];

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)],
            'role' => ['required', Rule::in($allowedRoles)],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
            'permissions' => ['array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')],
        ], [
            'email.unique' => 'This email address is already registered.',
            'role.in' => 'You are not authorized to assign that role.',
        ]);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
        ]);

        // Assign the corresponding Spatie role
        $spatiRoleName = match ($validated['role']) {
            'admin' => 'Admin',
            'staff' => 'Librarian/Staff',
            default => null,
        };

        if ($spatiRoleName) {
            $user->assignRole($spatiRoleName);
        }

        // Assign any extra individual permissions
        if (! empty($validated['permissions'])) {
            $user->givePermissionTo($validated['permissions']);
        }

        return back()->with('success', "Account for \"{$user->name}\" created successfully.");
    }

    /**
     * Update a user's role and permissions.
     * Admin can edit staff. Super Admin can edit admin and staff.
     */
    public function update(Request $request, User $user): RedirectResponse
    {
        $currentUser = $request->user();

        // Security: prevent privilege escalation
        // A user must not be able to edit themselves this way
        if ($currentUser->id === $user->id) {
            return back()->with('error', 'You cannot modify your own role or permissions through this interface.');
        }

        // Admin cannot modify Super Admin accounts
        if (! $currentUser->isSuperAdmin() && $user->isSuperAdmin()) {
            return back()->with('error', 'You are not authorized to modify a Super Admin account.');
        }

        // Determine which roles current user can assign
        $allowedRoles = $currentUser->isSuperAdmin()
            ? ['admin', 'staff', 'user']
            : ['staff', 'user'];

        $validated = $request->validate([
            'role' => ['required', Rule::in($allowedRoles)],
            'permissions' => ['array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')],
        ], [
            'role.in' => 'You are not authorized to assign that role.',
        ]);

        // Update legacy role column
        $user->update(['role' => $validated['role']]);

        // Sync Spatie role
        $spatiRoleName = match ($validated['role']) {
            'admin' => 'Admin',
            'staff' => 'Librarian/Staff',
            default => null,
        };

        $user->syncRoles($spatiRoleName ? [$spatiRoleName] : []);

        // Sync individual permissions
        $user->syncPermissions($validated['permissions'] ?? []);

        // Clear Spatie cache
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', "Account for \"{$user->name}\" updated successfully.");
    }

    /**
     * Delete a user account.
     * Admin can delete staff. Super Admin can delete admin and staff.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        $currentUser = $request->user();

        // Cannot delete yourself
        if ($currentUser->id === $user->id) {
            return back()->with('error', 'You cannot delete your own account.');
        }

        // Admin cannot delete Super Admin
        if (! $currentUser->isSuperAdmin() && $user->isSuperAdmin()) {
            return back()->with('error', 'You are not authorized to delete a Super Admin account.');
        }

        // Admin can only delete staff
        if (! $currentUser->isSuperAdmin() && $user->role === 'admin') {
            return back()->with('error', 'Admins cannot delete other Admin accounts.');
        }

        $name = $user->name;
        $user->delete();

        return back()->with('success', "Account for \"{$name}\" deleted successfully.");
    }
}
