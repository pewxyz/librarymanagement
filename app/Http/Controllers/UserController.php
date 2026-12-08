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

class UserController extends Controller
{
    /**
     * Display the unified User Management page.
     * Displays every account (Super Admin, Admin, Staff, Student) in one
     * searchable, filterable, and paginated table.
     */
    public function index(Request $request): Response
    {
        $currentUser = $request->user();
        $visibleRoles = $this->visibleAccountRoles($currentUser);
        $canManageAccounts = collect(['add', 'edit', 'delete'])
            ->flatMap(fn (string $action): array => array_map(
                fn (string $category): string => "{$action} {$category}",
                ['users', 'staff', 'admins'],
            ))
            ->contains(fn (string $permission): bool => $currentUser->hasAccountPermission($permission));

        abort_unless($currentUser->isSuperAdmin() || $visibleRoles !== [] || $canManageAccounts, 403);

        $filters = [
            'search' => trim((string) $request->input('search', '')),
            'role' => (string) $request->input('role', 'all'),
            'status' => (string) $request->input('status', 'all'),
            'sort_by' => (string) $request->input('sort_by', 'created_at'),
            'sort_direction' => strtolower((string) $request->input('sort_direction', 'desc')) === 'asc' ? 'asc' : 'desc',
            'tab' => (string) $request->input('tab', 'users'),
        ];

        $query = User::query()
            ->with(['roles', 'permissions'])
            ->withCount([
                'loans as active_loans_count' => fn ($q) => $q->whereIn('status', ['active', 'overdue']),
                'loans as total_loans_count',
            ])
            ->filter($filters);

        // Regular admin: cannot see/manage super admins unless they are super admin themselves
        if (! $currentUser->isSuperAdmin()) {
            $query->whereIn('role', $visibleRoles);
        }

        // Sorting
        $allowedSorts = ['name', 'created_at', 'role'];
        if (in_array($filters['sort_by'], $allowedSorts, true)) {
            $query->orderBy($filters['sort_by'], $filters['sort_direction']);
        } else {
            $query->latest();
        }

        $users = $query->paginate(15)->withQueryString();

        $users->through(fn (User $user) => [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role,
            'role_label' => $user->getRoleLabel(),
            'is_active' => (bool) ($user->is_active ?? true),
            'student_id' => $user->student_id,
            'contact_number' => $user->contact_number,
            'course_program' => $user->course_program,
            'year_level' => $user->year_level,
            'spatie_roles' => $user->getRoleNames()->values(),
            // All effective permissions (role + direct) — used for display in the Details modal
            'permissions' => $user->getAccountPermissions()->pluck('name')->values(),
            // Only permissions directly assigned to this specific user (not inherited via role)
            // Used by the Edit modal so checkboxes reflect individual overrides only
            'direct_permissions' => $user->getDirectPermissions()->pluck('name')->values(),
            'active_loans_count' => $user->active_loans_count,
            'total_loans_count' => $user->total_loans_count,
            'created_at' => $user->created_at?->format('M d, Y'),
            'created_at_raw' => $user->created_at?->toIso8601String(),
        ]);

        // Spatie Roles and Permissions data
        $allRoles = $currentUser->isSuperAdmin()
            ? Role::with('permissions')->get()->map(fn (Role $role) => [
                'id' => $role->id,
                'name' => $role->name,
                'permissions' => $role->permissions->pluck('name')->values(),
                'users_count' => $role->users()->count(),
            ])
            : collect();

        $allPermissions = Permission::all()->pluck('name')->values();

        // Summary counts for quick metrics bar
        $countsQuery = User::query();
        if (! $currentUser->isSuperAdmin()) {
            $countsQuery->whereIn('role', $visibleRoles);
        }

        $counts = [
            'total' => (clone $countsQuery)->count(),
            'active' => (clone $countsQuery)->where('is_active', true)->count(),
            'inactive' => (clone $countsQuery)->where('is_active', false)->count(),
            'students' => (clone $countsQuery)->where('role', 'user')->count(),
            'staff' => (clone $countsQuery)->where('role', 'staff')->count(),
            'admins' => (clone $countsQuery)->whereIn('role', ['admin', 'super_admin'])->count(),
        ];

        return Inertia::render('users/index', [
            'users' => $users,
            'allRoles' => $allRoles,
            'allPermissions' => $allPermissions,
            'visibleRoles' => $currentUser->isSuperAdmin()
                ? ['super_admin', 'admin', 'staff', 'user']
                : $visibleRoles,
            'isSuperAdmin' => $currentUser->isSuperAdmin(),
            'canManageRoles' => $currentUser->isSuperAdmin(),
            'counts' => $counts,
            'filters' => $filters,
        ]);
    }

