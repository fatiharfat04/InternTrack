<?php

namespace Database\Factories;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\Job;
use App\Models\StudentProfile;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Application>
 */
class ApplicationFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'job_id' => Job::factory()->published(),
            'student_id' => StudentProfile::factory(),
            'cv_path' => 'cvs/'.Str::uuid().'.pdf',
            'status' => ApplicationStatus::Submitted,
            'applied_at' => now(),
        ];
    }

    public function withStatus(ApplicationStatus $status): static
    {
        return $this->state(fn () => ['status' => $status]);
    }
}
