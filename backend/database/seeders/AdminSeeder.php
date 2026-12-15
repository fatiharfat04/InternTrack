<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;

class AdminSeeder extends Seeder
{
    /**
     * Membuat akun Admin awal (K-11). Tidak ada registrasi Admin publik.
     */
    public function run(): void
    {
        $admin = config('interntrack.admin');

        User::updateOrCreate(
            ['email' => $admin['email']],
            [
                'name' => $admin['name'],
                'password' => $admin['password'],
                'role' => UserRole::Admin,
                'is_active' => true,
            ],
        );
    }
}
