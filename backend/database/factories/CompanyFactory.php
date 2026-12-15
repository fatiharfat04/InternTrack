<?php

namespace Database\Factories;

use App\Enums\CompanyStatus;
use App\Models\Company;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Company>
 */
class CompanyFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => User::factory()->company(),
            'name' => fake()->unique()->company(),
            'description' => fake()->paragraph(),
            'address' => fake()->address(),
            'website' => fake()->url(),
            'status' => CompanyStatus::Pending,
            'rejection_reason' => null,
            'submitted_at' => null,
        ];
    }

    public function approved(): static
    {
        return $this->state(fn () => [
            'status' => CompanyStatus::Approved,
            'rejection_reason' => null,
            'submitted_at' => now()->subWeek(),
        ]);
    }

    public function rejected(): static
    {
        return $this->state(fn () => [
            'status' => CompanyStatus::Rejected,
            'rejection_reason' => 'Dokumen profil perusahaan belum lengkap.',
            'submitted_at' => now()->subWeek(),
        ]);
    }
}
