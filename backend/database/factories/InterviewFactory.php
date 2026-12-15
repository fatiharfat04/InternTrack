<?php

namespace Database\Factories;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\Interview;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Interview>
 */
class InterviewFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'application_id' => Application::factory()->withStatus(ApplicationStatus::Interview),
            'scheduled_at' => now()->addDays(3)->setTime(9, 0),
            'location' => fake()->randomElement([
                'Kantor Pusat — Ruang Rapat 1',
                'https://meet.example.com/interntrack',
            ]),
            'notes' => fake()->optional()->sentence(),
        ];
    }
}
