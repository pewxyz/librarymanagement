<?php

use App\Models\User;
use Laravel\Fortify\Features;

beforeEach(function () {
    $this->skipUnlessFortifyHas(Features::registration());
});

test('registration screen can be rendered', function () {
    $response = $this->get(route('register'));

    $response->assertOk();
});

test('new users can register', function () {
    $response = $this->post(route('register.store'), [
        'student_id' => 'STU-1001',
        'name' => 'Test User',
        'email' => 'test@example.com',
        'contact_number' => '09171234567',
        'course_program' => 'Computer Science',
        'year_level' => '3rd Year',
        'password' => 'password',
        'password_confirmation' => 'password',
    ]);

    $this->assertAuthenticated();
    $this->assertDatabaseHas('users', [
        'student_id' => 'STU-1001',
        'name' => 'Test User',
        'course_program' => 'Computer Science',
        'year_level' => '3rd Year',
    ]);
    $response->assertRedirect(route('dashboard', absolute: false));
});

test('a student cannot register twice with the same student id', function () {
    $firstRegistration = [
        'student_id' => 'STU-1001',
        'name' => 'First User',
        'email' => 'first@example.com',
        'contact_number' => '09171234567',
        'course_program' => 'Computer Science',
        'year_level' => '3rd Year',
        'password' => 'password',
        'password_confirmation' => 'password',
    ];

    $this->post(route('register.store'), $firstRegistration);
    $this->post(route('logout'));

    $secondRegistration = [...$firstRegistration, 'email' => 'second@example.com'];

    $this->from(route('register'))
        ->post(route('register.store'), $secondRegistration)
        ->assertRedirect(route('register'))
        ->assertSessionHasErrors([
            'student_id' => 'This student ID is already registered.',
        ]);

    expect(User::query()->where('student_id', 'STU-1001')->count())->toBe(1);
});