    /**
     * Create a new user account of any type (Super Admin, Admin, Staff, Student).
     */
    public function store(Request $request): RedirectResponse
    {
        $currentUser = $request->user();

        $allowedRoles = $this->permittedAccountRoles($currentUser, 'add');
        abort_unless($allowedRoles !== [], 403, 'You do not have permission to create these accounts.');

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)],
            'role' => ['required', Rule::in($allowedRoles)],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
            'student_id' => ['nullable', 'string', 'max:50', Rule::unique(User::class)],
            'contact_number' => ['nullable', 'string', 'max:50'],
            'course_program' => ['nullable', 'string', 'max:255'],
            'year_level' => ['nullable', 'string', 'max:50'],
            'spatie_role' => ['nullable', 'string', Rule::exists('roles', 'name')],
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'email.unique' => 'This email address is already registered.',
            'student_id.unique' => 'This Student ID is already assigned to another user.',
            'role.in' => 'You are not authorized to assign this role.',
        ]);

        $defaultSpatieRoleName = $this->defaultSpatieRoleName($validated['role']);
        $allowedSpatieRoles = $currentUser->isSuperAdmin()
            ? User::compatiblePermissionRoles($validated['role'])
            : [$defaultSpatieRoleName];
        if (($validated['spatie_role'] ?? null) !== null && ! in_array($validated['spatie_role'], $allowedSpatieRoles, true)) {
            return back()->withErrors(['spatie_role' => 'The system role preset is not compatible with this account type.']);
        }

        $this->authorizeDirectPermissions($currentUser, $validated['permissions'] ?? []);

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
            'student_id' => $validated['role'] === 'user' ? ($validated['student_id'] ?? null) : null,
            'contact_number' => $validated['contact_number'] ?? null,
            'course_program' => $validated['role'] === 'user' ? ($validated['course_program'] ?? null) : null,
            'year_level' => $validated['role'] === 'user' ? ($validated['year_level'] ?? null) : null,
            'is_active' => $validated['is_active'] ?? true,
        ]);

        $spatieRoleName = $currentUser->isSuperAdmin()
            ? ($validated['spatie_role'] ?? $defaultSpatieRoleName)
            : $defaultSpatieRoleName;
        if ($spatieRoleName && Role::where('name', $spatieRoleName)->exists()) {
            $user->syncRoles([$spatieRoleName]);
        }

        // Assign additional individual permissions if specified
        if (! empty($validated['permissions'])) {
            $user->givePermissionTo($validated['permissions']);
        }

        // Clear Spatie cache
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', "Account for \"{$user->name}\" created successfully.");
    }

    /**
     * Update an existing user account.
     */
    public function update(Request $request, User $user): RedirectResponse
    {
        $currentUser = $request->user();

        $this->authorizeAccount($currentUser, 'edit', $user);

        // Protection: Admin cannot modify Super Admin
        if (! $currentUser->isSuperAdmin() && $user->isSuperAdmin()) {
            return back()->with('error', 'You are not authorized to modify a Super Admin account.');
        }

        // Protection: Super Admin cannot downgrade their own role to prevent self-lockout
        if ($currentUser->id === $user->id && $currentUser->isSuperAdmin() && $request->input('role') !== 'super_admin') {
            return back()->with('error', 'You cannot downgrade your own Super Administrator role.');
        }

        $allowedRoles = array_values(array_unique([
            $user->role,
            ...$this->permittedAccountRoles($currentUser, 'add'),
        ]));

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)->ignore($user->id)],
            'role' => ['required', Rule::in($allowedRoles)],
            'password' => ['nullable', 'string', Password::default(), 'confirmed'],
            'student_id' => ['nullable', 'string', 'max:50', Rule::unique(User::class)->ignore($user->id)],
            'contact_number' => ['nullable', 'string', 'max:50'],
            'course_program' => ['nullable', 'string', 'max:255'],
            'year_level' => ['nullable', 'string', 'max:50'],
            'spatie_role' => ['nullable', 'string', Rule::exists('roles', 'name')],
            'permissions' => ['nullable', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')],
            'is_active' => ['nullable', 'boolean'],
        ], [
            'email.unique' => 'This email address is already in use.',
            'student_id.unique' => 'This Student ID is already assigned to another user.',
            'role.in' => 'You are not authorized to assign this role.',
        ]);

        $defaultSpatieRoleName = $this->defaultSpatieRoleName($validated['role']);
        $allowedSpatieRoles = $currentUser->isSuperAdmin()
            ? User::compatiblePermissionRoles($validated['role'])
            : [$defaultSpatieRoleName];
        if (($validated['spatie_role'] ?? null) !== null && ! in_array($validated['spatie_role'], $allowedSpatieRoles, true)) {
            return back()->withErrors(['spatie_role' => 'The system role preset is not compatible with this account type.']);
        }

        if ($validated['role'] !== $user->role && ! $currentUser->isSuperAdmin()) {
            abort_unless(
                $currentUser->hasAccountPermission($this->permissionForAccount('add', $validated['role'])),
                403,
                'You do not have permission to assign this account role.',
            );
        }

        $existingDirectPermissions = $user->getDirectPermissions()->pluck('name')->all();
        $this->authorizeDirectPermissions(
            $currentUser,
            $validated['permissions'] ?? $existingDirectPermissions,
            $existingDirectPermissions,
        );

        $roleChanged = $user->role !== $validated['role'];

        $updateData = [
            'name' => $validated['name'],
            'email' => $validated['email'],
            'role' => $validated['role'],
            'student_id' => $validated['role'] === 'user' ? ($validated['student_id'] ?? null) : null,
            'contact_number' => $validated['contact_number'] ?? null,
            'course_program' => $validated['role'] === 'user' ? ($validated['course_program'] ?? null) : null,
            'year_level' => $validated['role'] === 'user' ? ($validated['year_level'] ?? null) : null,
            'is_active' => $validated['is_active'] ?? $user->is_active,
        ];

        // Conditional password update
        if (! empty($validated['password'])) {
            $updateData['password'] = Hash::make($validated['password']);
        }

        $user->update($updateData);

        // Sync Spatie role
        $spatieRoleName = $currentUser->isSuperAdmin()
            ? ($validated['spatie_role'] ?? $defaultSpatieRoleName)
            : $defaultSpatieRoleName;

        if ($roleChanged || $currentUser->isSuperAdmin()) {
            $user->syncRoles(
                $spatieRoleName && Role::where('name', $spatieRoleName)->exists()
                    ? [$spatieRoleName]
                    : [],
            );
        }

        // Sync individual permissions
        if (isset($validated['permissions'])) {
            $preservedPermissions = $currentUser->isSuperAdmin()
                ? []
                : array_diff($existingDirectPermissions, $currentUser->getAccountPermissions()->pluck('name')->all());
            $permissions = array_values(array_unique([
                ...$validated['permissions'],
                ...$preservedPermissions,
            ]));

            $user->syncPermissions($permissions);
        }

        // Clear Spatie cache
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', "Account for \"{$user->name}\" updated successfully.");
    }

    /**
     * Activate or deactivate a user account.
     */
    public function toggleStatus(Request $request, User $user): RedirectResponse
    {
        $currentUser = $request->user();

        $this->authorizeAccount($currentUser, 'edit', $user);

        // Cannot deactivate yourself
        if ($currentUser->id === $user->id) {
            return back()->with('error', 'You cannot deactivate your own account.');
        }

        // Prevent deactivating the last active Super Admin
        if ($user->isSuperAdmin() && $user->is_active) {
            $activeSuperAdmins = User::where('role', 'super_admin')
                ->where('is_active', true)
                ->count();

            if ($activeSuperAdmins <= 1) {
                return back()->with('error', 'Cannot deactivate the last active Super Administrator.');
            }
        }

        $newStatus = ! $user->is_active;
        $user->update(['is_active' => $newStatus]);

        $statusLabel = $newStatus ? 'activated' : 'deactivated';

        return back()->with('success', "Account for \"{$user->name}\" has been {$statusLabel}.");
    }

    /**
     * Delete a user account, subject to library safety rules and role protections.
     */
    public function destroy(Request $request, User $user): RedirectResponse
    {
        $currentUser = $request->user();

        // 1. Cannot delete own account from user management
        if ($currentUser->id === $user->id) {
            return back()->with('error', 'You cannot delete your own account from here.');
        }

        $this->authorizeAccount($currentUser, 'delete', $user);

        // Cannot delete the last Super Admin in the system.
        if ($user->isSuperAdmin()) {
            $superAdminCount = User::where('role', 'super_admin')->count();
            if ($superAdminCount <= 1) {
                return back()->with('error', 'Cannot delete the only Super Administrator account in the system.');
            }
        }

        // 6. Active loans check: borrower cannot be deleted with active or overdue books
        $activeLoansCount = $user->loans()->whereIn('status', ['active', 'overdue'])->count();
        if ($activeLoansCount > 0) {
            return back()->with('error', "Cannot delete \"{$user->name}\". This account has {$activeLoansCount} active or overdue borrowed book(s). Please process returns first.");
        }

        // 7. Preservation of library history: prefer deactivation if user has historical records
        $totalLoansCount = $user->loans()->count();
        if ($totalLoansCount > 0) {
            return back()->with('error', "This user has {$totalLoansCount} historical circulation record(s). To preserve library records, deactivate the account instead of permanently deleting it.");
        }

        $name = $user->name;
        $user->delete();

        return back()->with('success', "Account for \"{$name}\" was successfully deleted.");
    }

    /**
     * @return list<string>
     */
    private function visibleAccountRoles(User $user): array
    {
        return array_values(array_filter(
            ['user', 'staff', 'admin'],
            fn (string $role): bool => $user->hasAccountPermission($this->permissionForAccount('view', $role))
                || ($user->role === 'admin'
                    && in_array($role, ['user', 'staff'], true)
                    && $user->hasAccountPermission($this->permissionForAccount('add', $role))),
        ));
    }

    /**
     * @return list<string>
     */
    private function permittedAccountRoles(User $user, string $action): array
    {
        $roles = ['user', 'staff', 'admin'];

        if ($user->isSuperAdmin()) {
            $roles[] = 'super_admin';
        }

        return array_values(array_filter(
            $roles,
            fn (string $role): bool => $user->hasAccountPermission($this->permissionForAccount($action, $role)),
        ));
    }

    private function authorizeAccount(User $actor, string $action, User $target): void
    {
        abort_unless(
            $actor->isSuperAdmin()
                || (! $target->isSuperAdmin() && $actor->hasAccountPermission($this->permissionForAccount($action, $target->role))),
            403,
            "You do not have permission to {$action} this account.",
        );
    }

    private function authorizeDirectPermissions(User $actor, array $permissions, array $existingPermissions = []): void
    {
        if ($actor->isSuperAdmin()) {
            return;
        }

        abort_unless(
            collect(array_diff($permissions, $existingPermissions))->every(fn (string $permission): bool => $actor->hasAccountPermission($permission)),
            403,
            'You cannot grant permissions that you do not have.',
        );
    }

    private function permissionForAccount(string $action, string $role): string
    {
        $resource = match ($role) {
            'staff' => 'staff',
            'admin', 'super_admin' => 'admins',
            default => 'users',
        };

        return "{$action} {$resource}";
    }

    private function defaultSpatieRoleName(string $role): ?string
    {
        return match ($role) {
            'super_admin' => 'Super Admin',
            'admin' => 'Admin',
            'staff' => 'Librarian/Staff',
            'user' => 'Viewer',
            default => null,
        };
    }
}
