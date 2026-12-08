<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class AdminMiddleware
{
    /**
     * Handle an incoming request.
     *
     * Allows super_admin, admin, and staff roles through.
     * Regular users (role = 'user') are blocked with 403.
     *
     * @param  Closure(Request): (Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        abort_unless(
            $user && ($user->isSuperAdmin() || $user->isAdmin() || $user->isStaff()),
            403
        );

        return $next($request);
    }
}
