<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->string('student_id')->nullable()->unique()->after('name');
            $table->string('contact_number')->nullable()->after('email');
            $table->string('course_program')->nullable()->after('contact_number');
            $table->string('year_level')->nullable()->after('course_program');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'student_id',
                'contact_number',
                'course_program',
                'year_level',
            ]);
        });
    }
};
