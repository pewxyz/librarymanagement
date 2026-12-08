<?php

use App\Models\Book;
use App\Models\Loan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

uses(RefreshDatabase::class);

/**
 * Helpers: create users with Spatie roles assigned
 */
function makeSuperAdmin(array $attrs = []): User
{
    $user = User::factory()->create(array_merge(['role' => 'super_admin'], $attrs));
    $user->assignRole('Super Admin');

    return $user;
}

function makeAdmin(array $attrs = []): User
{
    $user = User::factory()->create(array_merge(['role' => 'admin'], $attrs));
    $user->assignRole('Admin');

    return $user;
}

function makeStaff(array $attrs = []): User
{
    $user = User::factory()->create(array_merge(['role' => 'staff'], $attrs));
    $user->assignRole('Librarian/Staff');

    return $user;
}

function makeStudent(array $attrs = []): User
{
    $user = User::factory()->create(array_merge(['role' => 'user'], $attrs));
    $user->assignRole('Viewer');

    return $user;
}

/**
 * Seed the permission tables before each test.
 * Uses the same permission/role definitions as RolePermissionSeeder.
 */
beforeEach(function () {
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $permissions = [
        'view dashboard',
        'view books', 'add books', 'edit books', 'delete books',
        'view users', 'add users', 'edit users', 'delete users',
        'process borrow', 'process return', 'view borrowers',
        'view reports',
        'view staff', 'add staff', 'edit staff', 'delete staff',
        'view admins', 'add admins', 'edit admins', 'delete admins',
        'view roles', 'create roles', 'edit roles', 'delete roles', 'manage permissions',
        'manage settings',
    ];

    foreach ($permissions as $perm) {
        Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
    }

    $superAdminRole = Role::firstOrCreate(['name' => 'Super Admin', 'guard_name' => 'web']);
    $adminRole = Role::firstOrCreate(['name' => 'Admin',       'guard_name' => 'web']);
    $staffRole = Role::firstOrCreate(['name' => 'Librarian/Staff', 'guard_name' => 'web']);
    $viewerRole = Role::firstOrCreate(['name' => 'Viewer',      'guard_name' => 'web']);

    $superAdminRole->syncPermissions(Permission::all());

    $adminRole->syncPermissions([
        'view dashboard',
        'view books', 'add books', 'edit books', 'delete books',
        'process borrow', 'process return', 'view borrowers',
        'view reports',
        'manage settings',
    ]);

    $staffRole->syncPermissions([
        'view dashboard',
        'view books', 'add books', 'edit books',
        'process borrow', 'process return', 'view borrowers',
    ]);

    $viewerRole->syncPermissions([
        'view dashboard',
        'view books',
        'process borrow',
        'process return',
    ]);
});

// ────────────────────────────────────────────────────────────────────────────
// SCENARIO 1: Super Admin disables delete users → Admin cannot delete
// ────────────────────────────────────────────────────────────────────────────

