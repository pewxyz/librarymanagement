<?php

namespace App\Models;

use Database\Factories\BookFactory;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\EloquentCollection;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Query\Expression;
use Illuminate\Support\Collection;

class Book extends Model
{
    /** @use HasFactory<BookFactory> */
    use HasFactory, SoftDeletes;

    public $incrementing = false;

    protected $keyType = 'string';

    protected $fillable = [
        'id',
        'title',
        'author',
        'category',
        'borrow_fee',
        'qty',
        'borrowed_count',
        'status',
        'image_path',
    ];

    protected $appends = ['image_url'];

    protected $casts = [
        'borrow_fee' => 'float',
        'qty' => 'integer',
        'borrowed_count' => 'integer',
    ];

    public function getImageUrlAttribute(): ?string
    {
        return $this->image_path ? asset('storage/'.$this->image_path) : null;
    }

    protected static function boot(): void
    {
        parent::boot();

        static::creating(function (Book $book) {
            if (empty($book->id)) {
                $book->id = static::generateNextId();
            }
        });
    }

    protected static function generateNextId(): string
    {
        $last = static::query()
            ->orderByRaw(new Expression(static::numericIdOrderExpression().' DESC'))
            ->first();

        $num = $last ? (int) substr($last->id, 3) + 1 : 1001;

        return 'BK-'.$num;
    }

    protected static function numericIdOrderExpression(): string
    {
        $castType = static::query()->getModel()->getConnection()->getDriverName() === 'mysql'
            ? 'UNSIGNED'
            : 'INTEGER';

        return "CAST(SUBSTR(id, 4) AS {$castType})";
    }

    /**
     * @return EloquentCollection<int, Book>
     */
    public static function catalog(?string $search = null, bool $availableOnly = false): Collection
    {
        $query = static::query();

        if ($availableOnly) {
            $query->where('qty', '>', 0);
        }

        if ($search !== null && $search !== '') {
            $query->where(function (Builder $query) use ($search): void {
                $query
                    ->where('title', 'like', "%{$search}%")
                    ->orWhere('author', 'like', "%{$search}%")
                    ->orWhere('category', 'like', "%{$search}%");
            });
        }

        return $query
            ->orderByRaw(new Expression(static::numericIdOrderExpression().' ASC'))
            ->get();
    }

    /**
     * @param  Collection<int, Book>  $books
     * @return array{totalTitles: int, totalCopies: int, available: int, borrowed: int, outOfStock: int, reserved: int, availRate: int, totalBorrowedCount: int, totalFeeValue: float}
     */
    public static function dashboardStats(Collection $books): array
    {
        $totalTitles = $books->count();
        $available = $books->where('status', 'Available')->count();

        return [
            'totalTitles' => $totalTitles,
            'totalCopies' => (int) $books->sum('qty'),
            'available' => $available,
            'borrowed' => $books->where('status', 'Borrowed')->count(),
            'outOfStock' => $books->where('status', 'Out of Stock')->count(),
            'reserved' => $books->where('status', 'Reserved')->count(),
            'availRate' => $totalTitles > 0 ? (int) round(($available / $totalTitles) * 100) : 0,
            'totalBorrowedCount' => (int) $books->sum('borrowed_count'),
            'totalFeeValue' => round($books->sum(fn (Book $book) => $book->borrow_fee * max(1, $book->borrowed_count)), 2),
        ];
    }

    /**
     * @param  Collection<int, Book>  $books
     * @return list<array{category: string, count: int, percent: int}>
     */
    public static function categoryDistribution(Collection $books): array
    {
        $totalTitles = $books->count();

        return array_values($books->groupBy('category')->map(fn (Collection $group, mixed $category) => [
            'category' => (string) $category,
            'count' => $group->count(),
            'percent' => $totalTitles > 0 ? (int) round(($group->count() / $totalTitles) * 100) : 0,
        ])->values()->all());
    }

    public function borrowCopy(): bool
    {
        if ($this->qty > 0) {
            $this->qty -= 1;
            $this->borrowed_count += 1;
            if ($this->qty <= 0) {
                $this->status = 'Borrowed';
            }

            return $this->save();
        }

        return false;
    }

    public function returnCopy(): bool
    {
        $this->qty += 1;
        $this->status = 'Available';

        return $this->save();
    }
}
