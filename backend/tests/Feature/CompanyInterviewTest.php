<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\ApplicationStatusHistory;
use App\Models\Category;
use App\Models\Company;
use App\Models\Interview;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use App\Notifications\InterviewScheduled;
use App\Notifications\InterviewUpdated;
use App\Services\ApplicationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CompanyInterviewTest extends TestCase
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

    private function student(string $name = 'Budi Santoso'): User
    {
        $user = User::factory()->student()->create(['name' => $name]);
        StudentProfile::factory()->create(['user_id' => $user->id]);

        return $user;
    }

    /**
     * @param  array<string, mixed>  $overrides
     */
    private function applicationFor(
        Company $company,
        User $student,
        ApplicationStatus $status,
        array $overrides = []
    ): Application {
        $job = Job::factory()->published()->create(array_merge([
            'company_id' => $company->id,
            'category_id' => Category::factory()->create()->id,
            'title' => 'Magang Backend Developer',
        ], $overrides));

        return Application::factory()
            ->withStatus($status)
            ->create([
                'job_id' => $job->id,
                'student_id' => $student->studentProfile->id,
            ]);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'scheduled_at' => '2026-12-25T10:00:00+07:00',
            'location' => 'Kantor Pusat — Ruang Rapat 1',
            'notes' => 'Bawa portofolio proyek.',
        ], $overrides);
    }

    public function test_tamu_401_dan_role_selain_company_403(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser, $company] = $this->companyAccount();
        $application = $this->applicationFor($company, $this->student(), ApplicationStatus::Interview);
        $interview = Interview::factory()->create(['application_id' => $application->id]);

        $this->postJson(
            "/api/company/applications/{$application->id}/interviews",
            $this->payload()
        )->assertUnauthorized();
        $this->putJson(
            "/api/company/interviews/{$interview->id}",
            $this->payload()
        )->assertUnauthorized();

        $student = $this->student('Siti Aminah');
        $admin = User::factory()->admin()->create();

        foreach ([$student, $admin] as $user) {
            $this->actingAs($user)
                ->postJson("/api/company/applications/{$application->id}/interviews", $this->payload())
                ->assertForbidden();
            $this->actingAs($user)
                ->putJson("/api/company/interviews/{$interview->id}", $this->payload())
                ->assertForbidden();
        }

        $this->actingAs($companyUser)
            ->putJson("/api/company/interviews/{$interview->id}", $this->payload())
            ->assertOk();

        $this->assertDatabaseCount('interviews', 1);
    }

    public function test_jadwal_untuk_lamaran_shortlisted_mengubah_status_menjadi_interview_dengan_riwayat_dan_notifikasi(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser, $company] = $this->companyAccount();
        $student = $this->student('Budi Santoso');
        $application = $this->applicationFor($company, $student, ApplicationStatus::Shortlisted);

        ApplicationStatusHistory::factory()->create([
            'application_id' => $application->id,
            'old_status' => ApplicationStatus::Reviewing,
            'new_status' => ApplicationStatus::Shortlisted,
            'changed_by' => $companyUser->id,
            'changed_at' => Carbon::parse('2026-12-20 03:00:00', 'UTC'),
        ]);

        $response = $this->actingAs($companyUser)
            ->postJson(
                "/api/company/applications/{$application->id}/interviews",
                $this->payload()
            )
            ->assertCreated()
            ->assertJsonPath('data.location', 'Kantor Pusat — Ruang Rapat 1')
            ->assertJsonPath('data.notes', 'Bawa portofolio proyek.')
            ->assertJsonPath('data.application.id', $application->id)
            ->assertJsonPath('data.application.status', 'interview')
            ->assertJsonPath('data.application.job.title', 'Magang Backend Developer')
            ->assertJsonPath('data.application.job.company.name', 'PT Maju Bersama')
            ->assertJsonMissingPath('data.application.cv_path');

        $this->assertSame(
            Carbon::parse('2026-12-25 03:00:00', 'UTC')->toISOString(),
            $response->json('data.scheduled_at')
        );

        $interview = Interview::query()->findOrFail($response->json('data.id'));

        $this->assertSame($application->id, $interview->application_id);
        $this->assertTrue(
            $interview->scheduled_at->equalTo(Carbon::parse('2026-12-25 03:00:00', 'UTC'))
        );
        $this->assertSame(ApplicationStatus::Interview, $application->refresh()->status);

        $histories = $application->statusHistories()->get();
        $this->assertCount(2, $histories);
        $latest = $histories->last();
        $this->assertSame(ApplicationStatus::Shortlisted, $latest->old_status);
        $this->assertSame(ApplicationStatus::Interview, $latest->new_status);
        $this->assertSame($companyUser->id, $latest->changed_by);
        $this->assertNull($latest->note);
        $this->assertTrue($latest->changed_at->equalTo(now()));

        Notification::assertSentTo(
            $student,
            InterviewScheduled::class,
            function (InterviewScheduled $notification) use ($interview, $student): bool {
                $payload = $notification->toDatabase($student);

                return $notification->interview->is($interview)
                    && $notification->statusChanged === true
                    && $payload['title'] === 'Jadwal wawancara baru'
                    && $payload['message'] === 'Status lamaran Anda untuk posisi Magang Backend Developer menjadi Interview dan wawancara dijadwalkan pada 25 Desember 2026, 10:00 WIB di Kantor Pusat — Ruang Rapat 1.'
                    && $payload['action_url'] === '/student/interviews';
            }
        );
        Notification::assertSentToTimes($student, InterviewScheduled::class, 1);
        Notification::assertNotSentTo($companyUser, InterviewScheduled::class);
    }

    public function test_wawancara_tambahan_dapat_dibuat_saat_status_interview_tanpa_mengubah_status_atau_riwayat(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser, $company] = $this->companyAccount();
        $student = $this->student();
        $application = $this->applicationFor($company, $student, ApplicationStatus::Interview);
        $existing = Interview::factory()->create([
            'application_id' => $application->id,
            'scheduled_at' => Carbon::parse('2026-12-23 02:00:00', 'UTC'),
            'location' => 'Ruang Rapat 1',
        ]);

        $response = $this->actingAs($companyUser)
            ->postJson(
                "/api/company/applications/{$application->id}/interviews",
                $this->payload(['notes' => null])
            )
            ->assertCreated()
            ->assertJsonPath('data.notes', null)
            ->assertJsonPath('data.application.status', 'interview')
            ->assertJsonPath('data.application.job.title', 'Magang Backend Developer');

        $this->assertNotSame($existing->id, $response->json('data.id'));
        $this->assertSame(
            2,
            Interview::query()->where('application_id', $application->id)->count()
        );
        $this->assertSame(ApplicationStatus::Interview, $application->refresh()->status);
        $this->assertDatabaseCount('application_status_histories', 0);

        Notification::assertSentTo(
            $student,
            InterviewScheduled::class,
            function (InterviewScheduled $notification) use ($student): bool {
                $payload = $notification->toDatabase($student);

                return $notification->statusChanged === false
                    && $payload['title'] === 'Jadwal wawancara baru'
                    && $payload['message'] === 'Wawancara untuk posisi Magang Backend Developer dijadwalkan pada 25 Desember 2026, 10:00 WIB di Kantor Pusat — Ruang Rapat 1.'
                    && $payload['action_url'] === '/student/interviews';
            }
        );
        Notification::assertSentToTimes($student, InterviewScheduled::class, 1);
    }

    public function test_jadwal_ditolak_409_bila_status_bukan_shortlisted_atau_interview(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser, $company] = $this->companyAccount();

        $statuses = [
            ApplicationStatus::Submitted,
            ApplicationStatus::Reviewing,
            ApplicationStatus::Accepted,
            ApplicationStatus::Rejected,
            ApplicationStatus::Withdrawn,
        ];

        foreach ($statuses as $status) {
            $application = $this->applicationFor($company, $this->student(), $status);

            $this->actingAs($companyUser)
                ->postJson(
                    "/api/company/applications/{$application->id}/interviews",
                    $this->payload()
                )
                ->assertStatus(409)
                ->assertJsonPath('message', ApplicationService::SCHEDULE_CONFLICT_MESSAGE);

            $this->assertSame($status, $application->refresh()->status);
        }

        $this->assertDatabaseCount('interviews', 0);
        $this->assertDatabaseCount('application_status_histories', 0);
        Notification::assertNothingSent();
    }

    public function test_validasi_jadwal_422_untuk_waktu_lampau_dan_field_wajib(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser, $company] = $this->companyAccount();
        $application = $this->applicationFor($company, $this->student(), ApplicationStatus::Shortlisted);
        $url = "/api/company/applications/{$application->id}/interviews";

        $this->actingAs($companyUser)
            ->postJson($url, [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['scheduled_at', 'location'])
            ->assertJsonMissingValidationErrors('notes');

        $pastPayloads = [
            ['scheduled_at' => '2026-12-20T10:00:00+07:00'],
            ['scheduled_at' => '2026-12-21T08:00:00Z'],
            ['scheduled_at' => 'bukan-tanggal'],
        ];

        foreach ($pastPayloads as $override) {
            $this->actingAs($companyUser)
                ->postJson($url, $this->payload($override))
                ->assertStatus(422)
                ->assertJsonValidationErrors('scheduled_at');
        }

        $this->actingAs($companyUser)
            ->postJson($url, $this->payload(['location' => str_repeat('a', 256)]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('location');

        $this->assertSame(ApplicationStatus::Shortlisted, $application->refresh()->status);
        $this->assertDatabaseCount('interviews', 0);
        $this->assertDatabaseCount('application_status_histories', 0);
        Notification::assertNothingSent();
    }

    public function test_company_tidak_dapat_menjadwalkan_wawancara_untuk_lamaran_company_lain_404(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser] = $this->companyAccount();
        [, $otherCompany] = $this->companyAccount('PT Lain');
        $application = $this->applicationFor($otherCompany, $this->student(), ApplicationStatus::Shortlisted);

        $this->actingAs($companyUser)
            ->postJson(
                "/api/company/applications/{$application->id}/interviews",
                $this->payload()
            )
            ->assertNotFound();

        $this->actingAs($companyUser)
            ->postJson('/api/company/applications/99999/interviews', $this->payload())
            ->assertNotFound();

        $this->assertSame(ApplicationStatus::Shortlisted, $application->refresh()->status);
        $this->assertDatabaseCount('interviews', 0);
        $this->assertDatabaseCount('application_status_histories', 0);
        Notification::assertNothingSent();
    }

    public function test_company_dapat_mengubah_jadwal_saat_status_interview_dan_student_mendapat_notifikasi(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser, $company] = $this->companyAccount();
        $student = $this->student('Budi Santoso');
        $application = $this->applicationFor($company, $student, ApplicationStatus::Interview);
        $interview = Interview::factory()->create([
            'application_id' => $application->id,
            'scheduled_at' => Carbon::parse('2026-12-23 02:00:00', 'UTC'),
            'location' => 'Ruang Rapat 1',
            'notes' => 'Catatan lama.',
        ]);

        $response = $this->actingAs($companyUser)
            ->putJson("/api/company/interviews/{$interview->id}", [
                'scheduled_at' => '2026-12-26T14:30:00+07:00',
                'location' => 'https://meet.example.com/interntrack',
                'notes' => 'Catatan baru.',
            ])
            ->assertOk()
            ->assertJsonPath('data.id', $interview->id)
            ->assertJsonPath('data.location', 'https://meet.example.com/interntrack')
            ->assertJsonPath('data.notes', 'Catatan baru.')
            ->assertJsonPath('data.application.id', $application->id)
            ->assertJsonPath('data.application.status', 'interview')
            ->assertJsonPath('data.application.job.title', 'Magang Backend Developer');

        $this->assertSame(
            Carbon::parse('2026-12-26 07:30:00', 'UTC')->toISOString(),
            $response->json('data.scheduled_at')
        );

        $interview->refresh();
        $this->assertSame('https://meet.example.com/interntrack', $interview->location);
        $this->assertSame('Catatan baru.', $interview->notes);
        $this->assertTrue(
            $interview->scheduled_at->equalTo(Carbon::parse('2026-12-26 07:30:00', 'UTC'))
        );
        $this->assertDatabaseCount('interviews', 1);
        $this->assertDatabaseCount('application_status_histories', 0);

        Notification::assertSentTo(
            $student,
            InterviewUpdated::class,
            function (InterviewUpdated $notification) use ($interview, $student): bool {
                $payload = $notification->toDatabase($student);

                return $notification->interview->is($interview)
                    && $payload['title'] === 'Jadwal wawancara diperbarui'
                    && $payload['message'] === 'Jadwal wawancara untuk posisi Magang Backend Developer telah diperbarui menjadi 26 Desember 2026, 14:30 WIB di https://meet.example.com/interntrack.'
                    && $payload['action_url'] === '/student/interviews';
            }
        );
        Notification::assertSentToTimes($student, InterviewUpdated::class, 1);
        Notification::assertNotSentTo($companyUser, InterviewUpdated::class);
    }

    public function test_ubah_jadwal_ditolak_409_bila_lamaran_bukan_berstatus_interview(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser, $company] = $this->companyAccount();

        $statuses = [
            ApplicationStatus::Shortlisted,
            ApplicationStatus::Accepted,
            ApplicationStatus::Rejected,
            ApplicationStatus::Withdrawn,
        ];

        foreach ($statuses as $status) {
            $application = $this->applicationFor($company, $this->student(), $status);
            $interview = Interview::factory()->create([
                'application_id' => $application->id,
                'scheduled_at' => Carbon::parse('2026-12-23 02:00:00', 'UTC'),
                'location' => 'Ruang Rapat 1',
                'notes' => null,
            ]);

            $this->actingAs($companyUser)
                ->putJson("/api/company/interviews/{$interview->id}", $this->payload())
                ->assertStatus(409)
                ->assertJsonPath('message', ApplicationService::UPDATE_INTERVIEW_CONFLICT_MESSAGE);

            $interview->refresh();
            $this->assertSame('Ruang Rapat 1', $interview->location);
            $this->assertTrue(
                $interview->scheduled_at->equalTo(Carbon::parse('2026-12-23 02:00:00', 'UTC'))
            );
        }

        Notification::assertNothingSent();
    }

    public function test_ubah_jadwal_validasi_422_dan_kepemilikan_404(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-21 08:00:00', 'UTC'));
        [$companyUser, $company] = $this->companyAccount();
        [, $otherCompany] = $this->companyAccount('PT Lain');
        $application = $this->applicationFor($company, $this->student(), ApplicationStatus::Interview);
        $interview = Interview::factory()->create([
            'application_id' => $application->id,
            'scheduled_at' => Carbon::parse('2026-12-23 02:00:00', 'UTC'),
            'location' => 'Ruang Rapat 1',
            'notes' => null,
        ]);

        $this->actingAs($companyUser)
            ->putJson("/api/company/interviews/{$interview->id}", [
                'scheduled_at' => '2026-12-20T10:00:00+07:00',
                'location' => 'Ruang Rapat 2',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('scheduled_at');

        $this->actingAs($companyUser)
            ->putJson("/api/company/interviews/{$interview->id}", [
                'scheduled_at' => '2026-12-25T10:00:00+07:00',
                'location' => '',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('location');

        $otherApplication = $this->applicationFor(
            $otherCompany,
            $this->student('Siti Aminah'),
            ApplicationStatus::Interview
        );
        $otherInterview = Interview::factory()->create([
            'application_id' => $otherApplication->id,
            'location' => 'Ruang Rapat Lain',
        ]);

        $this->actingAs($companyUser)
            ->putJson("/api/company/interviews/{$otherInterview->id}", $this->payload())
            ->assertNotFound();

        $this->actingAs($companyUser)
            ->putJson('/api/company/interviews/99999', $this->payload())
            ->assertNotFound();

        $interview->refresh();
        $this->assertSame('Ruang Rapat 1', $interview->location);
        $this->assertTrue(
            $interview->scheduled_at->equalTo(Carbon::parse('2026-12-23 02:00:00', 'UTC'))
        );
        $this->assertSame('Ruang Rapat Lain', $otherInterview->refresh()->location);
        Notification::assertNothingSent();
    }
}
