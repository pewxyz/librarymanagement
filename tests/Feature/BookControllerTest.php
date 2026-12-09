<?php

use App\Models\Book;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected away from the library dashboard', function () {
    $this->get(route('dashboard'))->assertRedirect(route('login'));
});

test('authenticated users see catalog stats on the dashboard', function () {
    $user = User::factory()->create(['role' => 'admin']);
    Book::factory()->create([
        'title' => 'Seed Title',
        'status' => 'Available',
        'qty' => 4,
        'borrow_fee' => 10,
    ]);
    Book::factory()->outOfStock()->create();

    $this->actingAs($user)
        ->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('stats.totalTitles', 2)
            ->where('stats.available', 1)
            ->where('stats.outOfStock', 1)
            ->has('books', 2)
            ->has('categoryDist')
        );
});

test('guests cannot view the catalog', function () {
    $this->get(route('books.index'))->assertRedirect(route('login'));
});

test('authenticated users can view the catalog', function () {
    $user = User::factory()->create();
    Book::factory()->create(['title' => 'Catalog Book']);

    $this->actingAs($user)
        ->get(route('books.index'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('books/index')
            ->has('books', 1)
        );
});

test('the catalog orders books by their numeric id', function () {
    Book::query()->create([
        'id' => 'BK-1002',
        'title' => 'Second Book',
        'author' => 'Test Author',
        'category' => 'Testing',
        'borrow_fee' => 1.00,
        'qty' => 1,
        'status' => 'Available',
    ]);
    Book::query()->create([
        'id' => 'BK-1001',
        'title' => 'First Book',
        'author' => 'Test Author',
        'category' => 'Testing',
        'borrow_fee' => 1.00,
        'qty' => 1,
        'status' => 'Available',
    ]);

    expect(Book::catalog()->pluck('id')->all())->toBe(['BK-1001', 'BK-1002']);
});

test('admins can view the add book page', function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->get(route('books.create'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('books/create'));
});

test('admins can view the sql page', function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->get(route('books.sql'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page->component('books/sql'));
});

test('a book is not created when required fields are missing', function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->from(route('books.create'))
        ->post(route('books.store'), [])
        ->assertRedirect(route('books.create'))
        ->assertSessionHasErrors(['title', 'author', 'category', 'borrow_fee', 'qty', 'status']);

    $this->assertDatabaseCount('books', 0);
});

test('an admin can add a book', function () {
    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->post(route('books.store'), [
            'title' => 'Dune',
            'author' => 'Frank Herbert',
            'category' => 'Science Fiction',
            'borrow_fee' => 16.75,
            'qty' => 5,
            'status' => 'Available',
        ])
        ->assertRedirect(route('books.index'))
        ->assertSessionHas('success');

    $this->assertDatabaseHas('books', [
        'title' => 'Dune',
        'author' => 'Frank Herbert',
        'status' => 'Available',
    ]);
});

test('an authenticated user can add a book with a cover image', function () {
    Storage::fake('public');

    $image = UploadedFile::fake()->image('dune.jpg');

    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->post(route('books.store'), [
            'title' => 'Dune',
            'author' => 'Frank Herbert',
            'category' => 'Science Fiction',
            'borrow_fee' => 1.50,
            'qty' => 5,
            'status' => 'Available',
            'image' => $image,
        ])
        ->assertRedirect(route('books.index'));

    $book = Book::query()->where('title', 'Dune')->firstOrFail();

    expect($book->image_path)->not->toBeNull();
    Storage::disk('public')->assertExists($book->image_path);
});

test('an admin can update a book', function () {
    $book = Book::factory()->create(['title' => 'Old Title', 'qty' => 4]);

    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->from(route('books.index'))
        ->put(route('books.update', $book), [
            'title' => 'New Title',
            'author' => $book->author,
            'category' => $book->category,
            'borrow_fee' => $book->borrow_fee,
            'qty' => 7,
            'status' => 'Borrowed',
        ])
        ->assertRedirect(route('books.index'))
        ->assertSessionHas('success');

    expect($book->refresh()->title)->toBe('New Title');
    expect($book->qty)->toBe(7);
    expect($book->status)->toBe('Borrowed');
});

test('an admin can delete a book', function () {
    $book = Book::factory()->create();

    $this->actingAs(User::factory()->create(['role' => 'admin']))
        ->from(route('books.index'))
        ->delete(route('books.destroy', $book))
        ->assertRedirect(route('books.index'))
        ->assertSessionHas('success');

    $this->assertSoftDeleted($book);
});
