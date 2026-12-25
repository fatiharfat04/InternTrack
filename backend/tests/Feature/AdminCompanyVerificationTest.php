<?php

namespace Tests\Feature;

use App\Enums\CompanyStatus;
use App\Models\Company;
use App\Models\User;
use App\Notifications\CompanyVerificationDecided;
use App\Notifications\CompanyVerificationSubmitted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class AdminCompanyVerificationTest extends TestCase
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
     * @param  array<string, mixed>  $attributes
     * @return array{0: User, 1: Company}
     */
    private function companyWithOwner(array $attributes = []): array
    {
        $owner = User::factory()->company()->create();

        $company = Company::factory()->create(array_merge([
            'user_id' => $owner->id,
            'name' => 'PT Maju Bersama',
            'description' => 'Perusahaan pengembang perangkat lunak.',
            'address' => 'Jl. Sudirman No. 1, Jakarta',
            'website' => 'https://majubersama.test',
            'status' => CompanyStatus::Pending,
            'submitted_at' => Carbon::parse('2026-12-20 08:00:00', 'UTC'),
        ], $attributes));

        return [$owner, $company];
    }

    public function test_tamu_role_selain_admin_dan_akun_nonaktif_ditolak(): void
    {
        [, $company] = $this->companyWithOwner();

        $this->getJson('/api/admin/companies')->assertUnauthorized();
        $this->postJson("/api/admin/companies/{$company->id}/decision", ['status' => 'approved'])
            ->assertUnauthorized();

        $student = User::factory()->student()->create();
        $companyUser = User::factory()->company()->create();

        foreach ([$student, $companyUser] as $user) {
            $this->actingAs($user)->getJson('/api/admin/companies')->assertForbidden();
            $this->actingAs($user)
                ->postJson("/api/admin/companies/{$company->id}/decision", ['status' => 'approved'])
                ->assertForbidden();
        }

        $inactiveAdmin = User::factory()->admin()->inactive()->create();

        $this->actingAs($inactiveAdmin)
            ->getJson('/api/admin/companies')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi administrator.');

        $this->actingAs($inactiveAdmin)
            ->postJson("/api/admin/companies/{$company->id}/decision", ['status' => 'approved'])
            ->assertUnauthorized();

        $this->assertDatabaseHas('companies', [
            'id' => $company->id,
            'status' => CompanyStatus::Pending->value,
        ]);
    }

    public function test_daftar_perusahaan_menampilkan_resource_dan_urutan_pengajuan_terbaru(): void
    {
        $admin = User::factory()->admin()->create();

        [$oldOwner, $approved] = $this->companyWithOwner([
            'name' => 'PT Alpha',
            'status' => CompanyStatus::Approved,
            'submitted_at' => Carbon::parse('2026-12-15 08:00:00', 'UTC'),
        ]);

        [$newOwner, $newest] = $this->companyWithOwner([
            'name' => 'PT Beta',
            'submitted_at' => Carbon::parse('2026-12-20 08:00:00', 'UTC'),
            'rejection_reason' => null,
        ]);

        [, $middle] = $this->companyWithOwner([
            'name' => 'PT Delta',
            'submitted_at' => Carbon::parse('2026-12-18 08:00:00', 'UTC'),
        ]);

        [, $notSubmitted] = $this->companyWithOwner([
            'name' => 'PT Gamma',
            'submitted_at' => null,
        ]);

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/companies')
            ->assertOk()
            ->assertJsonCount(4, 'data')
            ->assertJsonPath('meta.total', 4)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('data.0.id', $newest->id)
            ->assertJsonPath('data.1.id', $middle->id)
            ->assertJsonPath('data.2.id', $approved->id)
            ->assertJsonPath('data.3.id', $notSubmitted->id)
            ->assertJsonPath('data.0.name', 'PT Beta')
            ->assertJsonPath('data.0.description', 'Perusahaan pengembang perangkat lunak.')
            ->assertJsonPath('data.0.address', 'Jl. Sudirman No. 1, Jakarta')
            ->assertJsonPath('data.0.website', 'https://majubersama.test')
            ->assertJsonPath('data.0.status', 'pending')
            ->assertJsonPath('data.0.rejection_reason', null)
            ->assertJsonPath('data.0.submitted_at', '2026-12-20T08:00:00.000000Z')
            ->assertJsonPath('data.0.is_profile_complete', true)
            ->assertJsonPath('data.0.user.id', $newOwner->id)
            ->assertJsonPath('data.0.user.name', $newOwner->name)
            ->assertJsonPath('data.0.user.email', $newOwner->email)
            ->assertJsonPath('data.2.user.id', $oldOwner->id)
            ->assertJsonPath('data.3.submitted_at', null);

        $this->assertSame(
            [
                'id',
                'name',
                'description',
                'address',
                'website',
                'status',
                'rejection_reason',
                'submitted_at',
                'is_profile_complete',
                'created_at',
                'user',
            ],
            array_keys($response->json('data.0'))
        );
        $this->assertSame(['id', 'name', 'email'], array_keys($response->json('data.0.user')));
        $this->assertStringNotContainsString('password', $response->getContent());
        $this->assertStringNotContainsString('remember_token', $response->getContent());
    }

    public function test_daftar_perusahaan_dapat_difilter_status_dan_divalidasi(): void
    {
        $admin = User::factory()->admin()->create();

        [, $pending] = $this->companyWithOwner(['name' => 'PT Pending']);
        [, $approved] = $this->companyWithOwner([
            'name' => 'PT Approved',
            'status' => CompanyStatus::Approved,
            'submitted_at' => Carbon::parse('2026-12-18 08:00:00', 'UTC'),
        ]);
        [, $rejected] = $this->companyWithOwner([
            'name' => 'PT Rejected',
            'status' => CompanyStatus::Rejected,
            'rejection_reason' => 'Alamat tidak lengkap.',
            'submitted_at' => Carbon::parse('2026-12-19 08:00:00', 'UTC'),
        ]);

        $this->actingAs($admin)
            ->getJson('/api/admin/companies?status=pending')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('data.0.id', $pending->id);

        $this->actingAs($admin)
            ->getJson('/api/admin/companies?status=approved')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $approved->id);

        $this->actingAs($admin)
            ->getJson('/api/admin/companies?status=rejected')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $rejected->id)
            ->assertJsonPath('data.0.rejection_reason', 'Alamat tidak lengkap.');

        $this->actingAs($admin)
            ->getJson('/api/admin/companies?status=unknown')
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');

        $this->actingAs($admin)
            ->getJson('/api/admin/companies?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_daftar_perusahaan_dipaginasi_sepuluh_per_halaman_dan_mempertahankan_query(): void
    {
        $admin = User::factory()->admin()->create();

        $created = [];

        for ($index = 0; $index < 11; $index++) {
            [, $company] = $this->companyWithOwner([
                'submitted_at' => Carbon::parse('2026-12-01 08:00:00', 'UTC')->addMinutes($index),
            ]);
            $created[] = $company;
        }

        $newest = $created[10];

        $this->actingAs($admin)
            ->getJson('/api/admin/companies')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.total', 11)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.from', 1)
            ->assertJsonPath('meta.to', 10)
            ->assertJsonPath('data.0.id', $newest->id)
            ->assertJsonPath('data.9.id', $created[1]->id);

        $pageTwo = $this->actingAs($admin)
            ->getJson('/api/admin/companies?status=pending&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.total', 11)
            ->assertJsonPath('meta.from', 11)
            ->assertJsonPath('meta.to', 11)
            ->assertJsonPath('data.0.id', $created[0]->id);

        $this->assertStringContainsString('status=pending', (string) $pageTwo->json('links.prev'));
    }

    public function test_admin_menyetujui_perusahaan_pending_yang_telah_mengajukan(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        [$owner, $company] = $this->companyWithOwner([
            'name' => 'PT Maju Bersama',
            'submitted_at' => Carbon::parse('2026-12-20 08:00:00', 'UTC'),
        ]);
        $student = User::factory()->student()->create();

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", [
                'status' => 'approved',
                'rejection_reason' => 'Diabaikan untuk keputusan approved.',
            ])
            ->assertOk()
            ->assertJsonPath('data.id', $company->id)
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.rejection_reason', null)
            ->assertJsonPath('data.submitted_at', '2026-12-20T08:00:00.000000Z')
            ->assertJsonPath('data.user.id', $owner->id)
            ->assertJsonPath('data.user.email', $owner->email);

        $this->assertDatabaseHas('companies', [
            'id' => $company->id,
            'status' => CompanyStatus::Approved->value,
            'rejection_reason' => null,
        ]);

        Notification::assertSentTo(
            $owner,
            CompanyVerificationDecided::class,
            function (CompanyVerificationDecided $notification) use ($owner, $company): bool {
                $payload = $notification->toDatabase($owner);

                return $notification->company->is($company)
                    && $notification->decision === CompanyStatus::Approved
                    && $notification->via($owner) === ['database']
                    && $payload['title'] === 'Verifikasi perusahaan disetujui'
                    && str_contains($payload['message'], $company->name)
                    && $payload['action_url'] === '/company/profile';
            }
        );
        Notification::assertSentTimes(CompanyVerificationDecided::class, 1);
        Notification::assertNotSentTo([$admin, $student], CompanyVerificationDecided::class);
    }

    public function test_admin_menolak_perusahaan_dengan_alasan_wajib_dan_notifikasi(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        [$owner, $company] = $this->companyWithOwner(['name' => 'PT Maju Bersama']);

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", [
                'status' => 'rejected',
                'rejection_reason' => '  Alamat perusahaan tidak sesuai dengan domisili.  ',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected')
            ->assertJsonPath(
                'data.rejection_reason',
                'Alamat perusahaan tidak sesuai dengan domisili.'
            );

        $this->assertDatabaseHas('companies', [
            'id' => $company->id,
            'status' => CompanyStatus::Rejected->value,
            'rejection_reason' => 'Alamat perusahaan tidak sesuai dengan domisili.',
        ]);

        Notification::assertSentTo(
            $owner,
            CompanyVerificationDecided::class,
            function (CompanyVerificationDecided $notification) use ($owner, $company): bool {
                $payload = $notification->toDatabase($owner);

                return $notification->company->is($company)
                    && $notification->decision === CompanyStatus::Rejected
                    && $payload['title'] === 'Verifikasi perusahaan ditolak'
                    && str_contains($payload['message'], $company->name)
                    && str_contains(
                        $payload['message'],
                        'Alamat perusahaan tidak sesuai dengan domisili.'
                    )
                    && $payload['action_url'] === '/company/profile';
            }
        );
        Notification::assertSentTimes(CompanyVerificationDecided::class, 1);
    }

    public function test_keputusan_tidak_valid_dan_penolakan_tanpa_alasan_ditolak_422(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        [, $company] = $this->companyWithOwner();

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status')
            ->assertJsonPath('errors.status.0', 'Keputusan verifikasi wajib diisi.');

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", ['status' => 'pending'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('status')
            ->assertJsonPath('errors.status.0', 'Keputusan verifikasi harus approved atau rejected.');

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", ['status' => 'rejected'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('rejection_reason')
            ->assertJsonPath('errors.rejection_reason.0', 'Alasan penolakan wajib diisi.');

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", [
                'status' => 'rejected',
                'rejection_reason' => '   ',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('rejection_reason')
            ->assertJsonPath('errors.rejection_reason.0', 'Alasan penolakan wajib diisi.');

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", [
                'status' => 'rejected',
                'rejection_reason' => str_repeat('a', 1001),
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('rejection_reason')
            ->assertJsonPath('errors.rejection_reason.0', 'Alasan penolakan maksimal 1000 karakter.');

        $this->assertDatabaseHas('companies', [
            'id' => $company->id,
            'status' => CompanyStatus::Pending->value,
            'rejection_reason' => null,
        ]);
        Notification::assertNothingSent();
    }

    public function test_keputusan_ditolak_409_bila_belum_mengajukan_atau_sudah_diputuskan(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        [, $notSubmitted] = $this->companyWithOwner(['submitted_at' => null]);
        [, $approved] = $this->companyWithOwner([
            'name' => 'PT Approved',
            'status' => CompanyStatus::Approved,
            'submitted_at' => Carbon::parse('2026-12-18 08:00:00', 'UTC'),
        ]);
        [, $rejected] = $this->companyWithOwner([
            'name' => 'PT Rejected',
            'status' => CompanyStatus::Rejected,
            'rejection_reason' => 'Alasan lama.',
            'submitted_at' => Carbon::parse('2026-12-19 08:00:00', 'UTC'),
        ]);

        $expectedMessage = 'Hanya perusahaan berstatus Pending yang telah mengajukan verifikasi yang dapat diputuskan.';

        foreach ([$notSubmitted, $approved, $rejected] as $company) {
            $this->actingAs($admin)
                ->postJson("/api/admin/companies/{$company->id}/decision", ['status' => 'approved'])
                ->assertStatus(409)
                ->assertJsonPath('message', $expectedMessage);
        }

        $this->assertDatabaseHas('companies', [
            'id' => $notSubmitted->id,
            'status' => CompanyStatus::Pending->value,
        ]);
        $this->assertDatabaseHas('companies', [
            'id' => $approved->id,
            'status' => CompanyStatus::Approved->value,
        ]);
        $this->assertDatabaseHas('companies', [
            'id' => $rejected->id,
            'status' => CompanyStatus::Rejected->value,
            'rejection_reason' => 'Alasan lama.',
        ]);
        Notification::assertNothingSent();
    }

    public function test_keputusan_untuk_perusahaan_tidak_ada_404(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->postJson('/api/admin/companies/999999/decision', ['status' => 'approved'])
            ->assertNotFound()
            ->assertJsonPath('message', 'Data atau halaman tidak ditemukan.');
    }

    public function test_perusahaan_ditolak_dapat_memperbaiki_profil_mengajukan_ulang_lalu_disetujui(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();
        [$owner, $company] = $this->companyWithOwner(['name' => 'PT Maju Bersama']);

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", [
                'status' => 'rejected',
                'rejection_reason' => 'Alamat belum lengkap.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected');

        $this->actingAs($owner)
            ->putJson('/api/company/profile', [
                'name' => 'PT Maju Bersama',
                'description' => 'Perusahaan pengembang perangkat lunak.',
                'address' => 'Jl. Sudirman No. 1, Jakarta Selatan',
                'website' => 'https://majubersama.test',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'rejected')
            ->assertJsonPath('data.rejection_reason', 'Alamat belum lengkap.');

        $this->actingAs($owner)
            ->postJson('/api/company/verification')
            ->assertOk()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.rejection_reason', null);

        Notification::assertSentTo($admin, CompanyVerificationSubmitted::class);

        $this->actingAs($admin)
            ->getJson('/api/admin/companies?status=pending')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $company->id);

        $this->actingAs($admin)
            ->postJson("/api/admin/companies/{$company->id}/decision", ['status' => 'approved'])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.rejection_reason', null);

        Notification::assertSentTo($owner, CompanyVerificationDecided::class);
    }
}
