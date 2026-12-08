<?php

namespace App\Http\Controllers;

use App\Models\Book;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;
use Spatie\Permission\PermissionRegistrar;

class TrashController extends Controller
{
    // ── Authorization helper ──────────────────────────────────────────────────

    /**
     * Authorize the current user against a Spatie permission.
     * Super Admin always passes (consistent with existing controller patterns).
     */
    private function authorizeTrash(Request $request, string $permission): void
    {
        $user = $request->user();

        abort_unless($user?->hasAccountPermission($permission), 403, 'You do not have permission to perform this action.');
    }

    // ── Actions ───────────────────────────────────────────────────────────────

    /**
     * GET /trash
     * List all soft-deleted Books and Users.
     * Requires: view trash
     */
    public function index(Request $request): Response
    {
        $this->authorizeTrash($request, 'view trash');

        $trashedBooks = Book::onlyTrashed()
            ->orderByDesc('deleted_at')
            ->get()
            ->toBase()
            ->map(fn (Book $book) => [
                'type' => 'book',
                'id' => $book->id,
                'label' => $book->title,
                'sub_label' => "Author: {$book->author} · Category: {$book->category}",
                'deleted_at' => $book->deleted_at?->format('M d, Y H:i'),
                'deleted_at_raw' => $book->deleted_at?->toIso8601String(),
            ]);

        $trashedUsers = User::onlyTrashed()
            ->orderByDesc('deleted_at')
            ->get()
            ->toBase()
            ->map(fn (User $user) => [
                'type' => 'user',
                'id' => $user->id,
                'label' => $user->name,
                'sub_label' => "Email: {$user->email} · Role: {$user->getRoleLabel()}",
                'deleted_at' => $user->deleted_at?->format('M d, Y H:i'),
                'deleted_at_raw' => $user->deleted_at?->toIso8601String(),
            ]);

        $allItems = $trashedBooks->concat($trashedUsers)->sortByDesc('deleted_at_raw')->values();

        return Inertia::render('trash/index', [
            'trashedItems' => $allItems,
            'counts' => [
                'books' => $trashedBooks->count(),
                'users' => $trashedUsers->count(),
                'total' => $allItems->count(),
            ],
        ]);
    }

    /**
     * POST /trash/{type}/{id}/restore
     * Restore a single soft-deleted record.
     * Requires: restore trash
     */
    public function restore(Request $request, string $type, string $id): RedirectResponse
    {
        $this->authorizeTrash($request, 'restore trash');

        if ($type === 'book') {
            $book = $this->findTrashedBook($id);
            $book->restore();

            return back()->with('success', "\"{$book->title}\" has been restored successfully.");
        }

        $user = $this->findTrashedUser($id);
        $user->restore();

        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', "\"{$user->name}\" has been restored successfully.");
    }

    /**
     * DELETE /trash/{type}/{id}
     * Permanently delete a single soft-deleted record.
     * Requires: permanently delete trash
     */
    public function forceDelete(Request $request, string $type, string $id): RedirectResponse
    {
        $this->authorizeTrash($request, 'permanently delete trash');

        if ($type === 'book') {
            $book = $this->findTrashedBook($id);
            $book->forceDelete();

            app()[PermissionRegistrar::class]->forgetCachedPermissions();

            return back()->with('success', "\"{$book->title}\" has been permanently deleted.");
        }

        $user = $this->findTrashedUser($id);

        // Safety: user with active/overdue loans cannot be force-deleted
        if ($user->loans()->whereIn('status', ['active', 'overdue'])->exists()) {
            return back()->with('error', "Cannot permanently delete \"{$user->name}\". They have active or overdue loans. Process returns first.");
        }

        // Safety: cannot destroy the only Super Admin
        if ($user->isSuperAdmin()) {
            $liveSuperAdminCount = User::where('role', 'super_admin')->count();
            if ($liveSuperAdminCount < 1) {
                return back()->with('error', 'Cannot permanently delete the only Super Administrator account in the system.');
            }
        }

        $user->forceDelete();

        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        return back()->with('success', "\"{$user->name}\" has been permanently deleted.");
    }

    /**
     * DELETE /trash/empty
     * Permanently delete ALL trashed records, subject to safety checks.
     * Requires: empty trash
     */
    public function empty(Request $request): RedirectResponse
    {
        $this->authorizeTrash($request, 'empty trash');

        $skipped = [];
        $deleted = 0;

        // Permanently delete all trashed books
        Book::onlyTrashed()->each(function (Book $book) use (&$deleted) {
            $book->forceDelete();
            $deleted++;
        });

        $liveSuperAdmins = User::where('role', 'super_admin')->count();

        // Permanently delete trashed users (with safety checks)
        User::onlyTrashed()->each(function (User $user) use (&$deleted, &$skipped, $liveSuperAdmins) {
            if ($user->loans()->whereIn('status', ['active', 'overdue'])->exists()) {
                $skipped[] = "\"{$user->name}\" (has active loans)";

                return;
            }

            if ($user->isSuperAdmin() && $liveSuperAdmins < 1) {
                $skipped[] = "\"{$user->name}\" (only Super Admin)";

                return;
            }

            $user->forceDelete();
            $deleted++;
        });

        app()[PermissionRegistrar::class]->forgetCachedPermissions();

        if ($deleted === 0 && empty($skipped)) {
            return back()->with('success', 'Trash is already empty - nothing to delete.');
        }

        $message = "Trash emptied: {$deleted} item(s) permanently deleted.";

        if (! empty($skipped)) {
            $message .= ' Skipped: '.implode(', ', $skipped).'.';

            return back()->with('error', $message);
        }

        return back()->with('success', $message);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    /** Resolve a trashed book by ID, or abort 404. */
    private function findTrashedBook(string $id): Book
    {
        return Book::onlyTrashed()->findOrFail($id);
    }

    /** Resolve a trashed user by ID, or abort 404. */
    private function findTrashedUser(string $id): User
    {
        return User::onlyTrashed()->findOrFail((int) $id);
    }
}
