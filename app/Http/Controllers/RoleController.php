<?php

namespace App\Http\Controllers;

use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RoleController extends Controller
{
    /**
     * List all roles with their permissions.
     * Super Admin only.
     */
    public function index(): Response
    {
        $roles = Role::with('permissions')->get()->map(fn (Role $role) => [
            'id' => $role->id,
            'name' => $role->name,
            'permissions' => $role->permissions->pluck('name')->values(),
            'users_count' => $role->users()->count(),
        ]);

        $allPermissions = Permission::all()->pluck('name')->values();

        return Inertia::render('roles/index', [
            'roles' => $roles,
            'allPermissions' => $allPermissions,
        ]);
    }

    /**
     * Update a role's permissions.
     * Super Admin only.
     */
    public function updatePermissions(Request $request, Role $role): RedirectResponse
    {
        // Prevent modification of Super Admin role permissions directly
        if ($role->name === 'Super Admin') {
            return back()->with('error', 'Super Admin permissions cannot be modified directly.');
        }

        $validated = $request->validate([
            'permissions' => ['array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')],
        ]);

        $role->syncPermissions($validated['permissions'] ?? []);

        // Clear Spatie cache
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', "Permissions for \"{$role->name}\" updated successfully.");
    }
}
