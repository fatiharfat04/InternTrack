<?php

namespace Tests\Feature;

use App\Enums\CompanyStatus;
use App\Models\Company;
use App\Models\User;
use App\Notifications\CompanyVerificationSubmitted;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class CompanyProfileTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
    }

    /**
     * @param  array<string, mixed>  $attributes
     * @return array{0: User, 1: Company}
     */
    private function companyUser(array $attributes = []): array
    {
        $user = User::factory()->company()->create();

        $company = $user->company()->create(array_merge([
            'name' => 'PT Maju Bersama',
            'description' => 'Perusahaan pengembang perangkat lunak.',
            'address' => 'Jl. Sudirman No. 1, Jakarta',
            'website' => 'https://majubersama.test',
        ], $attributes));

        return [$user, $company];
    }

    public function test_tamu_tidak_dapat_mengakses_profil_dan_verifikasi_perusahaan(): void
    {
        $this->getJson('/api/company/profile')->assertUnauthorized();
        $this->putJson('/api/company/profile', ['name' => 'PT Baru'])->assertUnauthorized();
        $this->postJson('/api/company/verification')->assertUnauthorized();
    }

    public function test_role_selain_company_ditolak_403(): void
    {
        $student = User::factory()->student()->create();
        $admin = User::factory()->admin()->create();

        foreach ([$student, $admin] as $user) {
            $this->actingAs($user)->getJson('/api/company/profile')->assertForbidden();
            $this->actingAs($user)
                ->putJson('/api/company/profile', ['name' => 'PT Baru'])
                ->assertForbidden();
            $this->actingAs($user)->postJson('/api/company/verification')->assertForbidden();
        }
    }

    public function test_profil_perusahaan_baru_berstatus_pending_dan_belum_lengkap(): void
    {
        [$user, $company] = $this->companyUser([
            'description' => null,
            'address' => null,
            'website' => null,
        ]);

        $this->actingAs($user)
            ->getJson('/api/company/profile')
            ->assertOk()
            ->assertJsonPath('data.id', $company->id)
            ->assertJsonPath('data.name', 'PT Maju Bersama')
            ->assertJsonPath('data.description', null)
            ->assertJsonPath('data.address', null)
            ->assertJsonPath('data.website', null)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.rejection_reason', null)
            ->assertJsonPath('data.submitted_at', null)
            ->assertJsonPath('data.is_profile_complete', false);
    }

    public function test_perbarui_profil_perusahaan_berhasil(): void
    {
        [$user, $company] = $this->companyUser([
            'description' => null,
            'address' => null,
            'website' => null,
        ]);

        $this->actingAs($user)
            ->putJson('/api/company/profile', [
                'name' => 'PT Maju Jaya',
                'description' => 'Perusahaan teknologi informasi.',
                'address' => 'Jl. Merdeka No. 10, Bandung',
                'website' => 'https://majujaya.test',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'PT Maju Jaya')
            ->assertJsonPath('data.description', 'Perusahaan teknologi informasi.')
            ->assertJsonPath('data.address', 'Jl. Merdeka No. 10, Bandung')
            ->assertJsonPath('data.website', 'https://majujaya.test')
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.submitted_at', null)
            ->assertJsonPath('data.is_profile_complete', true);

        $this->assertDatabaseHas('companies', [
            'id' => $company->id,
            'name' => 'PT Maju Jaya',
            'description' => 'Perusahaan teknologi informasi.',
            'address' => 'Jl. Merdeka No. 10, Bandung',
            'website' => 'https://majujaya.test',
            'status' => 'pending',
            'submitted_at' => null,
        ]);
    }

    public function test_nama_perusahaan_wajib_diisi(): void
    {
        [$user] = $this->companyUser();

        $this->actingAs($user)
            ->putJson('/api/company/profile', [
                'name' => '',
                'description' => 'Deskripsi',
                'address' => 'Alamat',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name')
            ->assertJsonPath('errors.name.0', 'Nama perusahaan wajib diisi.');

        $this->actingAs($user)
            ->putJson('/api/company/profile', ['description' => 'Deskripsi'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('name');
    }

    public function test_website_harus_url_valid_dan_opsional(): void
    {
        [$user] = $this->companyUser();

        $this->actingAs($user)
            ->putJson('/api/company/profile', [
                'name' => 'PT Maju Bersama',
                'website' => 'bukan-url',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('website');

        $this->actingAs($user)
            ->putJson('/api/company/profile', [
                'name' => 'PT Maju Bersama',
                'description' => 'Deskripsi',
                'address' => 'Alamat',
                'website' => '',
            ])
            ->assertOk()
            ->assertJsonPath('data.website', null);

        $this->actingAs($user)
            ->putJson('/api/company/profile', [
                'name' => 'PT Maju Bersama',
                'description' => 'Deskripsi',
                'address' => 'Alamat',
            ])
            ->assertOk()
            ->assertJsonPath('data.website', null);
    }

    public function test_perbarui_profil_tidak_dapat_mengubah_status_verifikasi(): void
    {
        [$user, $company] = $this->companyUser();

        $this->actingAs($user)
            ->putJson('/api/company/profile', [
                'name' => 'PT Maju Bersama',
                'description' => 'Deskripsi',
                'address' => 'Alamat',
                'status' => 'approved',
                'submitted_at' => now()->toISOString(),
                'rejection_reason' => 'Palsu',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.submitted_at', null)
            ->assertJsonPath('data.rejection_reason', null);

        $company->refresh();
        $this->assertSame(CompanyStatus::Pending, $company->status);
        $this->assertNull($company->submitted_at);
        $this->assertNull($company->rejection_reason);
    }

    public function test_perubahan_profil_setelah_approved_diizinkan_tanpa_verifikasi_ulang(): void
    {
        $submittedAt = now()->subWeek()->startOfSecond();

        [$user, $company] = $this->companyUser([
            'status' => CompanyStatus::Approved,
            'submitted_at' => $submittedAt,
        ]);

        $this->actingAs($user)
            ->putJson('/api/company/profile', [
                'name' => 'PT Maju Bersama Tbk',
                'description' => 'Deskripsi baru.',
                'address' => 'Jl. Baru No. 2, Jakarta',
                'website' => 'https://majubersama.test',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved')
            ->assertJsonPath('data.name', 'PT Maju Bersama Tbk');

        $company->refresh();
        $this->assertSame(CompanyStatus::Approved, $company->status);
        $this->assertTrue($company->submitted_at->equalTo($submittedAt));
    }

    public function test_pengajuan_verifikasi_profil_belum_lengkap_ditolak_422(): void
    {
        Notification::fake();

        [$user, $company] = $this->companyUser([
            'description' => null,
            'address' => null,
        ]);

        $this->actingAs($user)
            ->postJson('/api/company/verification')
            ->assertStatus(422)
            ->assertJsonValidationErrors(['description', 'address'])
            ->assertJsonMissingValidationErrors('name');

        $company->refresh();
        $this->assertSame(CompanyStatus::Pending, $company->status);
        $this->assertNull($company->submitted_at);
        Notification::assertNothingSent();
    }

    public function test_pengajuan_verifikasi_berhasil_dan_menotifikasi_admin(): void
    {
        Notification::fake();

        [$user, $company] = $this->companyUser();
        $admins = User::factory()->admin()->count(2)->create();
        $student = User::factory()->student()->create();

        $response = $this->actingAs($user)
            ->postJson('/api/company/verification')
            ->assertOk()
            ->assertJsonPath('data.id', $company->id)
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.rejection_reason', null)
            ->assertJsonPath('data.is_profile_complete', true);

        $this->assertNotNull($response->json('data.submitted_at'));

        $company->refresh();
        $this->assertSame(CompanyStatus::Pending, $company->status);
        $this->assertNotNull($company->submitted_at);
        $this->assertTrue($company->submitted_at->greaterThanOrEqualTo(now()->subMinute()));

        Notification::assertSentTo(
            $admins,
            CompanyVerificationSubmitted::class,
            function (CompanyVerificationSubmitted $notification) use ($company): bool {
                $payload = $notification->toDatabase($company->user);

                return $notification->company->is($company)
                    && $notification->via($company->user) === ['database']
                    && $payload['title'] === 'Pengajuan verifikasi perusahaan'
                    && str_contains($payload['message'], $company->name)
                    && $payload['action_url'] === '/admin/companies';
            }
        );
        Notification::assertSentTimes(CompanyVerificationSubmitted::class, 2);
        Notification::assertNotSentTo($student, CompanyVerificationSubmitted::class);
    }

    public function test_pengajuan_kedua_saat_menunggu_peninjauan_ditolak_409(): void
    {
        Notification::fake();

        [$user, $company] = $this->companyUser();
        User::factory()->admin()->create();

        $this->actingAs($user)->postJson('/api/company/verification')->assertOk();

        $submittedAt = $company->fresh()->submitted_at;

        $this->travel(5)->minutes();

        $this->actingAs($user)
            ->postJson('/api/company/verification')
            ->assertStatus(409)
            ->assertJsonPath('message', 'Pengajuan verifikasi sedang menunggu peninjauan Admin.');

        $this->assertTrue($company->fresh()->submitted_at->equalTo($submittedAt));
        Notification::assertSentTimes(CompanyVerificationSubmitted::class, 1);
    }

    public function test_perusahaan_approved_tidak_dapat_mengajukan_verifikasi_409(): void
    {
        Notification::fake();

        [$user, $company] = $this->companyUser([
            'status' => CompanyStatus::Approved,
            'submitted_at' => now()->subWeek(),
        ]);

        $this->actingAs($user)
            ->postJson('/api/company/verification')
            ->assertStatus(409)
            ->assertJsonPath('message', 'Perusahaan sudah terverifikasi (Approved).');

        $this->assertSame(CompanyStatus::Approved, $company->fresh()->status);
        Notification::assertNothingSent();
    }

    public function test_perusahaan_rejected_dapat_mengajukan_ulang_menjadi_pending(): void
    {
        Notification::fake();

        $admin = User::factory()->admin()->create();

        [$user, $company] = $this->companyUser([
            'status' => CompanyStatus::Rejected,
            'rejection_reason' => 'Alamat perusahaan kurang lengkap.',
            'submitted_at' => now()->subWeek(),
        ]);

        $this->actingAs($user)
            ->postJson('/api/company/verification')
            ->assertOk()
            ->assertJsonPath('data.status', 'pending')
            ->assertJsonPath('data.rejection_reason', null);

        $company->refresh();
        $this->assertSame(CompanyStatus::Pending, $company->status);
        $this->assertNull($company->rejection_reason);
        $this->assertNotNull($company->submitted_at);
        $this->assertTrue($company->submitted_at->greaterThan(now()->subDay()));

        Notification::assertSentTo($admin, CompanyVerificationSubmitted::class);
    }

    public function test_pesan_galat_verifikasi_berbahasa_indonesia(): void
    {
        Notification::fake();

        [$user] = $this->companyUser([
            'description' => null,
            'address' => null,
        ]);

        $this->actingAs($user)
            ->postJson('/api/company/verification')
            ->assertStatus(422)
            ->assertJsonPath('errors.description.0', 'Deskripsi perusahaan wajib diisi.')
            ->assertJsonPath('errors.address.0', 'Alamat perusahaan wajib diisi.');
    }
}
