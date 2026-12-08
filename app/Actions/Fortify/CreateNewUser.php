<?php

namespace App\Actions\Fortify;

use App\Concerns\PasswordValidationRules;
use App\Concerns\ProfileValidationRules;
use App\Models\User;
use Illuminate\Support\Facades\Validator;
use Laravel\Fortify\Contracts\CreatesNewUsers;

class CreateNewUser implements CreatesNewUsers
{
    use PasswordValidationRules, ProfileValidationRules;

    /**
     * Validate and create a newly registered user.
     *
     * @param  array<string, string>  $input
     */
    public function create(array $input): User
    {
        Validator::make($input, [
            ...$this->profileRules(),
            ...$this->studentProfileRules(),
            'password' => $this->passwordRules(),
        ], [
            'student_id.unique' => 'This student ID is already registered.',
            'email.unique' => 'This email address is already registered.',
        ])->validate();

        return User::create([
            'name' => $input['name'],
            'student_id' => $input['student_id'],
            'email' => $input['email'],
            'contact_number' => $input['contact_number'],
            'course_program' => $input['course_program'],
            'year_level' => $input['year_level'],
            'password' => $input['password'],
            'role' => 'user', // public registration always creates a patron – never admin/staff
        ]);
    }
}
