<?php

namespace Database\Factories;

use App\Models\Book;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Book>
 */
class BookFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'title' => fake()->unique()->sentence(3),
            'author' => fake()->name(),
            'category' => fake()->randomElement([
                'Classic Literature',
                'Dystopian Fiction',
                'Computer Science',
                'Science & Physics',
            ]),
            'borrow_fee' => fake()->randomFloat(2, 8, 45),
            'qty' => fake()->numberBetween(1, 20),
            'status' => 'Available',
        ];
    }

    public function outOfStock(): static
    {
        return $this->state(fn (array $attributes) => [
            'status' => 'Out of Stock',
            'qty' => 0,
        ]);
    }
}
