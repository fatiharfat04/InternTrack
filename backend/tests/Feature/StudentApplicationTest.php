<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\ApplicationStatusHistory;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use App\Notifications\ApplicationWithdrawn;
use App\Services\ApplicationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class StudentApplicationTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
        Notification::fake();
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    private function student(string $name = 'Budi Santoso'): User
    {
        $user = User::factory()->student()->create(['name' => $name]);
        StudentProfile::factory()->create(['user_id' => $user->id]);

        return $user;
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array{0: Application, 1: User, 2: Job}
     */
    private function applicationFor(
        User $student,
        ApplicationStatus $status = ApplicationStatus::Submitted,
        array $overrides = []
    ): array {
        $companyUser = User::factory()->company()->create();
        $company = Company::factory()->approved()->create([
            'user_id' => $companyUser->id,
            'name' => 'PT Maju Bersama',
        ]);
        $job = Job::factory()->published()->create([
            'company_id' => $company->id,
            'category_id' => Category::factory()->create()->id,
            'title' => 'Magang Backend Developer',
        ]);
        $application = Application::factory()
            ->withStatus($status)
            ->create(array_merge([
                'job_id' => $job->id,
                'student_id' => $student->studentProfile->id,
            ], $overrides));

        return [$application, $companyUser, $job];
    }

    public function test_tamu_401_dan_role_selain_student_403(): void
    {
        $student = $this->student();
        [$application] = $this->applicationFor($student);

        $this->getJson('/api/student/applications')->assertUnauthorized();
        $this->getJson("/api/student/applications/{$application->id}")->assertUnauthorized();
        $this->postJson("/api/student/applications/{$application->id}/withdraw")->assertUnauthorized();
        $this->getJson('/api/student/interviews')->assertUnauthorized();

        $company = User::factory()->company()->create();
        $admin = User::factory()->admin()->create();

        foreach ([$company, $admin] as $user) {
            $this->actingAs($user)->getJson('/api/student/applications')->assertForbidden();
            $this->actingAs($user)->getJson("/api/student/applications/{$application->id}")->assertForbidden();
            $this->actingAs($user)->postJson("/api/student/applications/{$application->id}/withdraw")->assertForbidden();
            $this->actingAs($user)->getJson('/api/student/interviews')->assertForbidden();
        }

        $this->assertSame(ApplicationStatus::Submitted, $application->refresh()->status);
    }

    public function test_daftar_hanya_memuat_lamaran_milik_student_dengan_resource_lengkap(): void
    {
        $student = $this->student();
        $otherStudent = $this->student('Siti Aminah');

        [$own, , $ownJob] = $this->applicationFor($student, ApplicationStatus::Reviewing);
        [$other] = $this->applicationFor($otherStudent);

        $response = $this->actingAs($student)
            ->getJson('/api/student/applications')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('data.0.id', $own->id)
            ->assertJsonPath('data.0.status', 'reviewing')
            ->assertJsonPath('data.0.job.id', $ownJob->id)
            ->assertJsonPath('data.0.job.company.name', 'PT Maju Bersama')
            ->assertJsonMissingPath('data.0.cv_path')
            ->assertJsonMissingPath('data.0.histories');

        $this->assertNotNull($response->json('data.0.applied_at'));
        $this->assertNotSame($other->id, $response->json('data.0.id'));
    }

    public function test_daftar_dipaginasi_sepuluh_per_halaman_dan_terbaru_lebih_dulu(): void
    {
        $student = $this->student();
        $applications = [];

        Carbon::setTestNow(Carbon::parse('2026-12-01 08:00:00', 'UTC'));

        for ($i = 1; $i <= 12; $i++) {
            Carbon::setTestNow(Carbon::parse('2026-12-01 08:00:00', 'UTC')->addMinutes($i));
            [$applications[]] = $this->applicationFor($student);
        }

        $firstPage = $this->actingAs($student)
            ->getJson('/api/student/applications')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.current_page', 1);

        $this->assertSame($applications[11]->id, $firstPage->json('data.0.id'));
        $this->assertSame($applications[2]->id, $firstPage->json('data.9.id'));

        $secondPage = $this->actingAs($student)
            ->getJson('/api/student/applications?page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.current_page', 2);

        $this->assertSame($applications[1]->id, $secondPage->json('data.0.id'));
        $this->assertSame($applications[0]->id, $secondPage->json('data.1.id'));
    }

    public function test_parameter_page_tidak_valid_menghasilkan_422(): void
    {
        $student = $this->student();

        $this->actingAs($student)
            ->getJson('/api/student/applications?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_detail_lamaran_milik_sendiri_menyertakan_riwayat_urut_waktu(): void
    {
        $student = $this->student();
        [$application] = $this->applicationFor($student, ApplicationStatus::Shortlisted);

        ApplicationStatusHistory::factory()->create([
            'application_id' => $application->id,
            'old_status' => null,
            'new_status' => ApplicationStatus::Submitted,
            'changed_by' => $student->id,
            'changed_at' => Carbon::parse('2026-12-01 08:00:00', 'UTC'),
        ]);
        ApplicationStatusHistory::factory()->create([
            'application_id' => $application->id,
            'old_status' => ApplicationStatus::Submitted,
            'new_status' => ApplicationStatus::Reviewing,
            'changed_by' => User::factory()->company()->create()->id,
            'changed_at' => Carbon::parse('2026-12-02 09:30:00', 'UTC'),
            'note' => 'Berkas sedang ditinjau.',
        ]);
        ApplicationStatusHistory::factory()->create([
            'application_id' => $application->id,
            'old_status' => ApplicationStatus::Reviewing,
            'new_status' => ApplicationStatus::Shortlisted,
            'changed_by' => User::factory()->company()->create()->id,
            'changed_at' => Carbon::parse('2026-12-03 10:00:00', 'UTC'),
        ]);

        $response = $this->actingAs($student)
            ->getJson("/api/student/applications/{$application->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $application->id)
            ->assertJsonPath('data.status', 'shortlisted')
            ->assertJsonPath('data.job.title', 'Magang Backend Developer')
            ->assertJsonCount(3, 'data.histories')
            ->assertJsonPath('data.histories.0.old_status', null)
            ->assertJsonPath('data.histories.0.new_status', 'submitted')
            ->assertJsonPath('data.histories.1.old_status', 'submitted')
            ->assertJsonPath('data.histories.1.new_status', 'reviewing')
            ->assertJsonPath('data.histories.1.note', 'Berkas sedang ditinjau.')
            ->assertJsonPath('data.histories.2.new_status', 'shortlisted')
            ->assertJsonMissingPath('data.cv_path');

        $this->assertSame(
            Carbon::parse('2026-12-01 08:00:00', 'UTC')->toISOString(),
            $response->json('data.histories.0.changed_at')
        );
    }

    public function test_detail_lamaran_student_lain_atau_tidak_ada_404(): void
    {
        $student = $this->student();
        $otherStudent = $this->student('Siti Aminah');
        [$other] = $this->applicationFor($otherStudent);

        $this->actingAs($student)
            ->getJson("/api/student/applications/{$other->id}")
            ->assertNotFound();

        $this->actingAs($student)
            ->getJson('/api/student/applications/99999')
            ->assertNotFound();
    }

    public function test_student_dapat_membatalkan_lamaran_non_akhir_dengan_riwayat_dan_notifikasi(): void
    {
        $student = $this->student('Budi Santoso');
        [$application, $companyUser] = $this->applicationFor($student);

        ApplicationStatusHistory::factory()->create([
            'application_id' => $application->id,
            'old_status' => null,
            'new_status' => ApplicationStatus::Submitted,
            'changed_by' => $student->id,
        ]);

        $this->actingAs($student)
            ->postJson("/api/student/applications/{$application->id}/withdraw")
            ->assertOk()
            ->assertJsonPath('data.id', $application->id)
            ->assertJsonPath('data.status', 'withdrawn')
            ->assertJsonPath('data.job.title', 'Magang Backend Developer');

        $this->assertSame(ApplicationStatus::Withdrawn, $application->refresh()->status);

        $histories = $application->statusHistories()->get();
        $this->assertCount(2, $histories);
        $latest = $histories->last();
        $this->assertSame(ApplicationStatus::Submitted, $latest->old_status);
        $this->assertSame(ApplicationStatus::Withdrawn, $latest->new_status);
        $this->assertSame($student->id, $latest->changed_by);
        $this->assertNull($latest->note);
        $this->assertNotNull($latest->changed_at);

        Notification::assertSentTo(
            $companyUser,
            ApplicationWithdrawn::class,
            function (ApplicationWithdrawn $notification) use ($application, $companyUser): bool {
                $payload = $notification->toDatabase($companyUser);

                return $notification->application->is($application)
                    && $payload['title'] === 'Lamaran dibatalkan'
                    && $payload['message'] === 'Budi Santoso membatalkan lamaran untuk posisi Magang Backend Developer.'
                    && $payload['action_url'] === "/company/applicants/{$application->id}";
            }
        );
    }

    public function test_student_dapat_membatalkan_lamaran_dari_semua_status_non_akhir(): void
    {
        $statuses = [
            ApplicationStatus::Submitted,
            ApplicationStatus::Reviewing,
            ApplicationStatus::Shortlisted,
            ApplicationStatus::Interview,
        ];

        foreach ($statuses as $status) {
            $student = $this->student();
            [$application] = $this->applicationFor($student, $status);

            $this->actingAs($student)
                ->postJson("/api/student/applications/{$application->id}/withdraw")
                ->assertOk()
                ->assertJsonPath('data.status', 'withdrawn');

            $this->assertSame(ApplicationStatus::Withdrawn, $application->refresh()->status);
            $this->assertDatabaseHas('application_status_histories', [
                'application_id' => $application->id,
                'old_status' => $status->value,
                'new_status' => 'withdrawn',
                'changed_by' => $student->id,
            ]);
        }
    }

    public function test_lamaran_berstatus_akhir_tidak_dapat_dibatalkan_409(): void
    {
        foreach ([ApplicationStatus::Accepted, ApplicationStatus::Rejected, ApplicationStatus::Withdrawn] as $status) {
            $student = $this->student();
            [$application] = $this->applicationFor($student, $status);

            $this->actingAs($student)
                ->postJson("/api/student/applications/{$application->id}/withdraw")
                ->assertStatus(409)
                ->assertJsonPath('message', ApplicationService::WITHDRAW_CONFLICT_MESSAGE);

            $this->assertSame($status, $application->refresh()->status);
            $this->assertDatabaseCount('application_status_histories', 0);
        }

        Notification::assertNothingSent();
    }

    public function test_student_tidak_dapat_membatalkan_lamaran_student_lain(): void
    {
        $student = $this->student();
        $otherStudent = $this->student('Siti Aminah');
        [$other] = $this->applicationFor($otherStudent);

        $this->actingAs($student)
            ->postJson("/api/student/applications/{$other->id}/withdraw")
            ->assertNotFound();

        $this->assertSame(ApplicationStatus::Submitted, $other->refresh()->status);
        $this->assertDatabaseCount('application_status_histories', 0);
        Notification::assertNothingSent();
    }
}
