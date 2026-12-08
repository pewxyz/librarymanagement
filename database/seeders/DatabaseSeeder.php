<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    use WithoutModelEvents;

    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // NOTE: We do NOT delete all users here to preserve the existing Admin account.
        // The RolePermissionSeeder will handle assigning Spatie roles to existing users.

        // Create demo users only if they don't already exist
        User::firstOrCreate(
            ['email' => 'admin@library.com'],
            [
                'name' => 'Demo Admin',
                'password' => Hash::make('password123'),
                'role' => 'admin',
            ]
        );

        User::firstOrCreate(
            ['email' => 'demo@company.com'],
            [
                'name' => 'Demo User',
                'password' => Hash::make('password123'),
                'role' => 'user',
            ]
        );

        User::firstOrCreate(
            ['email' => 'test@example.com'],
            [
                'name' => 'Test User',
                'password' => Hash::make('password123'),
                'role' => 'user',
            ]
        );

        User::firstOrCreate(
            ['email' => 'demo@example.com'],
            [
                'name' => 'Demo User',
                'password' => Hash::make('demo-password'),
                'role' => 'user',
            ]
        );

        // Seed books
        $this->call(BookSeeder::class);

        // Seed roles and permissions (must come after users are created)
        $this->call(RolePermissionSeeder::class);
    }
}
