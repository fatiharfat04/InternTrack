<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Enums\EducationLevel;
use App\Enums\EducationStatus;
use App\Models\Application;
use App\Models\ApplicationStatusHistory;
use App\Models\Category;
use App\Models\Company;
use App\Models\Interview;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use App\Notifications\ApplicationStatusChanged;
use App\Services\ApplicationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CompanyApplicantTest extends TestCase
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

    /**
     * @return array{0: User, 1: Company}
     */
    private function companyAccount(string $name = 'PT Maju Bersama'): array
    {
        $user = User::factory()->company()->create();
        $company = Company::factory()->approved()->create([
            'user_id' => $user->id,
            'name' => $name,
        ]);

        return [$user, $company];
    }

    /**
     * @param  array<string, mixed>  $profileOverrides
     */
    private function student(string $name = 'Budi Santoso', array $profileOverrides = []): User
    {
        $user = User::factory()->student()->create(['name' => $name]);
        StudentProfile::factory()->create(array_merge([
            'user_id' => $user->id,
        ], $profileOverrides));

        return $user;
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function jobFor(Company $company, array $overrides = []): Job
    {
        return Job::factory()->published()->create(array_merge([
            'company_id' => $company->id,
            'category_id' => Category::factory()->create()->id,
            'title' => 'Magang Backend Developer',
        ], $overrides));
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function applicationFor(
        Job $job,
        User $student,
        ApplicationStatus $status = ApplicationStatus::Submitted,
        array $overrides = []
    ): Application {
        return Application::factory()
            ->withStatus($status)
            ->create(array_merge([
                'job_id' => $job->id,
                'student_id' => $student->studentProfile->id,
            ], $overrides));
    }

    public function test_tamu_401_dan_role_selain_company_403(): void
    {
        [$companyUser, $company] = $this->companyAccount();
        $job = $this->jobFor($company);
        $student = $this->student();
        $application = $this->applicationFor($job, $student);

        $this->getJson("/api/company/jobs/{$job->id}/applications")->assertUnauthorized();
        $this->getJson("/api/company/applications/{$application->id}")->assertUnauthorized();
        $this->patchJson("/api/company/applications/{$application->id}/status", [
            'status' => 'reviewing',
        ])->assertUnauthorized();

        $admin = User::factory()->admin()->create();

        foreach ([$student, $admin] as $user) {
            $this->actingAs($user)
                ->getJson("/api/company/jobs/{$job->id}/applications")
                ->assertForbidden();
            $this->actingAs($user)
                ->getJson("/api/company/applications/{$application->id}")
                ->assertForbidden();
            $this->actingAs($user)
                ->patchJson("/api/company/applications/{$application->id}/status", [
                    'status' => 'reviewing',
                ])
                ->assertForbidden();
        }

        $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$job->id}/applications")
            ->assertOk();

        $this->assertSame(ApplicationStatus::Submitted, $application->refresh()->status);
    }

    public function test_daftar_pelamar_hanya_untuk_lowongan_milik_company(): void
    {
        [$companyUser, $company] = $this->companyAccount();
        [, $otherCompany] = $this->companyAccount('PT Lain');
        $job = $this->jobFor($company);
        $otherJob = $this->jobFor($otherCompany);
        $student = $this->student();
        $own = $this->applicationFor($job, $student);
        $other = $this->applicationFor($otherJob, $this->student('Siti Aminah'));

        $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$job->id}/applications")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $own->id)
            ->assertJsonMissingPath('data.0.cv_path');

        $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$otherJob->id}/applications")
            ->assertNotFound();

        $this->actingAs($companyUser)
            ->getJson('/api/company/jobs/99999/applications')
            ->assertNotFound();

        $companyWithoutProfile = User::factory()->company()->create();

        $this->actingAs($companyWithoutProfile)
            ->getJson("/api/company/jobs/{$job->id}/applications")
            ->assertNotFound();

        $this->assertSame($job->id, $own->refresh()->job_id);
        $this->assertSame($otherJob->id, $other->refresh()->job_id);
    }

    public function test_daftar_pelamar_menampilkan_profil_pendidikan_dan_terbaru_lebih_dulu(): void
    {
        [$companyUser, $company] = $this->companyAccount();
        $job = $this->jobFor($company);

        $olderStudent = $this->student('Budi Santoso', [
            'education_level' => EducationLevel::Sarjana,
            'education_status' => EducationStatus::Studying,
            'institution' => 'Universitas Indonesia',
            'major' => 'Ilmu Komputer',
        ]);
        $newerStudent = $this->student('Siti Aminah', [
            'education_level' => EducationLevel::Smk,
            'education_status' => EducationStatus::Graduated,
            'institution' => 'SMK Negeri 2 Bandung',
            'major' => 'Rekayasa Perangkat Lunak',
            'current_term' => null,
            'graduation_year' => 2025,
        ]);

        $older = $this->applicationFor($job, $olderStudent, ApplicationStatus::Submitted, [
            'applied_at' => Carbon::parse('2026-12-01 08:00:00', 'UTC'),
        ]);
        $newer = $this->applicationFor($job, $newerStudent, ApplicationStatus::Reviewing, [
            'applied_at' => Carbon::parse('2026-12-02 09:00:00', 'UTC'),
        ]);

        $response = $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$job->id}/applications")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('data.0.id', $newer->id)
            ->assertJsonPath('data.0.status', 'reviewing')
            ->assertJsonPath('data.0.applicant.name', 'Siti Aminah')
            ->assertJsonPath('data.0.applicant.education_level', 'smk')
            ->assertJsonPath('data.0.applicant.education_status', 'graduated')
            ->assertJsonPath('data.0.applicant.institution', 'SMK Negeri 2 Bandung')
            ->assertJsonPath('data.0.applicant.major', 'Rekayasa Perangkat Lunak')
            ->assertJsonPath('data.1.id', $older->id)
            ->assertJsonPath('data.1.status', 'submitted')
            ->assertJsonPath('data.1.applicant.name', 'Budi Santoso')
            ->assertJsonPath('data.1.applicant.education_level', 'sarjana')
            ->assertJsonPath('data.1.applicant.institution', 'Universitas Indonesia')
            ->assertJsonMissingPath('data.0.cv_path')
            ->assertJsonMissingPath('data.0.applicant.cv_path');

        $this->assertSame(
            Carbon::parse('2026-12-02 09:00:00', 'UTC')->toISOString(),
            $response->json('data.0.applied_at')
        );
    }

    public function test_daftar_pelamar_difilter_status_dipaginasi_dan_divalidasi(): void
    {
        [$companyUser, $company] = $this->companyAccount();
        $job = $this->jobFor($company);
        $base = Carbon::parse('2026-12-01 08:00:00', 'UTC');

        $applications = [];

        for ($i = 1; $i <= 12; $i++) {
            $student = $this->student("Pelamar {$i}");
            $status = $i <= 4 ? ApplicationStatus::Reviewing : ApplicationStatus::Submitted;
            $applications[] = $this->applicationFor($job, $student, $status, [
                'applied_at' => $base->copy()->addMinutes($i),
            ]);
        }

        $firstPage = $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$job->id}/applications")
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.current_page', 1);

        $this->assertSame($applications[11]->id, $firstPage->json('data.0.id'));
        $this->assertSame($applications[2]->id, $firstPage->json('data.9.id'));

        $secondPage = $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$job->id}/applications?page=2")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.current_page', 2);

        $this->assertSame($applications[1]->id, $secondPage->json('data.0.id'));
        $this->assertSame($applications[0]->id, $secondPage->json('data.1.id'));

        $filtered = $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$job->id}/applications?status=reviewing")
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('meta.total', 4);

        $this->assertSame(
            ['reviewing'],
            array_values(array_unique(array_column($filtered->json('data'), 'status')))
        );

        $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$job->id}/applications?status=hiring")
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');

        $this->actingAs($companyUser)
            ->getJson("/api/company/jobs/{$job->id}/applications?page=0")
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_detail_pelamar_menyertakan_profil_riwayat_dan_jadwal_tanpa_cv_path(): void
    {
        [$companyUser, $company] = $this->companyAccount();
        $job = $this->jobFor($company);
        $student = $this->student('Budi Santoso', [
            'education_level' => EducationLevel::Diploma,
            'education_status' => EducationStatus::Graduated,
            'institution' => 'Politeknik Negeri Bandung',
            'major' => 'Teknik Informatika',
            'student_number' => 'NIM-12345',
            'current_term' => null,
            'graduation_year' => 2025,
            'grade_average' => 3.75,
            'phone' => '081234567890',
        ]);
        $application = $this->applicationFor($job, $student, ApplicationStatus::Shortlisted, [
            'cv_path' => 'cvs/rahasia.pdf',
            'applied_at' => Carbon::parse('2026-12-01 08:00:00', 'UTC'),
        ]);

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
            'changed_by' => $companyUser->id,
            'changed_at' => Carbon::parse('2026-12-02 09:30:00', 'UTC'),
            'note' => 'Berkas sesuai.',
        ]);
        ApplicationStatusHistory::factory()->create([
            'application_id' => $application->id,
            'old_status' => ApplicationStatus::Reviewing,
            'new_status' => ApplicationStatus::Shortlisted,
            'changed_by' => $companyUser->id,
            'changed_at' => Carbon::parse('2026-12-03 10:00:00', 'UTC'),
        ]);

        $later = Interview::factory()->create([
            'application_id' => $application->id,
            'scheduled_at' => Carbon::parse('2026-12-10 02:00:00', 'UTC'),
            'location' => 'Kantor Pusat — Ruang Rapat 1',
            'notes' => 'Bawa portofolio.',
        ]);
        $earlier = Interview::factory()->create([
            'application_id' => $application->id,
            'scheduled_at' => Carbon::parse('2026-12-08 03:30:00', 'UTC'),
            'location' => 'https://meet.example.com/interntrack',
            'notes' => null,
        ]);

        $response = $this->actingAs($companyUser)
            ->getJson("/api/company/applications/{$application->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $application->id)
            ->assertJsonPath('data.status', 'shortlisted')
            ->assertJsonPath('data.job.id', $job->id)
            ->assertJsonPath('data.job.title', 'Magang Backend Developer')
            ->assertJsonPath('data.job.company.name', 'PT Maju Bersama')
            ->assertJsonPath('data.profile.name', 'Budi Santoso')
            ->assertJsonPath('data.profile.education_level', 'diploma')
            ->assertJsonPath('data.profile.education_status', 'graduated')
            ->assertJsonPath('data.profile.institution', 'Politeknik Negeri Bandung')
            ->assertJsonPath('data.profile.major', 'Teknik Informatika')
            ->assertJsonPath('data.profile.student_number', 'NIM-12345')
            ->assertJsonPath('data.profile.current_term', null)
            ->assertJsonPath('data.profile.graduation_year', 2025)
            ->assertJsonPath('data.profile.phone', '081234567890')
            ->assertJsonCount(3, 'data.histories')
            ->assertJsonPath('data.histories.0.old_status', null)
            ->assertJsonPath('data.histories.0.new_status', 'submitted')
            ->assertJsonPath('data.histories.1.old_status', 'submitted')
            ->assertJsonPath('data.histories.1.new_status', 'reviewing')
            ->assertJsonPath('data.histories.1.note', 'Berkas sesuai.')
            ->assertJsonPath('data.histories.2.old_status', 'reviewing')
            ->assertJsonPath('data.histories.2.new_status', 'shortlisted')
            ->assertJsonCount(2, 'data.interviews')
            ->assertJsonPath('data.interviews.0.id', $earlier->id)
            ->assertJsonPath('data.interviews.0.location', 'https://meet.example.com/interntrack')
            ->assertJsonPath('data.interviews.0.notes', null)
            ->assertJsonPath('data.interviews.0.application.id', $application->id)
            ->assertJsonPath('data.interviews.0.application.status', 'shortlisted')
            ->assertJsonPath('data.interviews.1.id', $later->id)
            ->assertJsonPath('data.interviews.1.notes', 'Bawa portofolio.')
            ->assertJsonMissingPath('data.cv_path')
            ->assertJsonMissingPath('data.profile.cv_path');

        $this->assertEquals(3.75, $response->json('data.profile.grade_average'));
        $this->assertSame(
            Carbon::parse('2026-12-08 03:30:00', 'UTC')->toISOString(),
            $response->json('data.interviews.0.scheduled_at')
        );
    }

    public function test_detail_pelamar_company_lain_atau_tidak_ada_404(): void
    {
        [$companyUser] = $this->companyAccount();
        [, $otherCompany] = $this->companyAccount('PT Lain');
        $job = $this->jobFor($otherCompany);
        $student = $this->student();
        $application = $this->applicationFor($job, $student);

        $this->actingAs($companyUser)
            ->getJson("/api/company/applications/{$application->id}")
            ->assertNotFound();

        $this->actingAs($companyUser)
            ->getJson('/api/company/applications/99999')
            ->assertNotFound();
    }

    public function test_company_dapat_mengubah_status_sesuai_matriks_dengan_riwayat_dan_notifikasi(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-05 04:00:00', 'UTC'));

        $transitions = [
            [ApplicationStatus::Submitted, ApplicationStatus::Reviewing],
            [ApplicationStatus::Submitted, ApplicationStatus::Rejected],
            [ApplicationStatus::Reviewing, ApplicationStatus::Shortlisted],
            [ApplicationStatus::Reviewing, ApplicationStatus::Rejected],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Interview],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Rejected],
            [ApplicationStatus::Interview, ApplicationStatus::Accepted],
            [ApplicationStatus::Interview, ApplicationStatus::Rejected],
        ];

        foreach ($transitions as $index => [$from, $to]) {
            [$companyUser, $company] = $this->companyAccount("PT Maju {$index}");
            $job = $this->jobFor($company);
            $student = $this->student("Student {$index}");
            $application = $this->applicationFor($job, $student, $from);

            $this->actingAs($companyUser)
                ->patchJson("/api/company/applications/{$application->id}/status", [
                    'status' => $to->value,
                ])
                ->assertOk()
                ->assertJsonPath('data.id', $application->id)
                ->assertJsonPath('data.status', $to->value)
                ->assertJsonPath('data.job.title', 'Magang Backend Developer')
                ->assertJsonPath('data.job.company.name', $company->name)
                ->assertJsonMissingPath('data.cv_path');

            $this->assertSame($to, $application->refresh()->status);

            $histories = $application->statusHistories()->get();
            $this->assertCount(1, $histories);
            $history = $histories->first();
            $this->assertSame($from, $history->old_status);
            $this->assertSame($to, $history->new_status);
            $this->assertSame($companyUser->id, $history->changed_by);
            $this->assertNull($history->note);
            $this->assertTrue($history->changed_at->equalTo(now()));

            Notification::assertSentTo(
                $student,
                ApplicationStatusChanged::class,
                function (ApplicationStatusChanged $notification) use ($application, $student, $company, $to): bool {
                    $payload = $notification->toDatabase($student);

                    return $notification->application->is($application)
                        && $payload['title'] === 'Status lamaran diperbarui'
                        && $payload['message'] === "Status lamaran Anda untuk posisi Magang Backend Developer di {$company->name} berubah menjadi {$to->label()}."
                        && $payload['action_url'] === "/student/applications/{$application->id}";
                }
            );
            Notification::assertNotSentTo($companyUser, ApplicationStatusChanged::class);
        }
    }

    public function test_transisi_status_ilegal_dan_status_akhir_ditolak_409(): void
    {
        $illegal = [
            [ApplicationStatus::Submitted, ApplicationStatus::Shortlisted],
            [ApplicationStatus::Submitted, ApplicationStatus::Interview],
            [ApplicationStatus::Submitted, ApplicationStatus::Accepted],
            [ApplicationStatus::Submitted, ApplicationStatus::Submitted],
            [ApplicationStatus::Submitted, ApplicationStatus::Withdrawn],
            [ApplicationStatus::Reviewing, ApplicationStatus::Interview],
            [ApplicationStatus::Reviewing, ApplicationStatus::Accepted],
            [ApplicationStatus::Reviewing, ApplicationStatus::Reviewing],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Reviewing],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Accepted],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Submitted],
            [ApplicationStatus::Interview, ApplicationStatus::Shortlisted],
            [ApplicationStatus::Interview, ApplicationStatus::Reviewing],
            [ApplicationStatus::Accepted, ApplicationStatus::Reviewing],
            [ApplicationStatus::Accepted, ApplicationStatus::Rejected],
            [ApplicationStatus::Rejected, ApplicationStatus::Reviewing],
            [ApplicationStatus::Rejected, ApplicationStatus::Accepted],
            [ApplicationStatus::Withdrawn, ApplicationStatus::Reviewing],
            [ApplicationStatus::Withdrawn, ApplicationStatus::Withdrawn],
        ];

        [$companyUser, $company] = $this->companyAccount();

        foreach ($illegal as [$from, $to]) {
            $job = $this->jobFor($company);
            $student = $this->student();
            $application = $this->applicationFor($job, $student, $from);

            $this->actingAs($companyUser)
                ->patchJson("/api/company/applications/{$application->id}/status", [
                    'status' => $to->value,
                ])
                ->assertStatus(409)
                ->assertJsonPath('message', ApplicationService::STATUS_CONFLICT_MESSAGE);

            $this->assertSame($from, $application->refresh()->status);
        }

        $this->assertDatabaseCount('application_status_histories', 0);
        Notification::assertNothingSent();
    }

    public function test_status_tidak_valid_atau_kosong_ditolak_422(): void
    {
        [$companyUser, $company] = $this->companyAccount();
        $job = $this->jobFor($company);
        $student = $this->student();
        $application = $this->applicationFor($job, $student);

        $this->actingAs($companyUser)
            ->patchJson("/api/company/applications/{$application->id}/status", [
                'status' => 'hiring',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');

        $this->actingAs($companyUser)
            ->patchJson("/api/company/applications/{$application->id}/status", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');

        $this->assertSame(ApplicationStatus::Submitted, $application->refresh()->status);
        $this->assertDatabaseCount('application_status_histories', 0);
        Notification::assertNothingSent();
    }

    public function test_company_tidak_dapat_mengubah_status_lamaran_company_lain_404(): void
    {
        [$companyUser] = $this->companyAccount();
        [, $otherCompany] = $this->companyAccount('PT Lain');
        $job = $this->jobFor($otherCompany);
        $student = $this->student();
        $application = $this->applicationFor($job, $student);

        $this->actingAs($companyUser)
            ->patchJson("/api/company/applications/{$application->id}/status", [
                'status' => 'reviewing',
            ])
            ->assertNotFound();

        $this->actingAs($companyUser)
            ->patchJson('/api/company/applications/99999/status', [
                'status' => 'reviewing',
            ])
            ->assertNotFound();

        $this->assertSame(ApplicationStatus::Submitted, $application->refresh()->status);
        $this->assertDatabaseCount('application_status_histories', 0);
        Notification::assertNothingSent();
    }
}
