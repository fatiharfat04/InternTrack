<?php

namespace Database\Factories;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\ApplicationStatusHistory;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ApplicationStatusHistory>
 */
class ApplicationStatusHistoryFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'application_id' => Application::factory(),
            'old_status' => ApplicationStatus::Submitted,
            'new_status' => ApplicationStatus::Reviewing,
            'changed_by' => User::factory()->company(),
            'changed_at' => now(),
            'note' => null,
        ];
    }
}
