<?php

namespace Database\Factories;

use App\Enums\JobStatus;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Job>
 */
class JobFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'company_id' => Company::factory()->approved(),
            'category_id' => Category::factory(),
            'title' => 'Intern '.Str::title(fake()->words(2, true)),
            'description' => fake()->paragraphs(2, true),
            'requirements' => fake()->paragraph(),
            'location' => fake()->randomElement(['DKI Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Remote']),
            'quota' => fake()->numberBetween(1, 5),
            'duration_months' => fake()->randomElement([3, 4, 6]),
            'deadline' => now()->addMonth()->toDateString(),
            'status' => JobStatus::Draft,
        ];
    }

    public function published(): static
    {
        return $this->state(fn () => ['status' => JobStatus::Published]);
    }

    public function closed(): static
    {
        return $this->state(fn () => ['status' => JobStatus::Closed]);
    }

    public function expired(): static
    {
        return $this->state(fn () => [
            'status' => JobStatus::Published,
            'deadline' => now()->subDay()->toDateString(),
        ]);
    }
}
