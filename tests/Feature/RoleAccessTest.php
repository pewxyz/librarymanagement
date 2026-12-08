<?php

use App\Models\Book;
use App\Models\Loan;
use App\Models\User;
use Spatie\Permission\PermissionRegistrar;

test('regular users cannot access book management pages', function () {
    $user = User::factory()->create(['role' => 'user']);

    $this->actingAs($user)
        ->get(route('books.create'))
        ->assertForbidden();
});

test('admins can access book management pages', function () {
    $admin = User::factory()->create(['role' => 'admin']);

    $this->actingAs($admin)
        ->get(route('books.create'))
        ->assertOk();
});

test('staff without add books permission cannot open the add book page', function () {
    $staff = User::factory()->create(['role' => 'staff']);
    $staff->syncRoles('Viewer');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $this->actingAs($staff)
        ->get(route('books.create'))
        ->assertForbidden();
});

test('staff with add books permission can open the add book page', function () {
    $staff = User::factory()->create(['role' => 'staff']);
    $staff->syncRoles('Viewer');
    $staff->givePermissionTo('add books');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $this->actingAs($staff)
        ->get(route('books.create'))
        ->assertOk();
});

test('students granted add books can open the add book page', function () {
    $student = User::factory()->create(['role' => 'user']);
    $student->syncRoles('Viewer');
    $student->givePermissionTo('add books');
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $this->actingAs($student)
        ->get(route('books.create'))
        ->assertOk();
});

test('regular users cannot access borrowers directory', function () {
    $user = User::factory()->create(['role' => 'user']);

    $this->actingAs($user)
        ->get(route('borrowers.index'))
        ->assertForbidden();
});

test('students with return permission cannot return another users loan', function () {
    $student = User::factory()->create(['role' => 'user']);
    $student->syncRoles('Viewer');
    $student->givePermissionTo('process return');

    $otherBorrower = User::factory()->create(['role' => 'user']);
    $book = Book::create([
        'id' => 'BK-RETURN-001',
        'title' => 'Borrowed by Another Student',
        'author' => 'Author',
        'category' => 'Fiction',
        'qty' => 1,
        'status' => 'Borrowed',
    ]);
    $loan = Loan::create([
        'user_id' => $otherBorrower->id,
        'book_id' => $book->id,
        'transaction_code' => 'TX-RETURN-001',
        'borrowed_at' => now(),
        'due_at' => now()->addDays(7),
        'status' => 'active',
    ]);
    app()[PermissionRegistrar::class]->forgetCachedPermissions();

    $this->actingAs($student)
        ->post(route('books.return', $book))
        ->assertSessionHas('error');

    expect($loan->refresh()->status)->toBe('active');
});

test('regular users can access their circulation pages', function () {
    $user = User::factory()->create(['role' => 'user']);

    foreach (['loans.index', 'overdue.index', 'returns.index'] as $routeName) {
        $this->actingAs($user)
            ->get(route($routeName))
            ->assertOk();
    }
});
