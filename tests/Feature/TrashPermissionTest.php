<?php

use App\Models\Book;
use App\Models\Loan;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

uses(RefreshDatabase::class);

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
        'view trash', 'restore trash', 'permanently delete trash', 'empty trash',
    ];

    foreach ($permissions as $perm) {
        Permission::firstOrCreate(['name' => $perm, 'guard_name' => 'web']);
    }

    $superAdminRole = Role::firstOrCreate(['name' => 'Super Admin', 'guard_name' => 'web']);
    $adminRole = Role::firstOrCreate(['name' => 'Admin', 'guard_name' => 'web']);
    $staffRole = Role::firstOrCreate(['name' => 'Librarian/Staff', 'guard_name' => 'web']);
    $viewerRole = Role::firstOrCreate(['name' => 'Viewer', 'guard_name' => 'web']);

    // Super Admin gets ALL permissions
    $superAdminRole->syncPermissions(Permission::all());

    // Admin does NOT receive trash permissions by default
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

function createSuperAdmin(): User
{
    $user = User::factory()->create(['role' => 'super_admin', 'is_active' => true]);
    $user->assignRole('Super Admin');

    return $user;
}

function createAdmin(): User
{
    $user = User::factory()->create(['role' => 'admin', 'is_active' => true]);
    $user->assignRole('Admin');

    return $user;
}

function createStaffUser(): User
{
    $user = User::factory()->create(['role' => 'staff', 'is_active' => true]);
    $user->assignRole('Librarian/Staff');

    return $user;
}

function createRegularUser(): User
{
    $user = User::factory()->create(['role' => 'user', 'is_active' => true]);
    $user->assignRole('Viewer');

    return $user;
}

test('admins cannot access trash until explicitly granted permission', function () {
    $admin = createAdmin();

    $this->actingAs($admin)
        ->get(route('trash.index'))
        ->assertForbidden();

    Role::findByName('Admin')->givePermissionTo('view trash');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $admin->refresh()->unsetRelation('roles')->unsetRelation('permissions');

    $this->actingAs($admin)
        ->get(route('trash.index'))
        ->assertOk();
});

// ─────────────────────────────────────────────────────────────────────────────
// Super Admin Tests
// ─────────────────────────────────────────────────────────────────────────────

test('super admin can view trash, restore, permanently delete, and empty trash', function () {
    $superAdmin = createSuperAdmin();

    $book = Book::factory()->create();
    $book->delete(); // Soft delete

    $userToTrash = User::factory()->create(['role' => 'user', 'is_active' => true]);
    $userToTrash->delete(); // Soft delete

    // 1. View Trash
    $this->actingAs($superAdmin)
        ->get(route('trash.index'))
        ->assertOk()
        ->assertInertia(fn ($page) => $page
            ->component('trash/index')
            ->has('trashedItems', 2)
            ->where('counts.books', 1)
            ->where('counts.users', 1)
            ->where('counts.total', 2)
        );

    // 2. Restore item
    $this->actingAs($superAdmin)
        ->post(route('trash.restore', ['type' => 'book', 'id' => $book->id]))
        ->assertRedirect();
    expect($book->fresh()->trashed())->toBeFalse();

    // Soft delete it again
    $book->delete();

    // 3. Force Delete individual item
    $this->actingAs($superAdmin)
        ->delete(route('trash.force-delete', ['type' => 'book', 'id' => $book->id]))
        ->assertRedirect();
    expect(Book::withTrashed()->find($book->id))->toBeNull();

    // 4. Empty Trash
    $anotherBook = Book::factory()->create();
    $anotherBook->delete();

    $this->actingAs($superAdmin)
        ->delete(route('trash.empty'))
        ->assertRedirect();
    expect(Book::withTrashed()->find($anotherBook->id))->toBeNull();
});

// ─────────────────────────────────────────────────────────────────────────────
// Default Access (Admin, Staff, User have NO trash access by default)
// ─────────────────────────────────────────────────────────────────────────────

test('unauthorized users (default admin, staff, user) receive 403 on all trash endpoints', function () {
    $admin = createAdmin();
    $staff = createStaffUser();
    $user = createRegularUser();

    $book = Book::factory()->create();
    $book->delete();

    foreach ([$admin, $staff, $user] as $testUser) {
        $this->actingAs($testUser)->get(route('trash.index'))->assertForbidden();
        $this->actingAs($testUser)->post(route('trash.restore', ['type' => 'book', 'id' => $book->id]))->assertForbidden();
        $this->actingAs($testUser)->delete(route('trash.force-delete', ['type' => 'book', 'id' => $book->id]))->assertForbidden();
        $this->actingAs($testUser)->delete(route('trash.empty'))->assertForbidden();
    }
});

// ─────────────────────────────────────────────────────────────────────────────
// Granular Permission Enforcement
// ─────────────────────────────────────────────────────────────────────────────

