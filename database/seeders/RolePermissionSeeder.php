<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

class RolePermissionSeeder extends Seeder
{
    /**
     * Seed roles, permissions, assign them, and create the initial Super Admin.
     * This seeder is idempotent — safe to run multiple times.
     */
    public function run(): void
    {
        // Reset Spatie permission cache before seeding
        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        // ── 1. Define all permissions ─────────────────────────────────────────
        $permissions = [
            // Dashboard
            'view dashboard',

            // Books
            'view books',
            'add books',
            'edit books',
            'delete books',

            // Users / Students
            'view users',
            'add users',
            'edit users',
            'delete users',

            // Borrowing
            'process borrow',
            'process return',
            'view borrowers',

            // Reports
            'view reports',

            // Staff management
            'view staff',
            'add staff',
            'edit staff',
            'delete staff',

            // Admin management (Super Admin only)
            'view admins',
            'add admins',
            'edit admins',
            'delete admins',

            // Roles & Permissions (Super Admin only)
            'view roles',
            'create roles',
            'edit roles',
            'delete roles',
            'manage permissions',

            // Settings
            'manage settings',

            // Trash Management
            'view trash',
            'restore trash',
            'permanently delete trash',
            'empty trash',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission, 'guard_name' => 'web']);
        }

        // ── 2. Create roles ───────────────────────────────────────────────────
        $superAdminRole = Role::firstOrCreate(['name' => 'Super Admin',      'guard_name' => 'web']);
        $adminRole = Role::firstOrCreate(['name' => 'Admin',            'guard_name' => 'web']);
        $staffRole = Role::firstOrCreate(['name' => 'Librarian/Staff',  'guard_name' => 'web']);
        $viewerRole = Role::firstOrCreate(['name' => 'Viewer',           'guard_name' => 'web']);

        // ── 3. Assign permissions to roles ────────────────────────────────────

        // Super Admin gets ALL permissions
        $superAdminRole->syncPermissions(Permission::all());

        // Admin may create users and staff, but management, editing, and trash access are explicit grants.
        if ($adminRole->wasRecentlyCreated) {
            $adminRole->syncPermissions([
                'view dashboard',
                'view books', 'add books', 'edit books', 'delete books',
                'add users', 'add staff',
                'process borrow', 'process return', 'view borrowers',
                'view reports',
                'manage settings',
            ]);
        }

        // Staff can manage student accounts, but not staff or administrator accounts.
        if ($staffRole->wasRecentlyCreated) {
            $staffRole->syncPermissions([
                'view dashboard',
                'view books', 'add books', 'edit books',
                'process borrow', 'process return', 'view borrowers',
                'view users', 'add users',
            ]);
        }

        // Viewer gets catalog access and personal circulation actions (NEVER view borrowers)
        if ($viewerRole->wasRecentlyCreated) {
            $viewerRole->syncPermissions([
                'view dashboard',
                'view books',
                'process borrow',
                'process return',
            ]);
        }

        // Ensure Viewer role never has 'view borrowers' permission
        if ($viewerRole->hasPermissionTo('view borrowers')) {
            $viewerRole->revokePermissionTo('view borrowers');
        }

        // ── 4. Assign Spatie roles to existing users ──────────────────────────

        // Find every existing admin user and assign the Admin Spatie role
        User::where('role', 'admin')->each(function (User $user) use ($adminRole) {
            if (! $user->hasRole('Admin')) {
                $user->assignRole($adminRole);
            }
        });

        // Find every existing staff user and assign the Librarian/Staff Spatie role
        User::where('role', 'staff')->each(function (User $user) use ($staffRole) {
            if (! $user->hasRole('Librarian/Staff')) {
                $user->assignRole($staffRole);
            }
        });

        // Find every existing super_admin user and assign the Super Admin Spatie role
        User::where('role', 'super_admin')->each(function (User $user) use ($superAdminRole) {
            if (! $user->hasRole('Super Admin')) {
                $user->assignRole($superAdminRole);
            }
        });

        // Find every existing regular user and assign the Viewer Spatie role
        User::where('role', 'user')->each(function (User $user) use ($viewerRole) {
            if (! $user->hasRole('Viewer')) {
                $user->assignRole($viewerRole);
            }
            if ($user->hasDirectPermission('view borrowers')) {
                $user->revokePermissionTo('view borrowers');
            }
        });

        // ── 5. Create or update the initial Super Admin account ───────────────
        $superAdminEmail = env('SUPER_ADMIN_EMAIL', 'superadmin@library.test');
        $superAdminPassword = env('SUPER_ADMIN_PASSWORD', 'SuperAdmin@2024!');
        $superAdminName = env('SUPER_ADMIN_NAME', 'Super Administrator');

        $superAdmin = User::updateOrCreate(
            ['email' => $superAdminEmail],
            [
                'name' => $superAdminName,
                'password' => Hash::make($superAdminPassword),
                'role' => 'super_admin',
            ]
        );

        if (! $superAdmin->hasRole('Super Admin')) {
            $superAdmin->assignRole($superAdminRole);
        }

        $this->command->info('✅ Roles and permissions seeded successfully.');
        $this->command->info("✅ Super Admin account: {$superAdminEmail}");
        $this->command->line('   (Password comes from SUPER_ADMIN_PASSWORD env variable)');
    }
}
