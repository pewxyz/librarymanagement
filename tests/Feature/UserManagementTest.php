<?php

use App\Models\Book;
use App\Models\Loan;
use App\Models\User;
use Database\Seeders\RolePermissionSeeder;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

beforeEach(function () {
    // Seed roles and permissions for tests
    $this->seed(RolePermissionSeeder::class);
});

test('seeding preserves super-admin role permission choices', function () {
    $adminRole = Role::findByName('Admin');
    $adminRole->syncPermissions(['view dashboard', 'view books']);

    $this->seed(RolePermissionSeeder::class);

    $permissionNames = $adminRole->fresh()->permissions->pluck('name')->all();

    expect($permissionNames)
        ->toHaveCount(2)
        ->toContain('view dashboard')
        ->toContain('view books');
});

test('students cannot access user management module', function () {
    $student = User::factory()->create(['role' => 'user']);

    $this->actingAs($student)
        ->get(route('users.index'))
        ->assertForbidden();
});

test('account creators can open user management without seeing ungranted account categories', function () {
    $creator = User::factory()->create(['role' => 'user']);
    $creator->syncRoles('Viewer');
    $creator->givePermissionTo('add users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $response = $this->actingAs($creator)
        ->get(route('users.index'))
        ->assertOk();
    $visibleUsers = $response->viewData('page')['props']['users']['data'];

    expect($visibleUsers)->toBeEmpty();

    $this->post(route('users.store'), [
        'name' => 'Created Student',
        'email' => 'created-student@library.test',
        'role' => 'user',
        'password' => 'Password@123',
        'password_confirmation' => 'Password@123',
    ])->assertRedirect();
    expect(User::where('email', 'created-student@library.test')->value('role'))->toBe('user');
    expect(User::where('email', 'created-student@library.test')->value('role'))->toBe('user');
});

test('admins can search existing users and staff without editing their roles', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $superAdmin = User::where('role', 'super_admin')->first();
    $student = User::factory()->create([
        'name' => 'Existing Student',
        'email' => 'existing-student@library.test',
        'role' => 'user',
    ]);
    $staff = User::factory()->create([
        'name' => 'Existing Staff',
        'email' => 'existing-staff@library.test',
        'role' => 'staff',
    ]);

    $studentResponse = $this->actingAs($admin)
        ->get(route('users.index', ['role' => 'user', 'search' => 'Existing Student']))
        ->assertOk();
    $studentRows = $studentResponse->viewData('page')['props']['users']['data'];

    expect(collect($studentRows)->pluck('id')->all())->toBe([$student->id]);
    expect($studentRows[0]['role'])->toBe('user');

    $staffResponse = $this->actingAs($admin)
        ->get(route('users.index', ['role' => 'staff', 'search' => 'Existing Staff']))
        ->assertOk();
    $staffRows = $staffResponse->viewData('page')['props']['users']['data'];

    expect(collect($staffRows)->pluck('id')->all())->toBe([$staff->id]);
    expect($staffRows[0]['role'])->toBe('staff');

    $this->actingAs($admin)
        ->put(route('users.update', $student), ['role' => 'staff'])
        ->assertForbidden();

    expect($student->fresh()->role)->toBe('user');

    $this->actingAs($superAdmin)
        ->get(route('users.index'))
        ->assertOk();
});

test('admins can create users and staff but cannot create other admins', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->post(route('users.store'), [
            'name' => 'Created Student',
            'email' => 'created-student@library.test',
            'role' => 'user',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])
        ->assertRedirect();

    $student = User::where('email', 'created-student@library.test')->firstOrFail();
    expect($student->role)->toBe('user');
    expect($student->hasRole('Viewer'))->toBeTrue();

    $this->actingAs($admin)
        ->post(route('users.store'), [
            'name' => 'Created Staff',
            'email' => 'created-staff@library.test',
            'role' => 'staff',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])
        ->assertRedirect();

    $staff = User::where('email', 'created-staff@library.test')->firstOrFail();
    expect($staff->role)->toBe('staff');
    expect($staff->hasRole('Librarian/Staff'))->toBeTrue();

    $this->actingAs($admin)
        ->post(route('users.store'), [
            'name' => 'Unapproved Admin',
            'email' => 'unapproved-admin@library.test',
            'role' => 'admin',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])
        ->assertSessionHasErrors('role');

    expect(User::where('email', 'unapproved-admin@library.test')->exists())->toBeFalse();
});

