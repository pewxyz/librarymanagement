<?php

use App\Http\Controllers\AdminUserController;
use App\Http\Controllers\BookController;
use App\Http\Controllers\NotificationController;
use App\Http\Controllers\RoleController;
use App\Http\Controllers\TrashController;
use App\Http\Controllers\UserController;
use App\Http\Middleware\SuperAdminMiddleware;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');

Route::middleware(['auth', 'verified', 'active'])->group(function () {
    Route::get('dashboard', [BookController::class, 'dashboard'])->name('dashboard');

    Route::get('books', [BookController::class, 'index'])->name('books.index');
    Route::post('books/{book}/borrow', [BookController::class, 'borrow'])->name('books.borrow');
    Route::get('loans', [BookController::class, 'loans'])->name('loans.index');
    Route::get('overdue', [BookController::class, 'overdue'])->name('overdue.index');
    Route::get('returns', [BookController::class, 'returns'])->name('returns.index');
    Route::post('books/{book}/return', [BookController::class, 'returnBook'])->name('books.return');
    Route::post('notifications/concerns', [NotificationController::class, 'concern'])->name('notifications.concern');
    Route::post('notifications/read', [NotificationController::class, 'markRead'])->name('notifications.read');
    Route::post('notifications/{id}/read', [NotificationController::class, 'markOneRead'])->name('notifications.read-one');

    // â”€â”€ Admin + Super Admin protected routes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    // Module access is authorized by each resource's configured Spatie permissions.
    Route::get('borrowers', [BookController::class, 'borrowers'])->name('borrowers.index');
    Route::get('books/create', [BookController::class, 'create'])->name('books.create');
    Route::get('books/sql', [BookController::class, 'sql'])->name('books.sql');
    Route::post('books', [BookController::class, 'store'])->name('books.store');
    Route::put('books/{book}', [BookController::class, 'update'])->name('books.update');
    Route::delete('books/{book}', [BookController::class, 'destroy'])->name('books.destroy');

    // Legacy account creation endpoint.
    Route::post('admin/users', [AdminUserController::class, 'store'])->name('admin.users.store');

    Route::get('users', [UserController::class, 'index'])->name('users.index');
    Route::post('users', [UserController::class, 'store'])->name('users.store');
    Route::put('users/{user}', [UserController::class, 'update'])->name('users.update');
    Route::patch('users/{user}/status', [UserController::class, 'toggleStatus'])->name('users.status');
    Route::delete('users/{user}', [UserController::class, 'destroy'])->name('users.destroy');

    // Legacy staff route compatibility.
    Route::get('staff', fn () => redirect()->route('users.index'))->name('staff.index');
    Route::post('staff', [UserController::class, 'store'])->name('staff.store');
    Route::put('staff/{user}', [UserController::class, 'update'])->name('staff.update');
    Route::delete('staff/{user}', [UserController::class, 'destroy'])->name('staff.destroy');
    // ── Trash Management ──────────────────────────────────────────────────
    Route::get('trash', [TrashController::class, 'index'])->name('trash.index');
    Route::post('trash/{type}/{id}/restore', [TrashController::class, 'restore'])->name('trash.restore');
    Route::delete('trash/empty', [TrashController::class, 'empty'])->name('trash.empty');
    Route::delete('trash/{type}/{id}', [TrashController::class, 'forceDelete'])->name('trash.force-delete');

    // â”€â”€ Super Admin-only routes â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€
    Route::middleware(SuperAdminMiddleware::class)->group(function () {
        // Roles & Permissions management
        Route::get('roles', fn () => redirect()->route('users.index', ['tab' => 'roles']))->name('roles.index');
        Route::put('roles/{role}/permissions', [RoleController::class, 'updatePermissions'])->name('roles.update-permissions');
        Route::put('users/roles/{role}/permissions', [RoleController::class, 'updatePermissions'])->name('users.roles.permissions');
    });
});

require __DIR__.'/settings.php';