test('scenario 1-3: admin cannot delete user after delete users permission is revoked', function () {
    $superAdmin = makeSuperAdmin();
    $admin = makeAdmin();
    $student = makeStudent();

    Role::findByName('Admin')->givePermissionTo('delete users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    // Verify that the explicitly granted permission allows this action.
    $this->actingAs($admin)
        ->delete(route('users.destroy', $student))
        ->assertRedirect();

    // Restore student (if deleted)
    if (! User::find($student->id)) {
        $student = makeStudent();
    }

    // Super Admin revokes delete users from Admin role
    $adminRole = Role::findByName('Admin');
    $adminRole->revokePermissionTo('delete users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    // Reload admin to clear cached permissions
    $admin->refresh()->unsetRelation('roles')->unsetRelation('permissions');

    // Scenario 2: Admin attempts delete via UI → should get 403
    $this->actingAs($admin)
        ->delete(route('users.destroy', $student))
        ->assertForbidden();
});

test('scenario 4: re-enabling delete users lets admin delete again', function () {
    $admin = makeAdmin();
    $student = makeStudent();

    $adminRole = Role::findByName('Admin');
    $adminRole->revokePermissionTo('delete users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $admin->refresh()->unsetRelation('roles')->unsetRelation('permissions');
    $this->actingAs($admin)
        ->delete(route('users.destroy', $student))
        ->assertForbidden();

    // Re-enable
    $adminRole->givePermissionTo('delete users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $admin->refresh()->unsetRelation('roles')->unsetRelation('permissions');

    // Now it should succeed (or hit library rules — not 403)
    $response = $this->actingAs($admin)->delete(route('users.destroy', $student));
    $this->assertNotEquals(403, $response->getStatusCode(), 'Should not be 403 when permission re-enabled');
});

// ────────────────────────────────────────────────────────────────────────────
// SCENARIO 5: Staff without edit books cannot edit books
// ────────────────────────────────────────────────────────────────────────────

test('scenario 5: staff without edit books permission gets 403 on book update', function () {
    $staff = makeStaff();

    // Create a book using artisan/DB since staff can't create via API in this test
    $book = Book::factory()->create();

    $staffRole = Role::findByName('Librarian/Staff');
    $staffRole->revokePermissionTo('edit books');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $staff->refresh()->unsetRelation('roles')->unsetRelation('permissions');

    $this->actingAs($staff)
        ->put(route('books.update', $book), [
            'title' => 'Updated Title',
            'author' => 'Author',
            'isbn' => '1234567890123',
            'description' => 'Test',
            'qty' => 1,
        ])
        ->assertForbidden();
});

// ────────────────────────────────────────────────────────────────────────────
// SCENARIO 6: Student cannot access user-management endpoints
// ────────────────────────────────────────────────────────────────────────────

test('scenario 6: student cannot access user management', function () {
    $student = makeStudent();

    $this->actingAs($student)->get(route('users.index'))->assertForbidden();
    $this->actingAs($student)->delete(route('users.destroy', makeSuperAdmin()))->assertForbidden();
});

// ────────────────────────────────────────────────────────────────────────────
// SCENARIO 7: Removing a permission prevents its use after the change is saved
// ────────────────────────────────────────────────────────────────────────────

test('scenario 7: revoked permission blocks action immediately without session reset', function () {
    $admin = makeAdmin();
    $student = makeStudent();

    // Verify it works before
    Role::findByName('Admin')->givePermissionTo('delete users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();
    $admin->refresh()->unsetRelation('roles')->unsetRelation('permissions');

    expect($admin->can('delete users'))->toBeTrue();

    // Revoke
    $adminRole = Role::findByName('Admin');
    $adminRole->revokePermissionTo('delete users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $admin->refresh()->unsetRelation('roles')->unsetRelation('permissions');

    // Same session, now blocked
    $this->actingAs($admin)
        ->delete(route('users.destroy', $student))
        ->assertForbidden();
});

// ────────────────────────────────────────────────────────────────────────────
// SCENARIO 8: Changing role does not leave old direct permissions active
// ────────────────────────────────────────────────────────────────────────────

test('scenario 8: syncRoles removes old role permissions cleanly', function () {
    $admin = makeAdmin();

    // Directly give a permission beyond their role
    $admin->givePermissionTo('manage permissions');

    // Update their Spatie role to Viewer — simulates a role change
    $admin->syncRoles(['Viewer']);
    // Also sync away direct permissions
    $admin->syncPermissions([]);
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $admin->refresh()->unsetRelation('roles')->unsetRelation('permissions');

    // manage permissions should no longer be accessible
    expect($admin->can('manage permissions'))->toBeFalse();
    expect($admin->can('delete users'))->toBeFalse();
});

// ────────────────────────────────────────────────────────────────────────────
// SCENARIO 9: User with borrowed books cannot delete their account
// ────────────────────────────────────────────────────────────────────────────

test('scenario 9: super admin cannot delete student with active loans', function () {
    $superAdmin = makeSuperAdmin();
    $student = makeStudent();
    $book = Book::factory()->create(['qty' => 5, 'borrowed_count' => 0]);

    Loan::create([
        'user_id' => $student->id,
        'book_id' => $book->id,
        'transaction_code' => 'TX-TEST-001',
        'borrowed_at' => now(),
        'due_at' => now()->addDays(14),
        'status' => 'active',
    ]);

    $this->actingAs($superAdmin)
        ->delete(route('users.destroy', $student))
        ->assertRedirect()
        ->assertSessionHas('error');

    $response = $this->actingAs($superAdmin)
        ->delete(route('users.destroy', $student));

    // Assert the student was NOT deleted
    expect(User::find($student->id))->not->toBeNull();
});

// ────────────────────────────────────────────────────────────────────────────
// SCENARIO 10: Existing borrow/return features still work
// ────────────────────────────────────────────────────────────────────────────

test('scenario 10: student can borrow available books', function () {
    $student = makeStudent();
    $book = Book::factory()->create(['qty' => 5, 'borrowed_count' => 0]);

    $response = $this->actingAs($student)
        ->post(route('books.borrow', $book));

    $response->assertRedirect();
    // Book qty decreased
    expect($book->fresh()->qty)->toBe(4);
});

test('scenario 10: student can return borrowed books', function () {
    $student = makeStudent();
    $book = Book::factory()->create(['qty' => 4, 'borrowed_count' => 1]);

    Loan::create([
        'user_id' => $student->id,
        'book_id' => $book->id,
        'transaction_code' => 'TX-RETURN-001',
        'borrowed_at' => now()->subDays(7),
        'due_at' => now()->addDays(7),
        'status' => 'active',
    ]);

    $response = $this->actingAs($student)
        ->post(route('books.return', $book));

    $response->assertRedirect();
    expect($book->fresh()->qty)->toBe(5);
});

// ────────────────────────────────────────────────────────────────────────────
// ADDITIONAL: Super Admin bypass always works regardless of role settings
// ────────────────────────────────────────────────────────────────────────────

test('super admin can always delete users even if role permissions changed', function () {
    $superAdmin = makeSuperAdmin();
    $student = makeStudent();

    $superAdminRole = Role::findByName('Super Admin');
    $superAdminRole->revokePermissionTo('delete users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    // Super Admin bypass in UserController: isSuperAdmin() check comes first
    $response = $this->actingAs($superAdmin)->delete(route('users.destroy', $student));
    // Should not be 403 (may hit other library rules, but not permission-blocked)
    $this->assertNotEquals(403, $response->getStatusCode());

    // Restore
    $superAdminRole->givePermissionTo('delete users');
});

// ────────────────────────────────────────────────────────────────────────────
// ADDITIONAL: Deactivated users cannot access protected routes
// ────────────────────────────────────────────────────────────────────────────

test('deactivated user is redirected to login on protected route access', function () {
    $user = makeStudent(['is_active' => false]);

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertRedirect(route('login'));
});

// ────────────────────────────────────────────────────────────────────────────
// ADDITIONAL: Admin cannot add books without add books permission
// ────────────────────────────────────────────────────────────────────────────

test('admin without add books permission cannot create books', function () {
    $admin = makeAdmin();

    $adminRole = Role::findByName('Admin');
    $adminRole->revokePermissionTo('add books');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $admin->refresh()->unsetRelation('roles')->unsetRelation('permissions');

    $this->actingAs($admin)
        ->post(route('books.store'), [
            'title' => 'Test Book',
            'author' => 'Author',
            'isbn' => '9781234567897',
            'description' => 'A test book',
            'qty' => 3,
        ])
        ->assertForbidden();
});

// ────────────────────────────────────────────────────────────────────────────
// Existing tests still pass (regression guard)
// ────────────────────────────────────────────────────────────────────────────

test('regular users cannot access book management pages', function () {
    $user = User::factory()->create(['role' => 'user']);

    $this->actingAs($user)
        ->get(route('books.create'))
        ->assertForbidden();
});

test('admins can access book management pages', function () {
    $admin = makeAdmin();

    $this->actingAs($admin)
        ->get(route('books.create'))
        ->assertOk();
});

test('regular users cannot access borrowers directory', function () {
    $user = User::factory()->create(['role' => 'user']);

    $this->actingAs($user)
        ->get(route('borrowers.index'))
        ->assertForbidden();
});

test('regular users can access their circulation pages', function () {
    $user = User::factory()->create(['role' => 'user']);

    foreach (['loans.index', 'overdue.index', 'returns.index'] as $routeName) {
        $this->actingAs($user)
            ->get(route($routeName))
            ->assertOk();
    }
});