test('staff can view and add students but cannot manage staff or change user roles', function () {
    $staffAccount = User::factory()->create(['role' => 'staff']);
    $student = User::factory()->create([
        'name' => 'Searchable Student',
        'email' => 'searchable-student@library.test',
        'role' => 'user',
    ]);
    User::factory()->create([
        'name' => 'Hidden Staff',
        'email' => 'hidden-staff@library.test',
        'role' => 'staff',
    ]);

    $response = $this->actingAs($staffAccount)
        ->get(route('users.index', ['search' => 'Searchable Student']))
        ->assertOk();
    $props = $response->viewData('page')['props'];

    expect(collect($props['users']['data'])->pluck('id')->all())->toBe([$student->id]);
    expect($props['visibleRoles'])->toBe(['user']);
    expect($staffAccount->hasAccountPermission('view users'))->toBeTrue();
    expect($staffAccount->hasAccountPermission('add users'))->toBeTrue();
    expect($staffAccount->hasAccountPermission('edit users'))->toBeFalse();
    expect($staffAccount->hasAccountPermission('view staff'))->toBeFalse();
    expect($staffAccount->hasAccountPermission('add staff'))->toBeFalse();

    $this->actingAs($staffAccount)
        ->post(route('users.store'), [
            'name' => 'New Student',
            'email' => 'new-student@library.test',
            'role' => 'user',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])
        ->assertRedirect();

    expect(User::where('email', 'new-student@library.test')->value('role'))->toBe('user');

    $this->actingAs($staffAccount)
        ->post(route('users.store'), [
            'name' => 'New Staff',
            'email' => 'new-staff@library.test',
            'role' => 'staff',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])
        ->assertSessionHasErrors('role');

    $this->actingAs($staffAccount)
        ->put(route('users.update', $student), ['role' => 'staff'])
        ->assertForbidden();

    expect($student->fresh()->role)->toBe('user');
    expect(User::where('email', 'new-staff@library.test')->exists())->toBeFalse();
});

test('admin role grants create permissions without account-list or trash access', function () {
    $permissionNames = Role::findByName('Admin')->permissions->pluck('name');
    $restrictedPermissions = [
        'view users', 'edit users', 'delete users',
        'view staff', 'edit staff', 'delete staff',
        'view admins', 'add admins', 'edit admins', 'delete admins',
        'view trash', 'restore trash', 'permanently delete trash', 'empty trash',
    ];

    expect($permissionNames->intersect($restrictedPermissions))->toBeEmpty();
    expect($permissionNames)->toContain('add users')->toContain('add staff');
});

test('all account types appear in the unified user management index', function () {
    $superAdmin = User::where('role', 'super_admin')->first();

    $admin = User::factory()->create(['role' => 'admin', 'name' => 'Test Admin']);
    $staff = User::factory()->create(['role' => 'staff', 'name' => 'Test Staff']);
    $student = User::factory()->create(['role' => 'user', 'name' => 'Test Student']);

    $response = $this->actingAs($superAdmin)
        ->get(route('users.index'))
        ->assertOk();

    $usersData = $response->viewData('page')['props']['users']['data'];
    $names = collect($usersData)->pluck('name');

    expect($names)->toContain($admin->name)
        ->toContain($staff->name)
        ->toContain($student->name);
});

