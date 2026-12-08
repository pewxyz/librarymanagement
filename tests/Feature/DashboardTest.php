<?php

use App\Models\User;
use Inertia\Testing\AssertableInertia as Assert;

test('guests are redirected to the login page', function () {
    $response = $this->get(route('dashboard'));
    $response->assertRedirect(route('login'));
});

test('authenticated users can visit the dashboard', function () {
    $user = User::factory()->create();
    $this->actingAs($user);

    $this->get(route('dashboard'))
        ->assertOk()
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->has('stats')
            ->has('books')
            ->has('categoryDist')
        );
});

test('a student with a stale staff preset sees the student dashboard', function () {
    $student = User::factory()->create(['role' => 'user']);
    $student->assignRole('Librarian/Staff');

    $this->actingAs($student)
        ->get(route('books.create'))
        ->assertForbidden();

    $this->actingAs($student)
        ->get(route('dashboard'))
        ->assertInertia(fn (Assert $page) => $page
            ->component('dashboard')
            ->where('isAdmin', false)
            ->has('myLoans')
        );
});
