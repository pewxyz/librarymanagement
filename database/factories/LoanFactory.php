<?php

namespace Database\Factories;

use App\Models\Book;
use App\Models\Loan;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Loan>
 */
class LoanFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory(),
            'book_id' => Book::factory(),
            'transaction_code' => 'TX-'.now()->format('YmdHis').'-'.random_int(100, 999),
            'borrowed_at' => now()->subDays(5),
            'due_at' => now()->addDays(9),
            'returned_at' => null,
            'status' => 'active',
            'fine' => 0,
        ];
    }

    public function returned(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'returned',
            'returned_at' => now(),
            'fine' => 0,
        ]);
    }

    public function overdue(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'overdue',
            'due_at' => now()->subDays(2),
        ]);
    }
}
