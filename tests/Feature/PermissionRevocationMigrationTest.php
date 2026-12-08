<?php

use App\Models\User;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

test('permission cleanup revokes admin access and rollback restores prior grants', function () {
    $permissionNames = [
        'view users',
        'add users',
        'edit users',
        'delete users',
        'view staff',
        'add staff',
        'edit staff',
        'delete staff',
        'view admins',
        'add admins',
        'edit admins',
        'delete admins',
        'view trash',
        'restore trash',
        'permanently delete trash',
        'empty trash',
    ];
    $adminRole = Role::findByName('Admin');
    $adminRole->givePermissionTo([...$permissionNames, 'view books']);

    $admin = User::factory()->create(['role' => 'admin']);
    $admin->assignRole($adminRole);
    $admin->givePermissionTo([...$permissionNames, 'view books']);

    $staff = User::factory()->create(['role' => 'staff']);
    $staff->givePermissionTo('view trash');

    $migration = require database_path(
        'migrations/2026_10_30_125146_revoke_user_management_and_trash_permissions_from_admin_accounts.php',
    );

    $migration->down();
    $migration->up();
    app()[PermissionRegistrar::class]->forgetCachedPermissions();
    $admin = $admin->fresh();
    expect($admin->getAccountPermissions()->pluck('name')->intersect($permissionNames))->toBeEmpty();
    expect($admin->hasAccountPermission('view books'))->toBeTrue();
    expect($staff->fresh()->hasAccountPermission('view trash'))->toBeTrue();
    $migration->down();
    app()[PermissionRegistrar::class]->forgetCachedPermissions();
    $admin = $admin->fresh();
    expect($admin->getAccountPermissions()->pluck('name')->intersect($permissionNames)->values()->all())->toEqualCanonicalizing($permissionNames);
    expect($staff->fresh()->hasAccountPermission('view trash'))->toBeTrue();

    $migration->up();
});

test('create permission migration grants user and staff creation access reversibly', function () {
    $adminRole = Role::findByName('Admin');
    $adminRole->revokePermissionTo('add users');
    $adminRole->revokePermissionTo('add staff');

    $migration = require database_path(
        'migrations/2026_10_30_125842_grant_admin_permission_to_add_users_and_staff.php',
    );

    $migration->down();
    $adminRole->givePermissionTo('add users');
    $migration->up();
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $adminRole = $adminRole->fresh();
    expect($adminRole->hasPermissionTo('add users'))->toBeTrue();
    expect($adminRole->hasPermissionTo('add staff'))->toBeTrue();

    $migration->down();
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $adminRole = $adminRole->fresh();
    expect($adminRole->hasPermissionTo('add users'))->toBeTrue();
    expect($adminRole->hasPermissionTo('add staff'))->toBeFalse();
});

test('staff permission migration limits account management and restores previous grants on rollback', function () {
    $staffRole = Role::findByName('Librarian/Staff');
    $staffRole->revokePermissionTo('view users');
    $staffRole->revokePermissionTo('add users');
    $staffRole->givePermissionTo(['edit users', 'view staff', 'add staff', 'edit staff', 'view books']);

    $staff = User::factory()->create(['role' => 'staff']);
    $staff->syncRoles('Librarian/Staff');
    $staff->givePermissionTo(['edit users', 'view staff', 'add staff', 'edit staff', 'edit books']);

    $migration = require database_path(
        'migrations/2026_10_30_132625_scope_staff_user_management_permissions.php',
    );

    $migration->down();
    $migration->up();
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $staff = $staff->fresh();
    $staffRole = $staffRole->fresh();
    expect($staff->hasAccountPermission('view users'))->toBeTrue();
    expect($staff->hasAccountPermission('add users'))->toBeTrue();
    expect($staff->hasAccountPermission('edit users'))->toBeFalse();
    expect($staff->hasAccountPermission('view staff'))->toBeFalse();
    expect($staff->hasAccountPermission('add staff'))->toBeFalse();
    expect($staff->hasAccountPermission('edit books'))->toBeTrue();
    expect($staffRole->hasPermissionTo('view books'))->toBeTrue();

    $migration->down();
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $staff = $staff->fresh();
    $staffRole = $staffRole->fresh();
    expect($staff->hasAccountPermission('view users'))->toBeFalse();
    expect($staff->hasAccountPermission('edit users'))->toBeTrue();
    expect($staff->hasAccountPermission('view staff'))->toBeTrue();
    expect($staff->hasAccountPermission('edit books'))->toBeTrue();
    expect($staffRole->hasPermissionTo('view users'))->toBeFalse();
    expect($staffRole->hasPermissionTo('edit users'))->toBeTrue();
    expect($staffRole->hasPermissionTo('view books'))->toBeTrue();
});
