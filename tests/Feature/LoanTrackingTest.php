<?php

use App\Models\Book;
use App\Models\Loan;
use App\Models\User;

function makeLoanTestBook(): Book
{
    return Book::query()->create([
        'id' => 'BK-9001',
        'title' => 'Loan Test Book',
        'author' => 'Test Author',
        'category' => 'Testing',
        'borrow_fee' => 1.00,
        'qty' => 1,
        'status' => 'Available',
    ]);
}

test('borrowing a book creates a persistent loan record', function () {
    $user = User::factory()->create(['role' => 'user']);
    $admin = User::factory()->create(['role' => 'admin']);
    $book = makeLoanTestBook();

    $this->actingAs($user)
        ->post(route('books.borrow', $book))
        ->assertRedirect();

    $this->assertDatabaseHas('loans', [
        'user_id' => $user->id,
        'book_id' => $book->id,
        'status' => 'active',
    ]);

    $notification = $admin->unreadNotifications()->latest()->first();

    expect($notification)->not->toBeNull()
        ->and($notification->data['title'])->toBe('Book borrowed')
        ->and($notification->data['message'])->toContain($user->name)
        ->and($notification->data['message'])->toContain($book->title)
        ->and($notification->data['type'])->toBe('borrow');
});

test('an admin can return a book and records the completed loan', function () {
    $borrower = User::factory()->create(['role' => 'user']);
    $admin = User::factory()->create(['role' => 'admin']);
    $book = makeLoanTestBook();

    $this->actingAs($borrower)->post(route('books.borrow', $book));
    $loan = Loan::query()->where('book_id', $book->id)->latest('borrowed_at')->firstOrFail();

    $this->actingAs($admin)
        ->post(route('books.return', $book))
        ->assertRedirect()
        ->assertSessionHas('success', "Successfully returned '{$book->title}'!");

    expect($loan->refresh()->status)->toBe('returned')
        ->and($loan->returned_at)->not->toBeNull()
        ->and($book->refresh()->qty)->toBe(1);
});

test('a borrower can return their own book and receives confirmation', function () {
    $borrower = User::factory()->create(['role' => 'user']);
    $book = makeLoanTestBook();

    $this->actingAs($borrower)->post(route('books.borrow', $book));

    $this->actingAs($borrower)
        ->post(route('books.return', $book))
        ->assertRedirect()
        ->assertSessionHas('success', "Successfully returned '{$book->title}'!");

    expect(Loan::query()->where('book_id', $book->id)->firstOrFail()->status)->toBe('returned');
});

test('a borrower cannot return another borrowers book', function () {
    $borrower = User::factory()->create(['role' => 'user']);
    $otherBorrower = User::factory()->create(['role' => 'user']);
    $book = makeLoanTestBook();

    $this->actingAs($otherBorrower)->post(route('books.borrow', $book));

    $this->actingAs($borrower)
        ->post(route('books.return', $book))
        ->assertRedirect()
        ->assertSessionHas('error', "No active loan found for '{$book->title}'.");

    expect(Loan::query()->where('book_id', $book->id)->firstOrFail()->status)->toBe('active');
});
