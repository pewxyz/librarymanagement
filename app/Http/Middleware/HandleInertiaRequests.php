<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            // Single canonical auth share — includes permissions, spatie_roles, and role flags
            // so the frontend can make permission-based decisions without extra API calls.
            'auth' => [
                'user' => $user ? array_merge($user->toArray(), [
                    'avatar' => $user->avatar
                        ? '/storage/'.ltrim($user->avatar, '/')
                        : null,
                    'active_loans_count' => $user->loans()->whereNull('returned_at')->count(),
                    'role_label' => $user->getRoleLabel(),
                    'is_super_admin' => $user->isSuperAdmin(),
                    'is_admin' => $user->isAdmin(),
                    'is_staff' => $user->isStaff(),
                    // The full list of effective permissions (role + direct).
                    // Used by the frontend `can()` helper to show/hide UI elements.
                    'permissions' => $user->getAccountPermissions()->pluck('name')->values(),
                    'spatie_roles' => $user->getRoleNames()->values(),
                ]) : null,
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'flash' => [
                'success' => $request->session()->get('success'),
                'error' => $request->session()->get('error'),
            ],
            'notifications' => $user?->unreadNotifications
                ->take(10)
                ->map(fn ($notification): array => [
                    'id' => $notification->id,
                    'title' => $notification->data['title'] ?? 'Library update',
                    'message' => $notification->data['message'] ?? '',
                    'type' => $notification->data['type'] ?? 'activity',
                    'created_at' => $notification->created_at?->diffForHumans(),
                ])
                ->values() ?? [],
        ];
    }
}
