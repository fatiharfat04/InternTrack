<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Interview;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class StudentInterviewTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
    }

    private function student(string $name = 'Budi Santoso'): User
    {
        $user = User::factory()->student()->create(['name' => $name]);
        StudentProfile::factory()->create(['user_id' => $user->id]);

        return $user;
    }

    private function applicationFor(User $student, string $title = 'Magang Backend Developer'): Application
    {
        $company = Company::factory()->approved()->create([
            'user_id' => User::factory()->company()->create()->id,
            'name' => 'PT Maju Bersama',
        ]);
        $job = Job::factory()->published()->create([
            'company_id' => $company->id,
            'category_id' => Category::factory()->create()->id,
            'title' => $title,
        ]);

        return Application::factory()
            ->withStatus(ApplicationStatus::Interview)
            ->create([
                'job_id' => $job->id,
                'student_id' => $student->studentProfile->id,
            ]);
    }

    public function test_tamu_401_dan_role_selain_student_403(): void
    {
        $this->getJson('/api/student/interviews')->assertUnauthorized();

        $company = User::factory()->company()->create();
        $admin = User::factory()->admin()->create();

        foreach ([$company, $admin] as $user) {
            $this->actingAs($user)->getJson('/api/student/interviews')->assertForbidden();
        }
    }

    public function test_student_melihat_jadwal_wawancara_miliknya_urut_waktu(): void
    {
        $student = $this->student();
        $otherStudent = $this->student('Siti Aminah');

        $firstApplication = $this->applicationFor($student, 'Magang Backend Developer');
        $secondApplication = $this->applicationFor($student, 'Magang Frontend Developer');
        $otherApplication = $this->applicationFor($otherStudent, 'Magang Data Analyst');

        $later = Interview::factory()->create([
            'application_id' => $secondApplication->id,
            'scheduled_at' => Carbon::parse('2026-12-10 02:00:00', 'UTC'),
            'location' => 'https://meet.example.com/interntrack',
            'notes' => null,
        ]);
        $earlier = Interview::factory()->create([
            'application_id' => $firstApplication->id,
            'scheduled_at' => Carbon::parse('2026-12-08 03:30:00', 'UTC'),
            'location' => 'Kantor Pusat — Ruang Rapat 1',
            'notes' => 'Bawa portofolio proyek.',
        ]);
        Interview::factory()->create([
            'application_id' => $otherApplication->id,
            'scheduled_at' => Carbon::parse('2026-12-07 01:00:00', 'UTC'),
        ]);

        $response = $this->actingAs($student)
            ->getJson('/api/student/interviews')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $earlier->id)
            ->assertJsonPath('data.0.location', 'Kantor Pusat — Ruang Rapat 1')
            ->assertJsonPath('data.0.notes', 'Bawa portofolio proyek.')
            ->assertJsonPath('data.0.application.id', $firstApplication->id)
            ->assertJsonPath('data.0.application.status', 'interview')
            ->assertJsonPath('data.0.application.job.title', 'Magang Backend Developer')
            ->assertJsonPath('data.0.application.job.company.name', 'PT Maju Bersama')
            ->assertJsonPath('data.1.id', $later->id)
            ->assertJsonPath('data.1.notes', null)
            ->assertJsonPath('data.1.application.job.title', 'Magang Frontend Developer')
            ->assertJsonMissingPath('data.0.application.cv_path');

        $this->assertSame(
            Carbon::parse('2026-12-08 03:30:00', 'UTC')->toISOString(),
            $response->json('data.0.scheduled_at')
        );
    }

    public function test_student_tanpa_jadwal_wawancara_mendapat_daftar_kosong(): void
    {
        $student = $this->student();

        $this->actingAs($student)
            ->getJson('/api/student/interviews')
            ->assertOk()
            ->assertExactJson(['data' => []]);
    }
}
