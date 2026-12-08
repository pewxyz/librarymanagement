<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('books', function (Blueprint $table) {
            $table->string('id')->primary(); // BK-1001 format
            $table->string('title');
            $table->string('author');
            $table->string('category');
            $table->decimal('borrow_fee', 8, 2)->default(0.00);
            $table->unsignedInteger('qty')->default(0);
            $table->unsignedInteger('borrowed_count')->default(0);
            $table->string('status')->default('Available'); // Available | Borrowed | Overdue | Out of Stock | Reserved
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('books');
    }
};
