<?php

namespace App\Http\Controllers\Auth;

use App\Concerns\PasswordValidationRules;
use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class PasswordCodeController extends Controller
{
    use PasswordValidationRules;

    public function create(Request $request): Response
    {
        return Inertia::render('auth/forgot-password', [
            'status' => $request->session()->get('status'),
            'step' => $request->session()->has('password_code_email') ? 'code' : 'email',
            'email' => $request->session()->get('password_code_email'),
        ]);
    }

    public function send(Request $request): RedirectResponse
    {
        $validated = $request->validate(['email' => ['required', 'email']]);
        $user = User::query()->where('email', $validated['email'])->first();

        if ($user) {
            $code = (string) random_int(100000, 999999);
            $request->session()->put([
                'password_code_email' => $user->email,
                'password_code_hash' => Hash::make($code),
                'password_code_expires_at' => now()->addMinutes(10),
                'password_code_verified' => false,
            ]);

            Mail::raw("Your SmartLib password reset code is: {$code}\n\nThis code expires in 10 minutes.", function ($message) use ($user): void {
                $message->to($user->email)->subject('SmartLib password reset code');
            });
        }

        return back()->with('status', 'If that email is registered, a verification code has been sent.');
    }

    public function verify(Request $request): RedirectResponse
    {
        $request->validate(['code' => ['required', 'digits:6']]);
        $expiresAt = $request->session()->get('password_code_expires_at');
        $hash = $request->session()->get('password_code_hash');

        if (! $hash || ! $expiresAt || now()->isAfter($expiresAt) || ! Hash::check($request->string('code')->toString(), $hash)) {
            throw ValidationException::withMessages(['code' => 'The code is invalid or expired.']);
        }

        $request->session()->put('password_code_verified', true);

        return back()->with('status', 'Code verified. You can now create a new password.');
    }

    public function update(Request $request): RedirectResponse
    {
        if (! $request->session()->get('password_code_verified')) {
            throw ValidationException::withMessages(['code' => 'Verify the email code first.']);
        }

        $validated = $request->validate([
            'password' => $this->passwordRules(),
        ]);
        $user = User::query()->where('email', $request->session()->get('password_code_email'))->firstOrFail();
        $user->update(['password' => $validated['password']]);
        $request->session()->forget(['password_code_email', 'password_code_hash', 'password_code_expires_at', 'password_code_verified']);

        return to_route('login')->with('status', 'Password changed successfully.');
    }
}
