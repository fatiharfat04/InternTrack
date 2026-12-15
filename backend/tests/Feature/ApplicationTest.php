<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use App\Notifications\ApplicationSubmitted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ApplicationTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
        Storage::fake('local');
        Notification::fake();
    }

    private function openJob(array $attributes = []): Job
    {
        $company = Company::factory()->approved()->create([
            'name' => 'PT Maju Bersama',
        ]);

        return Job::factory()->published()->create(array_merge([
            'company_id' => $company->id,
            'category_id' => Category::factory()->create()->id,
            'title' => 'Magang Backend Developer',
            'deadline' => now('Asia/Jakarta')->addMonth()->toDateString(),
        ], $attributes));
    }

    private function student(bool $complete = true): User
    {
        $user = User::factory()->student()->create();

        $profile = StudentProfile::factory()
            ->when(! $complete, fn ($factory) => $factory->empty())
            ->create(['user_id' => $user->id]);

        $this->assertSame($complete, $profile->isComplete());

        return $user;
    }

    private function pdf(string $name = 'cv.pdf', int $kilobytes = 200): UploadedFile
    {
        return UploadedFile::fake()->create($name, $kilobytes, 'application/pdf');
    }

    public function test_tamu_tidak_dapat_mengirim_lamaran(): void
    {
        $job = $this->openJob();

        $this->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf()])
            ->assertUnauthorized();
    }

    public function test_role_selain_student_ditolak_403(): void
    {
        $job = $this->openJob();
        $company = User::factory()->company()->create();
        $admin = User::factory()->admin()->create();

        foreach ([$company, $admin] as $user) {
            $this->actingAs($user)
                ->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf()])
                ->assertForbidden();
        }

        $this->assertDatabaseCount('applications', 0);
    }

    public function test_student_dapat_mengirim_lamaran_dengan_cv_pdf_dan_tercatat_di_riwayat(): void
    {
        $job = $this->openJob();
        $student = $this->student();

        $response = $this->actingAs($student)
            ->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf()])
            ->assertCreated()
            ->assertJsonPath('data.job.id', $job->id)
            ->assertJsonPath('data.status', 'submitted')
            ->assertJsonPath('data.job.company.name', 'PT Maju Bersama')
            ->assertJsonMissingPath('data.cv_path')
            ->assertJsonMissingPath('data.cv');

        $application = Application::firstOrFail();

        $this->assertSame($job->id, $application->job_id);
        $this->assertSame($student->studentProfile->id, $application->student_id);
        $this->assertSame(ApplicationStatus::Submitted, $application->status);
        $this->assertStringStartsWith('cvs/', $application->cv_path);
        $this->assertStringEndsWith('.pdf', $application->cv_path);
        $this->assertSame($application->id, $response->json('data.id'));
        $this->assertNotNull($application->applied_at);

        Storage::disk('local')->assertExists($application->cv_path);

        $this->assertDatabaseHas('application_status_histories', [
            'application_id' => $application->id,
            'old_status' => null,
            'new_status' => 'submitted',
            'changed_by' => $student->id,
        ]);

        Notification::assertSentTo(
            $job->company->user,
            ApplicationSubmitted::class,
            function (ApplicationSubmitted $notification) use ($application): bool {
                $payload = $notification->toDatabase($application->student->user);

                return $notification->application->is($application)
                    && $payload['title'] === 'Lamaran baru'
                    && str_contains($payload['message'], 'Magang Backend Developer')
                    && $payload['action_url'] === "/company/applicants/{$application->id}";
            }
        );
    }

    public function test_lowongan_bukan_published_atau_kedaluwarsa_ditolak_409(): void
    {
        $student = $this->student();
        $draft = Job::factory()->create();
        $closed = $this->openJob(['status' => 'closed']);
        $expired = Job::factory()->expired()->create();

        foreach ([$draft, $closed, $expired] as $job) {
            $this->actingAs($student)
                ->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf()])
                ->assertStatus(409);
        }

        $this->assertDatabaseCount('applications', 0);
    }

    public function test_lamaran_ganda_pada_lowongan_yang_sama_ditolak_409(): void
    {
        $job = $this->openJob();
        $student = $this->student();

        $this->actingAs($student)
            ->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf()])
            ->assertCreated();

        $this->actingAs($student)
            ->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf('cv-kedua.pdf')])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Anda sudah pernah melamar lowongan ini.');

        $this->assertDatabaseCount('applications', 1);
        $this->assertCount(1, Storage::disk('local')->allFiles('cvs'));
    }

    public function test_profil_pendidikan_belum_lengkap_ditolak_409(): void
    {
        $job = $this->openJob();
        $student = $this->student(complete: false);

        $this->actingAs($student)
            ->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf()])
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'Profil pendidikan belum lengkap. Lengkapi profil pendidikan sebelum melamar.'
            );

        $this->assertDatabaseCount('applications', 0);
        $this->assertCount(0, Storage::disk('local')->allFiles('cvs'));
    }

    public function test_cv_wajib_dan_harus_pdf_maksimum_2_mb(): void
    {
        $job = $this->openJob();
        $student = $this->student();

        $this->actingAs($student)
            ->postJson("/api/jobs/{$job->id}/applications", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('cv');

        $this->actingAs($student)
            ->postJson("/api/jobs/{$job->id}/applications", [
                'cv' => UploadedFile::fake()->create('cv.txt', 10, 'text/plain'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('cv');

        $this->actingAs($student)
            ->postJson("/api/jobs/{$job->id}/applications", [
                'cv' => UploadedFile::fake()->create('cv.pdf', 2049, 'application/pdf'),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('cv');

        $this->assertDatabaseCount('applications', 0);
    }

    public function test_dua_student_berbeda_dapat_melamar_lowongan_yang_sama(): void
    {
        $job = $this->openJob();
        $first = $this->student();
        $second = $this->student();

        $this->actingAs($first)
            ->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf()])
            ->assertCreated();

        $this->actingAs($second)
            ->postJson("/api/jobs/{$job->id}/applications", ['cv' => $this->pdf()])
            ->assertCreated();

        $this->assertDatabaseCount('applications', 2);
        $this->assertSame(2, $job->applications()->count());
    }
}
