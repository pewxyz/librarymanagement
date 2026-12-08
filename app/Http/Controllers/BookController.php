<?php

namespace App\Http\Controllers;

use App\Http\Requests\BookRequest;
use App\Models\Book;
use App\Models\Loan;
use App\Models\User;
use App\Notifications\LibraryActivityNotification;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Inertia\Response;

class BookController extends Controller
{
    public function dashboard(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user?->hasAccountPermission('view dashboard'), 403);

        $props = $this->libraryProps($request);
        $isSuperAdmin = $user->isSuperAdmin();
        $isAdmin = $isSuperAdmin || $user->hasAccountPermission('view reports');

        if ($isAdmin) {
            $totalActive = Loan::query()->whereIn('status', ['active', 'overdue'])->count();
            $totalOverdue = Loan::query()->where('status', 'overdue')->count();
            $totalReturned = Loan::query()->where('status', 'returned')->count();
            $totalBorrowers = User::query()->where('role', 'user')->count();

            $trends = [];
            for ($i = 6; $i >= 0; $i--) {
                $targetDate = now()->subDays($i);
                $dateStr = $targetDate->toDateString();
                $trends[] = [
                    'day' => $targetDate->format('D'),
                    'date' => $dateStr,
                    'checkouts' => Loan::query()->whereDate('borrowed_at', $dateStr)->count(),
                    'returns' => Loan::query()->whereDate('returned_at', $dateStr)->count(),
                ];
            }

            $props['adminStats'] = [
                'totalBorrowers' => $totalBorrowers,
                'totalOverdue' => $totalOverdue,
                'totalReturned' => $totalReturned,
                'totalActive' => $totalActive,
                // Extra stats visible to Super Admin
                'totalAdmins' => $isSuperAdmin ? User::query()->where('role', 'admin')->count() : null,
                'totalStaff' => $isSuperAdmin ? User::query()->where('role', 'staff')->count() : null,
                'totalBooks' => $isSuperAdmin ? Book::count() : null,
                'availableBooks' => $isSuperAdmin ? Book::query()->where('qty', '>', 0)->count() : null,
            ];

            $props['recentActivity'] = Loan::query()
                ->with(['book', 'user'])
                ->latest('updated_at')
                ->take(6)
                ->get()
                ->map(fn (Loan $loan): array => $this->loanView($loan))
                ->values();

            $props['urgentOverdue'] = Loan::query()
                ->where('status', 'overdue')
                ->with(['book', 'user'])
                ->latest('due_at')
                ->take(5)
                ->get()
                ->map(fn (Loan $loan): array => $this->loanView($loan))
                ->values();

            $props['circulationTrends'] = $trends;

            // User Demographics Analytics
            $totalUsers = User::count();
            $roleCounts = User::selectRaw('role, count(*) as count')
                ->groupBy('role')
                ->pluck('count', 'role')
                ->toArray();

            $roleLabels = [
                'user' => 'Students',
                'staff' => 'Librarians / Staff',
                'admin' => 'Administrators',
                'super_admin' => 'Super Admins',
            ];

            $demographicRoles = [];
            foreach (['user', 'staff', 'admin', 'super_admin'] as $r) {
                $c = $roleCounts[$r] ?? 0;
                if ($c > 0 || $r === 'user') {
                    $demographicRoles[] = [
                        'label' => $roleLabels[$r],
                        'count' => (int) $c,
                        'percent' => $totalUsers > 0 ? (int) round(($c / $totalUsers) * 100) : 0,
                    ];
                }
            }

            $courseCounts = User::whereNotNull('course_program')
                ->where('course_program', '!=', '')
                ->selectRaw('course_program, count(*) as count')
                ->groupBy('course_program')
                ->orderByDesc('count')
                ->get();
            $totalStudentsWithCourse = $courseCounts->sum('count');

            $departments = $courseCounts->map(function (User $item) use ($totalStudentsWithCourse) {
                $itemCount = (int) $item->getAttribute('count');

                return [
                    'label' => (string) $item->course_program,
                    'count' => $itemCount,
                    'percent' => $totalStudentsWithCourse > 0 ? (int) round(($itemCount / $totalStudentsWithCourse) * 100) : 0,
                ];
            })->values()->toArray();

            $props['userDemographics'] = [
                'roles' => $demographicRoles,
                'departments' => $departments,
                'totalUsers' => $totalUsers,
                'activeUsers' => (int) User::where('is_active', true)->count(),
            ];

            // Loan Health Analytics
            $totalLoans = Loan::count();
            $lateReturns = Loan::whereNotNull('returned_at')
                ->where('status', 'returned')
                ->whereColumn('returned_at', '>', 'due_at')
                ->count();
            $onTimeReturns = max(0, $totalReturned - $lateReturns);
            $onTimeRate = $totalReturned > 0 ? (int) round(($onTimeReturns / $totalReturned) * 100) : 100;

            $props['loanHealth'] = [
                'totalLoans' => $totalLoans,
                'returned' => $totalReturned,
                'active' => $totalActive,
                'overdue' => $totalOverdue,
                'onTimeRate' => $onTimeRate,
                'totalFines' => (float) Loan::sum('fine'),
            ];

            // Inventory Utilization Analytics
            $allBooks = Book::all();
            $totalCopies = (int) $allBooks->sum('qty');
            $totalTitles = $allBooks->count();
            $outOfStockTitles = $allBooks->where('qty', '<=', 0)->count();
            $borrowedCopies = $totalActive;
            $props['inventoryUtilization'] = [
                'totalTitles' => $totalTitles,
                'totalCopies' => $totalCopies,
                'availableCopies' => max(0, $totalCopies - $borrowedCopies),
                'borrowedCopies' => $borrowedCopies,
                'outOfStockTitles' => $outOfStockTitles,
                'utilizationRate' => ($totalCopies + $borrowedCopies) > 0 ? (int) round(($borrowedCopies / ($totalCopies + $borrowedCopies)) * 100) : 0,
            ];
        } else {
            $myLoans = Loan::query()
                ->where('user_id', $user->id)
                ->whereIn('status', ['active', 'overdue'])
                ->with('book')
                ->latest('borrowed_at')
                ->get()
                ->map(fn (Loan $loan): array => $this->loanView($loan))
                ->values();

            $myOverdueCount = Loan::query()->where('user_id', $user->id)->where('status', 'overdue')->count();

            $myReturnedLoans = Loan::query()
                ->where('user_id', $user->id)
                ->where('status', 'returned')
                ->with('book')
                ->latest('returned_at')
                ->take(4)
                ->get()
                ->map(fn (Loan $loan): array => $this->loanView($loan))
                ->values();

            $myTotalFines = round((float) Loan::query()->where('user_id', $user->id)->sum('fine'), 2);

            $recommendedBooks = Book::query()
                ->where('qty', '>', 0)
                ->orderByDesc('borrowed_count')
                ->take(6)
                ->get();

            $props['myLoans'] = $myLoans;
            $props['myOverdueCount'] = $myOverdueCount;
            $props['myReturnedLoans'] = $myReturnedLoans;
            $props['myTotalFines'] = $myTotalFines;
            $props['recommendedBooks'] = $recommendedBooks;
        }

