<?php

namespace Database\Factories;

use App\Enums\EducationLevel;
use App\Enums\EducationStatus;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<StudentProfile>
 */
class StudentProfileFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        $level = fake()->randomElement(EducationLevel::cases());
        $isTertiary = in_array($level, [EducationLevel::Diploma, EducationLevel::Sarjana], true);

        return [
            'user_id' => User::factory()->student(),
            'education_level' => $level,
            'education_status' => EducationStatus::Studying,
            'institution' => $isTertiary
                ? 'Universitas '.fake()->city()
                : fake()->randomElement(['SMA Negeri 1 ', 'SMK Negeri 2 ']).fake()->city(),
            'major' => $isTertiary
                ? fake()->randomElement(['Teknik Informatika', 'Sistem Informasi', 'Manajemen', 'Akuntansi'])
                : fake()->randomElement(['IPA', 'IPS', 'Rekayasa Perangkat Lunak', 'Akuntansi']),
            'student_number' => fake()->numerify('##########'),
            'current_term' => $isTertiary ? fake()->numberBetween(1, 8) : fake()->numberBetween(10, 12),
            'graduation_year' => null,
            'grade_average' => $isTertiary
                ? fake()->randomFloat(2, 2.50, 4.00)
                : fake()->randomFloat(2, 70.00, 95.00),
            'phone' => fake()->numerify('08##########'),
        ];
    }

    public function graduated(): static
    {
        return $this->state(fn (array $attributes) => [
            'education_status' => EducationStatus::Graduated,
            'current_term' => null,
            'graduation_year' => (int) now()->subYear()->format('Y'),
        ]);
    }

    /**
     * Profil kosong seperti saat registrasi (kolom pendidikan NULL).
     */
    public function empty(): static
    {
        return $this->state(fn () => [
            'education_level' => null,
            'education_status' => null,
            'institution' => null,
            'major' => null,
            'student_number' => null,
            'current_term' => null,
            'graduation_year' => null,
            'grade_average' => null,
            'phone' => null,
        ]);
    }
}
