<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Symfony\Component\HttpFoundation\Response;

/**
 * Block deactivated accounts from accessing protected routes.
 *
 * If an authenticated user's account has is_active = false, they are
 * logged out and redirected to login with an appropriate error message.
 * This prevents deactivated users from continuing to use the system
 * after their session was already established before deactivation.
 */
class EnsureUserIsActive
{
    /**
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if ($user && ! ($user->is_active ?? true)) {
            Auth::logout();

            $request->session()->invalidate();
            $request->session()->regenerateToken();

            return redirect()->route('login')->withErrors([
                'email' => 'Your account has been deactivated. Please contact a system administrator.',
            ]);
        }

        return $next($request);
    }
}