        return Inertia::render('dashboard', $props);
    }

    public function index(Request $request): Response
    {
        abort_unless($request->user()?->hasAccountPermission('view books'), 403);

        return Inertia::render('books/index', $this->libraryProps($request));
    }

    public function create(Request $request): Response
    {
        $user = $request->user();

        abort_unless($user?->hasAccountPermission('add books'), 403);

        return Inertia::render('books/create', $this->libraryProps($request));
    }

    public function sql(Request $request): Response
    {
        abort_unless($request->user()?->hasAccountPermission('view reports'), 403);

        return Inertia::render('books/sql', $this->libraryProps($request));
    }

    public function borrowers(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user?->hasAccountPermission('view borrowers'), 403);

        $borrowers = User::query()
            ->where('role', 'user')
            ->latest()
            ->withCount(['loans as active_loans_count' => fn (Builder $query) => $query->whereIn('status', ['active', 'overdue'])])
            ->get();

        return Inertia::render('borrowers/index', [
            'borrowers' => $borrowers,
        ]);
    }

    public function loans(Request $request): Response
    {
        $this->markOverdueLoans();
        $loans = $this->visibleLoans($request)->whereIn('status', ['active', 'overdue'])->latest('borrowed_at')->get();

        return Inertia::render('loans/index', [
            'books' => $loans->map(fn (Loan $loan): array => $this->loanView($loan))->values(),
            'stats' => [
                'active' => $loans->count(),
                'inGoodStanding' => $loans->where('status', 'active')->count(),
                'overdue' => $loans->where('status', 'overdue')->count(),
            ],
        ]);
    }

    public function overdue(Request $request): Response
    {
        $this->markOverdueLoans();

        return Inertia::render('overdue/index', [
            'loans' => $this->visibleLoans($request)->where('status', 'overdue')->latest('due_at')->get()->map(fn (Loan $loan): array => $this->loanView($loan))->values(),
        ]);
    }

    public function returns(Request $request): Response
    {
        $this->markOverdueLoans();

        $history = $this->visibleLoans($request)
            ->latest('borrowed_at')
            ->get()
            ->map(fn (Loan $loan): array => $this->loanView($loan))
            ->values();

        return Inertia::render('returns/index', [
            'books' => $history,
        ]);
    }

    public function store(BookRequest $request): RedirectResponse
    {
        $user = $request->user();

        // Permission check — enforced dynamically via Spatie roles
        if (! $user?->hasAccountPermission('add books')) {
            abort(403, 'You do not have permission to add books.');
        }

        $validated = $request->validated();

        if ($request->hasFile('image')) {
            $validated['image_path'] = $request->file('image')->store('books', 'public');
        }

        Book::create($validated);

        return to_route('books.index')->with('success', 'Book added successfully!');
    }

    public function update(BookRequest $request, Book $book): RedirectResponse
    {
        $user = $request->user();

        // Permission check
        if (! $user?->hasAccountPermission('edit books')) {
            abort(403, 'You do not have permission to edit books.');
        }

        $validated = $request->validated();

        if ($request->hasFile('image')) {
            if ($book->image_path !== null) {
                Storage::disk('public')->delete($book->image_path);
            }

            $validated['image_path'] = $request->file('image')->store('books', 'public');
        }

        $book->update($validated);

        return back()->with('success', 'Book updated successfully!');
    }

    public function destroy(Book $book): RedirectResponse
    {
        $user = auth()->user();

        // Permission check
        if (! $user?->hasAccountPermission('delete books')) {
            abort(403, 'You do not have permission to delete books.');
        }

        $book->delete();

        return back()->with('success', 'Book deleted successfully!');
    }

    public function borrow(Request $request, Book $book): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user?->hasAccountPermission('process borrow'), 403);

        $activeLoansCount = Loan::query()
            ->where('user_id', $user->id)
            ->whereIn('status', ['active', 'overdue'])
            ->count();

        if ($activeLoansCount >= 5) {
            return back()->with('error', 'You have reached your limit of 5 borrowed books. Please return a book before borrowing another.');
        }

        if ($book->borrowCopy()) {
            $loan = Loan::create([
                'user_id' => $user->id,
                'book_id' => $book->id,
                'transaction_code' => 'TX-'.now()->format('YmdHis').'-'.random_int(100, 999),
                'borrowed_at' => now(),
                'due_at' => now()->addDays(14),
                'status' => 'active',
            ]);

            Notification::send(
                User::query()->whereIn('role', ['admin', 'super_admin'])->get(),
                new LibraryActivityNotification(
                    'Book borrowed',
                    $user->name.' borrowed "'.$book->title.'".',
                    'borrow',
                ),
            );

            return back()->with('success', "Successfully borrowed '{$book->title}'!");
        }

        return back()->with('error', "No available copies of '{$book->title}' left to borrow.");
    }

    public function returnBook(Request $request, Book $book): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user?->hasAccountPermission('process return'), 403);

        $loanQuery = Loan::query()
            ->where('book_id', $book->id)
            ->whereIn('status', ['active', 'overdue']);

        if (! $user->hasAccountPermission('view borrowers')) {
            $loanQuery->where('user_id', $user->id);
        }

        $loan = $loanQuery->latest('borrowed_at')->first();

        if ($loan === null) {
            return back()->with('error', "No active loan found for '{$book->title}'.");
        }

        DB::transaction(function () use ($book, $loan): void {
            $daysLate = $loan->due_at->isPast() ? $loan->due_at->diffInDays(now()) : 0;

            $book->returnCopy();
            $loan->update([
                'returned_at' => now(),
                'status' => 'returned',
                'fine' => round($daysLate * $book->borrow_fee, 2),
            ]);
        });

        Notification::send(
            User::query()->whereIn('role', ['admin', 'super_admin'])->get(),
            new LibraryActivityNotification(
                'Book returned',
                $loan->user->name.' returned "'.$book->title.'".',
                'return',
            ),
        );

        return back()->with('success', "Successfully returned '{$book->title}'!");
    }

    /**
     * @return array{books: Collection<int, Book>, stats: array<string, int|float>, categoryDist: list<array{category: string, count: int, percent: int}>}
     */
    private function libraryProps(Request $request): array
    {
        $this->markOverdueLoans();
        $search = $request->string('search')->toString();
        $user = $request->user();
        $isAdmin = $user?->hasAccountPermission('view reports');
        $books = Book::catalog($search, ! $isAdmin);

        $allBooks = Book::all();
        $stats = Book::dashboardStats($allBooks);
        $userActiveLoans = $user
            ? Loan::query()->where('user_id', $user->id)->whereIn('status', ['active', 'overdue'])->count()
            : 0;
        $totalActiveLoans = Loan::query()->whereIn('status', ['active', 'overdue'])->count();

        $stats['userActiveLoans'] = $userActiveLoans;
        $stats['totalActiveLoans'] = $totalActiveLoans;
        $stats['borrowed'] = $isAdmin ? $totalActiveLoans : $userActiveLoans;

        return [
            'books' => $books,
            'stats' => $stats,
            'categoryDist' => Book::categoryDistribution($allBooks),
            'isAdmin' => $isAdmin,
            'isSuperAdmin' => $user?->isSuperAdmin() ?? false,
            'search' => $search,
        ];
    }

    private function markOverdueLoans(): void
    {
        Loan::query()
            ->where('status', 'active')
            ->where('due_at', '<', now())
            ->update(['status' => 'overdue']);
    }

    /**
     * @return Builder<Loan>
     */
    private function visibleLoans(Request $request): Builder
    {
        $query = Loan::query()->with(['book', 'user']);
        $user = $request->user();

        if (! $user?->hasAccountPermission('view borrowers')) {
            $query->where('user_id', $user?->id);
        }

        return $query;
    }

    /** @return array<string, mixed> */
    private function loanView(Loan $loan): array
    {
        $daysRemaining = null;
        if ($loan->due_at) {
            $daysRemaining = (int) ceil(now()->startOfDay()->diffInDays($loan->due_at->startOfDay(), false));
        }

        return [
            'id' => $loan->id,
            'transaction_code' => $loan->transaction_code,
            'book' => $loan->book,
            'user' => $loan->user,
            'borrowed_at' => $loan->borrowed_at?->toDateString(),
            'due_at' => $loan->due_at?->toDateString(),
            'returned_at' => $loan->returned_at?->toDateString(),
            'status' => $loan->status,
            'fine' => (float) ($loan->fine ?? 0),
            'days_remaining' => $daysRemaining,
        ];
    }
}
