<?php

namespace App\Http\Controllers;

use App\Concerns\PasswordValidationRules;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Password;

class AdminUserController extends Controller
{
    use PasswordValidationRules;

    /**
     * Create an account category permitted to the current user.
     */
    public function store(Request $request): RedirectResponse
    {
        $currentUser = $request->user();

        $rolePermissions = [
            'admin' => 'add admins',
            'staff' => 'add staff',
            'user' => 'add users',
        ];
        $allowedRoles = array_keys(array_filter(
            $rolePermissions,
            fn (string $permission): bool => $currentUser->hasAccountPermission($permission),
        ));

        abort_unless($allowedRoles !== [], 403, 'You do not have permission to create accounts.');
        $validated = Validator::make($request->all(), [
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'string', 'email', 'max:255', Rule::unique(User::class)],
            'role' => ['required', Rule::in($allowedRoles)],
            'password' => ['required', 'string', Password::default(), 'confirmed'],
        ], [
            'email.unique' => 'This email address is already registered.',
            'role.in' => 'You are not authorized to create this account type.',
        ])->validate();

        $user = User::create([
            'name' => $validated['name'],
            'email' => $validated['email'],
            'password' => Hash::make($validated['password']),
            'role' => $validated['role'],
        ]);

        // Assign the corresponding Spatie role
        $spatiRoleName = match ($validated['role']) {
            'admin' => 'Admin',
            'staff' => 'Librarian/Staff',
            'user' => 'Viewer',
            default => null,
        };

        if ($spatiRoleName) {
            $user->assignRole($spatiRoleName);
        }

        return back()->with('success', "New {$validated['role']} account created successfully.");
    }
}