test('super admin can create a new user with spatie role and extra permissions', function () {
    $superAdmin = User::where('role', 'super_admin')->first();

    $payload = [
        'name' => 'New Librarian',
        'email' => 'librarian@library.test',
        'role' => 'staff',
        'password' => 'Password@123',
        'password_confirmation' => 'Password@123',
        'spatie_role' => 'Librarian/Staff',
        'permissions' => ['add books', 'edit books'],
        'is_active' => true,
    ];

    $this->actingAs($superAdmin)
        ->post(route('users.store'), $payload)
        ->assertRedirect();

    $newUser = User::where('email', 'librarian@library.test')->first();
    expect($newUser)->not->toBeNull();
    expect($newUser->role)->toBe('staff');
    expect($newUser->hasRole('Librarian/Staff'))->toBeTrue();
    expect($newUser->hasDirectPermission('add books'))->toBeTrue();
});

test('super admin can assign a compatible role preset without inheriting the default preset too', function () {
    $superAdmin = User::where('role', 'super_admin')->first();

    $this->actingAs($superAdmin)
        ->post(route('users.store'), [
            'name' => 'Limited Staff',
            'email' => 'limited-staff@library.test',
            'role' => 'staff',
            'spatie_role' => 'Viewer',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])
        ->assertRedirect();

    $staff = User::where('email', 'limited-staff@library.test')->firstOrFail();

    expect($staff->getRoleNames()->all())->toBe(['Viewer']);
    expect($staff->hasAccountPermission('add books'))->toBeFalse();
});

test('account managers can only see and edit categories granted to them', function () {
    $manager = User::factory()->create(['role' => 'staff']);
    $manager->syncRoles('Viewer');
    $manager->givePermissionTo(['view staff', 'edit staff']);
    $staff = User::factory()->create(['role' => 'staff', 'name' => 'Visible Staff']);
    $student = User::factory()->create(['role' => 'user', 'name' => 'Hidden Student']);
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $response = $this->actingAs($manager)
        ->get(route('users.index'))
        ->assertOk();
    $visibleUsers = collect($response->viewData('page')['props']['users']['data'])->pluck('name');

    expect($visibleUsers)->toContain($staff->name)->not->toContain($student->name);

    $this->put(route('users.update', $staff), [
        'name' => 'Updated Staff',
        'email' => $staff->email,
        'role' => 'staff',
    ])->assertRedirect();

    $this->put(route('users.update', $student), [
        'name' => 'Updated Student',
        'email' => $student->email,
        'role' => 'user',
    ])->assertForbidden();

    expect($staff->refresh()->name)->toBe('Updated Staff');
    expect($student->refresh()->name)->toBe('Hidden Student');
});

test('non-super-admin cannot escalate a new account through a system role preset', function () {
    $manager = User::factory()->create(['role' => 'staff']);
    $manager->syncRoles('Viewer');
    $manager->givePermissionTo('add users');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $this->actingAs($manager)
        ->post(route('users.store'), [
            'name' => 'Limited Student',
            'email' => 'limited-student@library.test',
            'role' => 'user',
            'spatie_role' => 'Admin',
            'password' => 'Password@123',
            'password_confirmation' => 'Password@123',
        ])
        ->assertSessionHasErrors('spatie_role');

    expect(User::where('email', 'limited-student@library.test')->exists())->toBeFalse();
});

test('editing a user updates record and allows keeping existing password', function () {
    $superAdmin = User::where('role', 'super_admin')->first();
    $staff = User::factory()->create([
        'name' => 'Old Staff Name',
        'email' => 'staff1@test.com',
        'role' => 'staff',
        'password' => bcrypt('OriginalPassword123'),
    ]);

    $payload = [
        'name' => 'Updated Staff Name',
        'email' => 'staff1@test.com',
        'role' => 'staff',
        'password' => '', // blank password should not change original password
        'spatie_role' => 'Librarian/Staff',
    ];

    $this->actingAs($superAdmin)
        ->put(route('users.update', $staff), $payload)
        ->assertRedirect();

    $staff->refresh();
    expect($staff->name)->toBe('Updated Staff Name');
    expect(password_verify('OriginalPassword123', $staff->password))->toBeTrue();
});

