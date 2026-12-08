<?php

namespace Database\Seeders;

use App\Models\Book;
use Illuminate\Database\Seeder;

class BookSeeder extends Seeder
{
    public function run(): void
    {
        Book::truncate();

        $books = [
            [
                'id' => 'BK-1001',
                'title' => 'To Kill a Mockingbird',
                'author' => 'Harper Lee',
                'category' => 'Classic Literature',
                'borrow_fee' => 1.50,
                'qty' => 12,
                'borrowed_count' => 34,
                'status' => 'Available',
            ],
            [
                'id' => 'BK-1002',
                'title' => '1984',
                'author' => 'George Orwell',
                'category' => 'Dystopian Fiction',
                'borrow_fee' => 1.25,
                'qty' => 8,
                'borrowed_count' => 52,
                'status' => 'Available',
            ],
            [
                'id' => 'BK-1003',
                'title' => 'The Great Gatsby',
                'author' => 'F. Scott Fitzgerald',
                'category' => 'Classic Literature',
                'borrow_fee' => 1.00,
                'qty' => 15,
                'borrowed_count' => 19,
                'status' => 'Available',
            ],
            [
                'id' => 'BK-1004',
                'title' => 'Clean Code: Agile Software Craftsmanship',
                'author' => 'Robert C. Martin',
                'category' => 'Computer Science',
                'borrow_fee' => 3.50,
                'qty' => 3,
                'borrowed_count' => 45,
                'status' => 'Available',
            ],
            [
                'id' => 'BK-1005',
                'title' => 'A Brief History of Time',
                'author' => 'Stephen Hawking',
                'category' => 'Science & Physics',
                'borrow_fee' => 2.00,
                'qty' => 0,
                'borrowed_count' => 28,
                'status' => 'Out of Stock',
            ],
            [
                'id' => 'BK-1006',
                'title' => 'Dune',
                'author' => 'Frank Herbert',
                'category' => 'Science Fiction',
                'borrow_fee' => 2.50,
                'qty' => 5,
                'borrowed_count' => 61,
                'status' => 'Borrowed',
            ],
        ];

        foreach ($books as $book) {
            Book::create($book);
        }
    }
}
