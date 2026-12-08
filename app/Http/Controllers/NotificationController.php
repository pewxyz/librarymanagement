<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Notifications\LibraryActivityNotification;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Facades\Notification;

class NotificationController extends Controller
{
    public function concern(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'subject' => ['required', 'string', 'max:120'],
            'message' => ['required', 'string', 'max:1000'],
        ]);

        Notification::send(
            User::query()->where('role', 'admin')->get(),
            new LibraryActivityNotification(
                'New library concern',
                $request->user()->name.': '.$validated['subject'].' - '.$validated['message'],
                'concern',
            ),
        );

        return back()->with('success', 'Your concern was sent to the library administrator.');
    }

    public function markRead(Request $request): RedirectResponse
    {
        $request->user()->unreadNotifications->markAsRead();

        return back();
    }

    public function markOneRead(Request $request, string $id): RedirectResponse
    {
        $notification = DatabaseNotification::query()
            ->where('id', $id)
            ->where('notifiable_id', $request->user()->id)
            ->first();

        $notification?->markAsRead();

        return back();
    }
}