test('changing a staff account to student replaces its staff preset', function () {
    $superAdmin = User::where('role', 'super_admin')->first();
    $staff = User::factory()->create([
        'name' => 'Changed Role User',
        'email' => 'changed-role@test.com',
        'role' => 'staff',
    ]);

    $this->actingAs($superAdmin)
        ->put(route('users.update', $staff), [
            'name' => $staff->name,
            'email' => $staff->email,
            'role' => 'user',
        ])
        ->assertRedirect();

    $staff->refresh();

    expect($staff->role)->toBe('user');
    expect($staff->getRoleNames()->all())->toBe(['Viewer']);
});

test('ordinary admin cannot modify or delete super admin', function () {
    $admin = User::factory()->create(['role' => 'admin']);
    $superAdmin = User::where('role', 'super_admin')->first();

    // Try modifying
    $this->actingAs($admin)
        ->put(route('users.update', $superAdmin), [
            'name' => 'Hacked Name',
            'email' => $superAdmin->email,
            'role' => 'staff',
        ])
        ->assertForbidden();

    // Try deleting
    $this->actingAs($admin)
        ->delete(route('users.destroy', $superAdmin))
        ->assertForbidden();

    $superAdmin->refresh();
    expect($superAdmin->role)->toBe('super_admin');
});

test('user cannot delete or deactivate own account from user management', function () {
    $superAdmin = User::where('role', 'super_admin')->first();

    $this->actingAs($superAdmin)
        ->delete(route('users.destroy', $superAdmin))
        ->assertSessionHas('error');

    $this->actingAs($superAdmin)
        ->patch(route('users.status', $superAdmin))
        ->assertSessionHas('error');
});

test('borrower with active or overdue loan cannot be deleted', function () {
    $superAdmin = User::where('role', 'super_admin')->first();
    $student = User::factory()->create(['role' => 'user']);

    $book = Book::create([
        'id' => 'BK-9999',
        'title' => 'Test Book for Deletion Rule',
        'author' => 'Author Test',
        'category' => 'Fiction',
        'qty' => 5,
        'status' => 'Available',
    ]);

    // Create active loan for this student
    Loan::create([
        'user_id' => $student->id,
        'book_id' => $book->id,
        'transaction_code' => 'TXN-TEST-1234',
        'borrowed_at' => now(),
        'due_at' => now()->addDays(7),
        'status' => 'active',
    ]);

    $this->actingAs($superAdmin)
        ->delete(route('users.destroy', $student))
        ->assertSessionHas('error');

    expect(User::find($student->id))->not->toBeNull();
});

test('user status can be toggled between active and inactive', function () {
    $superAdmin = User::where('role', 'super_admin')->first();
    $staff = User::factory()->create(['role' => 'staff', 'is_active' => true]);

    $this->actingAs($superAdmin)
        ->patch(route('users.status', $staff))
        ->assertRedirect();

    $staff->refresh();
    expect($staff->is_active)->toBeFalse();

    // Toggle back
    $this->actingAs($superAdmin)
        ->patch(route('users.status', $staff))
        ->assertRedirect();

    $staff->refresh();
    expect($staff->is_active)->toBeTrue();
});

test('search and filter work correctly', function () {
    $superAdmin = User::where('role', 'super_admin')->first();

    User::factory()->create(['name' => 'Alice Johnson', 'email' => 'alice@test.com', 'role' => 'user']);
    User::factory()->create(['name' => 'Bob Smith', 'email' => 'bob@test.com', 'role' => 'staff']);

    // Search for Alice
    $response = $this->actingAs($superAdmin)
        ->get(route('users.index', ['search' => 'Alice']))
        ->assertOk();

    $usersData = $response->viewData('page')['props']['users']['data'];
    expect(collect($usersData)->pluck('name'))->toContain('Alice Johnson')
        ->not->toContain('Bob Smith');
});
