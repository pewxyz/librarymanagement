<?php

namespace App\Models;

use Carbon\Carbon;
use Database\Factories\LoanFactory;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $user_id
 * @property int $book_id
 * @property string|null $transaction_code
 * @property Carbon|null $borrowed_at
 * @property Carbon|null $due_at
 * @property Carbon|null $returned_at
 * @property string|null $status
 * @property float|null $fine
 */
class Loan extends Model
{
    /** @use HasFactory<LoanFactory> */
    use HasFactory;

    protected $fillable = [
        'user_id',
        'book_id',
        'transaction_code',
        'borrowed_at',
        'due_at',
        'returned_at',
        'status',
        'fine',
    ];

    protected function casts(): array
    {
        return [
            'borrowed_at' => 'datetime',
            'due_at' => 'datetime',
            'returned_at' => 'datetime',
            'fine' => 'float',
        ];
    }

    /**
     * @return BelongsTo<User, Loan>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<Book, Loan>
     */
    public function book(): BelongsTo
    {
        return $this->belongsTo(Book::class, 'book_id', 'id');
    }
}