test('user with only view trash permission cannot restore, force delete, or empty trash', function () {
    $admin = createAdmin();
    $admin->givePermissionTo('view trash');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $book = Book::factory()->create();
    $book->delete();

    // View succeeds
    $this->actingAs($admin)->get(route('trash.index'))->assertOk();

    // Restore is forbidden
    $this->actingAs($admin)->post(route('trash.restore', ['type' => 'book', 'id' => $book->id]))->assertForbidden();

    // Force delete is forbidden
    $this->actingAs($admin)->delete(route('trash.force-delete', ['type' => 'book', 'id' => $book->id]))->assertForbidden();

    // Empty is forbidden
    $this->actingAs($admin)->delete(route('trash.empty'))->assertForbidden();
});

test('user with view and restore trash cannot permanently delete or empty trash', function () {
    $admin = createAdmin();
    $admin->givePermissionTo(['view trash', 'restore trash']);
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $book = Book::factory()->create();
    $book->delete();

    // View and restore succeed
    $this->actingAs($admin)->get(route('trash.index'))->assertOk();
    $this->actingAs($admin)->post(route('trash.restore', ['type' => 'book', 'id' => $book->id]))->assertRedirect();
    expect($book->fresh()->trashed())->toBeFalse();

    // Soft delete again to test force-delete
    $book->delete();

    // Force delete is forbidden
    $this->actingAs($admin)->delete(route('trash.force-delete', ['type' => 'book', 'id' => $book->id]))->assertForbidden();

    // Empty is forbidden
    $this->actingAs($admin)->delete(route('trash.empty'))->assertForbidden();
});

// ─────────────────────────────────────────────────────────────────────────────
// Dynamic Role & Permission Updates
// ─────────────────────────────────────────────────────────────────────────────

test('role changes and permission revocations take effect immediately', function () {
    $admin = createAdmin();
    $adminRole = Role::findByName('Admin');

    // Initially forbidden
    $this->actingAs($admin)->get(route('trash.index'))->assertForbidden();

    // Grant permission to Admin role
    $adminRole->givePermissionTo('view trash');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    // Now permitted
    $this->actingAs($admin->fresh())->get(route('trash.index'))->assertOk();

    // Revoke permission from Admin role
    $adminRole->revokePermissionTo('view trash');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    // Immediately forbidden again
    $this->actingAs($admin->fresh())->get(route('trash.index'))->assertForbidden();
});

test('direct user permissions can grant trash access to staff or regular users', function () {
    $regularUser = createRegularUser();

    $book = Book::factory()->create();
    $book->delete();

    // Initially forbidden
    $this->actingAs($regularUser)->get(route('trash.index'))->assertForbidden();

    // Assign direct permission
    $regularUser->givePermissionTo('view trash');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    // Now permitted
    $this->actingAs($regularUser->fresh())->get(route('trash.index'))->assertOk();

    // Revoke direct permission
    $regularUser->revokePermissionTo('view trash');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    // Forbidden again
    $this->actingAs($regularUser->fresh())->get(route('trash.index'))->assertForbidden();
});

// ─────────────────────────────────────────────────────────────────────────────
// Safety Rules
// ─────────────────────────────────────────────────────────────────────────────

test('safety check: cannot permanently delete a user with active loans', function () {
    $superAdmin = createSuperAdmin();

    $borrower = User::factory()->create(['role' => 'user']);
    $book = Book::factory()->create();

    Loan::create([
        'transaction_code' => 'TX-'.uniqid(),
        'book_id' => $book->id,
        'user_id' => $borrower->id,
        'borrowed_at' => now(),
        'due_at' => now()->addDays(7),
        'status' => 'active',
    ]);

    $borrower->delete(); // Soft delete

    // Attempt force delete
    $this->actingAs($superAdmin)
        ->delete(route('trash.force-delete', ['type' => 'user', 'id' => $borrower->id]))
        ->assertRedirect()
        ->assertSessionHas('error');

    expect(User::withTrashed()->find($borrower->id))->not->toBeNull();
});

test('safety check: emptying trash skips protected users with active loans', function () {
    $superAdmin = createSuperAdmin();

    $borrower = User::factory()->create(['role' => 'user']);
    $book = Book::factory()->create();

    Loan::create([
        'transaction_code' => 'TX-'.uniqid(),
        'book_id' => $book->id,
        'user_id' => $borrower->id,
        'borrowed_at' => now(),
        'due_at' => now()->addDays(7),
        'status' => 'active',
    ]);

    $borrower->delete(); // Soft delete

    $trashedBook = Book::factory()->create();
    $trashedBook->delete();

    $this->actingAs($superAdmin)
        ->delete(route('trash.empty'))
        ->assertRedirect();

    // Trashed book was deleted
    expect(Book::withTrashed()->find($trashedBook->id))->toBeNull();

    // Borrower with active loans was preserved
    expect(User::withTrashed()->find($borrower->id))->not->toBeNull();
});
