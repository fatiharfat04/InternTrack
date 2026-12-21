<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use App\Notifications\ApplicationSubmitted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Notifications\DatabaseNotification;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\TestCase;

class NotificationTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @param  array<string, mixed>|null  $data
     */
    private function notificationFor(
        User $user,
        array $overrides = [],
        ?array $data = null
    ): DatabaseNotification {
        $createdAt = $overrides['created_at'] ?? Carbon::parse('2026-12-20 08:00:00', 'UTC');

        return $user->notifications()->create(array_merge([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\ApplicationStatusChanged',
            'data' => $data ?? [
                'title' => 'Status lamaran diperbarui',
                'message' => 'Status lamaran Anda untuk posisi Magang Backend Developer di PT Maju Bersama berubah menjadi Reviewing.',
                'action_url' => '/student/applications/11',
            ],
            'read_at' => null,
            'created_at' => $createdAt,
            'updated_at' => $createdAt,
        ], $overrides));
    }

    public function test_tamu_dan_akun_nonaktif_ditolak_401(): void
    {
        $notification = $this->notificationFor(User::factory()->student()->create());

        $this->getJson('/api/notifications')->assertUnauthorized();
        $this->patchJson("/api/notifications/{$notification->id}/read")->assertUnauthorized();

        $inactive = User::factory()->inactive()->create();

        $this->actingAs($inactive)
            ->getJson('/api/notifications')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi administrator.');

        $this->actingAs($inactive)
            ->patchJson("/api/notifications/{$notification->id}/read")
            ->assertUnauthorized();

        $this->assertNull($notification->refresh()->read_at);
    }

    public function test_pengguna_hanya_melihat_notifikasi_miliknya_pada_semua_role(): void
    {
        $student = User::factory()->student()->create();
        $otherStudent = User::factory()->student()->create();
        $company = User::factory()->company()->create();
        $admin = User::factory()->admin()->create();

        $studentNotification = $this->notificationFor($student);
        $otherNotification = $this->notificationFor($otherStudent, [], [
            'title' => 'Milik Student Lain',
            'message' => 'Tidak boleh terlihat.',
            'action_url' => '/student/interviews',
        ]);
        $companyNotification = $this->notificationFor($company, [], [
            'title' => 'Lamaran baru',
            'message' => 'Budi Santoso melamar posisi Magang Backend Developer.',
            'action_url' => '/company/applicants/11',
        ]);
        $adminNotification = $this->notificationFor($admin, [], [
            'title' => 'Pengajuan verifikasi perusahaan',
            'message' => 'Perusahaan PT Maju Bersama mengajukan verifikasi dan menunggu peninjauan.',
            'action_url' => '/admin/companies',
        ]);

        $this->actingAs($student)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $studentNotification->id)
            ->assertJsonPath('data.0.title', 'Status lamaran diperbarui')
            ->assertJsonPath(
                'data.0.message',
                'Status lamaran Anda untuk posisi Magang Backend Developer di PT Maju Bersama berubah menjadi Reviewing.'
            )
            ->assertJsonPath('data.0.action_url', '/student/applications/11')
            ->assertJsonPath('data.0.read_at', null)
            ->assertJsonPath(
                'data.0.created_at',
                Carbon::parse('2026-12-20 08:00:00', 'UTC')->toISOString()
            )
            ->assertJsonMissingPath('data.0.type')
            ->assertJsonMissingPath('data.1')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.per_page', 10);

        $this->actingAs($company)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $companyNotification->id)
            ->assertJsonPath('data.0.action_url', '/company/applicants/11');

        $this->actingAs($admin)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $adminNotification->id)
            ->assertJsonPath('data.0.action_url', '/admin/companies');

        $this->assertNotSame($otherNotification->id, $studentNotification->id);
    }

    public function test_daftar_notifikasi_terbaru_lebih_dulu_dan_10_per_halaman(): void
    {
        $user = User::factory()->student()->create();
        $base = Carbon::parse('2026-12-01 08:00:00', 'UTC');
        $created = [];

        for ($index = 0; $index < 12; $index++) {
            $created[$index] = $this->notificationFor($user, [
                'created_at' => $base->copy()->addMinutes($index),
            ], [
                'title' => "Notifikasi ke-{$index}",
                'message' => 'Pesan notifikasi.',
                'action_url' => null,
            ]);
        }

        $firstPage = $this->actingAs($user)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('data.0.id', $created[11]->id)
            ->assertJsonPath('data.0.title', 'Notifikasi ke-11')
            ->assertJsonPath('data.0.action_url', null)
            ->assertJsonPath('data.9.id', $created[2]->id)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.from', 1)
            ->assertJsonPath('meta.to', 10);

        $this->assertNotNull($firstPage);

        $this->actingAs($user)
            ->getJson('/api/notifications?page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $created[1]->id)
            ->assertJsonPath('data.1.id', $created[0]->id)
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.from', 11)
            ->assertJsonPath('meta.to', 12);
    }

    public function test_ntf_02_menandai_notifikasi_miliknya_sebagai_dibaca_dan_idempoten(): void
    {
        $user = User::factory()->student()->create();
        $notification = $this->notificationFor($user);

        Carbon::setTestNow(Carbon::parse('2026-12-21 09:00:00', 'UTC'));

        $this->actingAs($user)
            ->patchJson("/api/notifications/{$notification->id}/read")
            ->assertOk()
            ->assertJsonPath('data.id', $notification->id)
            ->assertJsonPath('data.title', 'Status lamaran diperbarui')
            ->assertJsonPath('data.action_url', '/student/applications/11')
            ->assertJsonPath('data.read_at', '2026-12-21T09:00:00.000000Z');

        $this->assertSame(
            '2026-12-21 09:00:00',
            $notification->refresh()->read_at?->format('Y-m-d H:i:s')
        );

        Carbon::setTestNow(Carbon::parse('2026-12-21 09:05:00', 'UTC'));

        $this->actingAs($user)
            ->patchJson("/api/notifications/{$notification->id}/read")
            ->assertOk()
            ->assertJsonPath('data.read_at', '2026-12-21T09:00:00.000000Z');

        $this->actingAs($user)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.read_at', '2026-12-21T09:00:00.000000Z');
    }

    public function test_ntf_02_notifikasi_pengguna_lain_atau_tidak_ada_404(): void
    {
        $student = User::factory()->student()->create();
        $otherStudent = User::factory()->student()->create();
        $company = User::factory()->company()->create();
        $notification = $this->notificationFor($student);

        foreach ([$otherStudent, $company] as $user) {
            $this->actingAs($user)
                ->patchJson("/api/notifications/{$notification->id}/read")
                ->assertNotFound()
                ->assertJsonPath('message', 'Data atau halaman tidak ditemukan.');
        }

        $this->assertNull($notification->refresh()->read_at);

        $this->actingAs($student)
            ->patchJson('/api/notifications/'.Str::uuid().'/read')
            ->assertNotFound()
            ->assertJsonPath('message', 'Data atau halaman tidak ditemukan.');

        $this->actingAs($student)
            ->patchJson('/api/notifications/bukan-uuid/read')
            ->assertNotFound()
            ->assertJsonPath('message', 'Data atau halaman tidak ditemukan.');
    }

    public function test_notifikasi_dari_alur_nyata_tampil_dan_dapat_ditandai_dibaca(): void
    {
        $studentUser = User::factory()->student()->create(['name' => 'Budi Santoso']);
        StudentProfile::factory()->create(['user_id' => $studentUser->id]);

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

        $application = Application::factory()->create([
            'job_id' => $job->id,
            'student_id' => $studentUser->studentProfile->id,
        ]);

        $companyUser->notify(new ApplicationSubmitted($application));

        $this->actingAs($companyUser)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Lamaran baru')
            ->assertJsonPath(
                'data.0.message',
                'Budi Santoso melamar posisi Magang Backend Developer.'
            )
            ->assertJsonPath('data.0.action_url', "/company/applicants/{$application->id}")
            ->assertJsonPath('data.0.read_at', null);

        $notificationId = $companyUser->notifications()->firstOrFail()->id;

        $this->actingAs($companyUser)
            ->patchJson("/api/notifications/{$notificationId}/read")
            ->assertOk()
            ->assertJsonPath('data.id', $notificationId)
            ->assertJsonPath('data.title', 'Lamaran baru');

        $this->assertNotNull(
            $companyUser->notifications()->firstOrFail()->read_at
        );
    }

    public function test_payload_notifikasi_tidak_lengkap_memakai_nilai_bawaan(): void
    {
        $user = User::factory()->student()->create();
        $this->notificationFor($user, [], []);

        $this->actingAs($user)
            ->getJson('/api/notifications')
            ->assertOk()
            ->assertJsonPath('data.0.title', 'Notifikasi')
            ->assertJsonPath('data.0.message', '')
            ->assertJsonPath('data.0.action_url', null);
    }
}
