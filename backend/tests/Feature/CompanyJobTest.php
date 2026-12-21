<?php

namespace Tests\Feature;

use App\Enums\CompanyStatus;
use App\Enums\JobStatus;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class CompanyJobTest extends TestCase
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
     * @return array{0: User, 1: Company}
     */
    private function companyAccount(CompanyStatus $status = CompanyStatus::Approved): array
    {
        $user = User::factory()->company()->create();

        $factory = match ($status) {
            CompanyStatus::Approved => Company::factory()->approved(),
            CompanyStatus::Rejected => Company::factory()->rejected(),
            CompanyStatus::Pending => Company::factory(),
        };

        $company = $factory->create(['user_id' => $user->id]);

        return [$user, $company];
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function payload(array $overrides = []): array
    {
        return array_merge([
            'title' => 'Magang Backend Developer',
            'description' => 'Membangun API dan layanan backend.',
            'requirements' => 'Menguasai PHP dan SQL.',
            'category_id' => Category::factory()->create()->id,
            'location' => 'Bandung',
            'quota' => 2,
            'duration_months' => 6,
            'deadline' => now('Asia/Jakarta')->addMonth()->toDateString(),
        ], $overrides);
    }

    public function test_tamu_401_dan_role_selain_company_403(): void
    {
        $this->getJson('/api/company/jobs')->assertUnauthorized();
        $this->postJson('/api/company/jobs', [])->assertUnauthorized();

        $student = User::factory()->student()->create();
        $admin = User::factory()->admin()->create();

        foreach ([$student, $admin] as $user) {
            $this->actingAs($user)->getJson('/api/company/jobs')->assertForbidden();
            $this->actingAs($user)->postJson('/api/company/jobs', [])->assertForbidden();
        }
    }

    public function test_daftar_hanya_menampilkan_lowongan_milik_company_dan_bisa_difilter_status(): void
    {
        [$user, $company] = $this->companyAccount();
        [, $otherCompany] = $this->companyAccount();
        $category = Category::factory()->create();

        $draft = Job::factory()->create([
            'company_id' => $company->id,
            'category_id' => $category->id,
            'title' => 'Lowongan Draft Saya',
        ]);
        $published = Job::factory()->published()->create([
            'company_id' => $company->id,
            'category_id' => $category->id,
            'title' => 'Lowongan Published Saya',
        ]);
        $closed = Job::factory()->closed()->create([
            'company_id' => $company->id,
            'category_id' => $category->id,
            'title' => 'Lowongan Closed Saya',
        ]);
        $otherJob = Job::factory()->create([
            'company_id' => $otherCompany->id,
            'category_id' => $category->id,
            'title' => 'Lowongan Perusahaan Lain',
        ]);

        $response = $this->actingAs($user)
            ->getJson('/api/company/jobs')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonMissing(['id' => $otherJob->id]);

        $this->assertSame($closed->id, $response->json('data.0.id'));

        $this->actingAs($user)
            ->getJson('/api/company/jobs?status=draft')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $draft->id)
            ->assertJsonPath('data.0.status', 'draft')
            ->assertJsonPath('data.0.category.id', $category->id)
            ->assertJsonPath('data.0.company.id', $company->id);
    }

    public function test_daftar_dipaginasi_sepuluh_per_halaman_dan_terbaru_lebih_dulu(): void
    {
        [$user, $company] = $this->companyAccount();
        $category = Category::factory()->create();

        Carbon::setTestNow(Carbon::parse('2026-12-01 08:00:00', 'UTC'));

        $jobs = [];
        for ($i = 1; $i <= 12; $i++) {
            Carbon::setTestNow(Carbon::parse('2026-12-01 08:00:00', 'UTC')->addMinutes($i));
            $jobs[] = Job::factory()->create([
                'company_id' => $company->id,
                'category_id' => $category->id,
                'title' => "Lowongan {$i}",
            ]);
        }

        $firstPage = $this->actingAs($user)
            ->getJson('/api/company/jobs')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.current_page', 1);

        $this->assertSame($jobs[11]->id, $firstPage->json('data.0.id'));
        $this->assertSame($jobs[2]->id, $firstPage->json('data.9.id'));

        $secondPage = $this->actingAs($user)
            ->getJson('/api/company/jobs?page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.current_page', 2);

        $this->assertSame($jobs[1]->id, $secondPage->json('data.0.id'));
        $this->assertSame($jobs[0]->id, $secondPage->json('data.1.id'));
    }

    public function test_parameter_filter_tidak_valid_menghasilkan_422(): void
    {
        [$user] = $this->companyAccount();

        $this->actingAs($user)
            ->getJson('/api/company/jobs?status=arsip')
            ->assertStatus(422)
            ->assertJsonValidationErrors('status');

        $this->actingAs($user)
            ->getJson('/api/company/jobs?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_company_membuat_lowongan_selalu_berstatus_draft(): void
    {
        [$user, $company] = $this->companyAccount();
        $category = Category::factory()->create();

        $response = $this->actingAs($user)
            ->postJson('/api/company/jobs', $this->payload([
                'category_id' => $category->id,
                'status' => 'published',
                'company_id' => 999999,
            ]))
            ->assertCreated()
            ->assertJsonPath('data.title', 'Magang Backend Developer')
            ->assertJsonPath('data.status', 'draft')
            ->assertJsonPath('data.category.id', $category->id)
            ->assertJsonPath('data.company.id', $company->id)
            ->assertJsonPath('data.location', 'Bandung')
            ->assertJsonPath('data.quota', 2)
            ->assertJsonPath('data.duration_months', 6);

        $job = Job::findOrFail($response->json('data.id'));

        $this->assertSame($company->id, $job->company_id);
        $this->assertSame(JobStatus::Draft, $job->status);
    }

    public function test_field_opsional_boleh_kosong_saat_membuat_lowongan(): void
    {
        [$user] = $this->companyAccount();

        $response = $this->actingAs($user)
            ->postJson('/api/company/jobs', $this->payload([
                'requirements' => null,
                'quota' => null,
                'duration_months' => null,
            ]))
            ->assertCreated()
            ->assertJsonPath('data.requirements', null)
            ->assertJsonPath('data.quota', null)
            ->assertJsonPath('data.duration_months', null);

        $this->assertDatabaseHas('jobs', [
            'id' => $response->json('data.id'),
            'status' => 'draft',
            'requirements' => null,
            'quota' => null,
            'duration_months' => null,
        ]);
    }

    public function test_validasi_payload_lowongan_menghasilkan_422(): void
    {
        [$user] = $this->companyAccount();

        $this->actingAs($user)
            ->postJson('/api/company/jobs', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'description', 'category_id', 'location', 'deadline'])
            ->assertJsonMissingValidationErrors(['requirements', 'quota', 'duration_months']);

        $this->actingAs($user)
            ->postJson('/api/company/jobs', $this->payload([
                'title' => str_repeat('a', 256),
                'category_id' => 999999,
                'quota' => 0,
                'duration_months' => 0,
                'deadline' => '31-12-2026',
            ]))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'category_id', 'quota', 'duration_months', 'deadline']);
    }

    public function test_detail_dan_perubahan_hanya_untuk_lowongan_milik_sendiri(): void
    {
        [$user, $company] = $this->companyAccount();
        [$otherUser] = $this->companyAccount();
        $category = Category::factory()->create();
        $job = Job::factory()->published()->create([
            'company_id' => $company->id,
            'category_id' => $category->id,
            'title' => 'Judul Lama',
        ]);

        $this->actingAs($user)
            ->getJson("/api/company/jobs/{$job->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $job->id)
            ->assertJsonPath('data.title', 'Judul Lama')
            ->assertJsonPath('data.status', 'published')
            ->assertJsonPath('data.company.id', $company->id);

        $this->actingAs($otherUser)->getJson("/api/company/jobs/{$job->id}")->assertNotFound();
        $this->actingAs($otherUser)->putJson("/api/company/jobs/{$job->id}", $this->payload())->assertNotFound();
        $this->actingAs($otherUser)->deleteJson("/api/company/jobs/{$job->id}")->assertNotFound();
        $this->actingAs($otherUser)->postJson("/api/company/jobs/{$job->id}/publish")->assertNotFound();
        $this->actingAs($otherUser)->postJson("/api/company/jobs/{$job->id}/close")->assertNotFound();

        $newCategory = Category::factory()->create();

        $this->actingAs($user)
            ->putJson("/api/company/jobs/{$job->id}", $this->payload([
                'title' => 'Judul Baru',
                'category_id' => $newCategory->id,
                'location' => 'DKI Jakarta',
                'status' => 'closed',
                'company_id' => 999999,
            ]))
            ->assertOk()
            ->assertJsonPath('data.id', $job->id)
            ->assertJsonPath('data.title', 'Judul Baru')
            ->assertJsonPath('data.location', 'DKI Jakarta')
            ->assertJsonPath('data.status', 'published')
            ->assertJsonPath('data.category.id', $newCategory->id)
            ->assertJsonPath('data.company.id', $company->id);

        $this->assertDatabaseHas('jobs', [
            'id' => $job->id,
            'title' => 'Judul Baru',
            'category_id' => $newCategory->id,
            'status' => 'published',
            'company_id' => $company->id,
        ]);

        $this->actingAs($user)
            ->putJson("/api/company/jobs/{$job->id}", ['title' => ''])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'description', 'category_id', 'location', 'deadline']);
    }

    public function test_lowongan_tanpa_lamaran_dapat_dihapus(): void
    {
        [$user, $company] = $this->companyAccount();
        $job = Job::factory()->create(['company_id' => $company->id]);

        $this->actingAs($user)
            ->deleteJson("/api/company/jobs/{$job->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('jobs', ['id' => $job->id]);
    }

    public function test_lowongan_dengan_lamaran_tidak_dapat_dihapus_409(): void
    {
        [$user, $company] = $this->companyAccount();
        $job = Job::factory()->published()->create(['company_id' => $company->id]);
        Application::factory()->create([
            'job_id' => $job->id,
            'student_id' => StudentProfile::factory()->create()->id,
        ]);

        $this->actingAs($user)
            ->deleteJson("/api/company/jobs/{$job->id}")
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'Lowongan sudah memiliki lamaran dan tidak dapat dihapus. Tutup lowongan untuk menghentikan penerimaan lamaran.'
            );

        $this->assertDatabaseHas('jobs', ['id' => $job->id]);
    }

    public function test_publikasi_ditolak_403_untuk_perusahaan_belum_approved(): void
    {
        foreach ([CompanyStatus::Pending, CompanyStatus::Rejected] as $status) {
            [$user, $company] = $this->companyAccount($status);
            $job = Job::factory()->create(['company_id' => $company->id]);

            $this->actingAs($user)
                ->postJson("/api/company/jobs/{$job->id}/publish")
                ->assertForbidden()
                ->assertJsonPath(
                    'message',
                    'Hanya perusahaan berstatus Approved yang dapat mempublikasikan lowongan.'
                );

            $this->assertSame(JobStatus::Draft, $job->fresh()->status);
        }
    }

    public function test_publikasi_dan_penutupan_lowongan_sesuai_transisi(): void
    {
        [$user, $company] = $this->companyAccount();
        $job = Job::factory()->create([
            'company_id' => $company->id,
            'deadline' => now('Asia/Jakarta')->toDateString(),
        ]);

        $this->actingAs($user)
            ->postJson("/api/company/jobs/{$job->id}/close")
            ->assertStatus(409);

        $this->actingAs($user)
            ->postJson("/api/company/jobs/{$job->id}/publish")
            ->assertOk()
            ->assertJsonPath('data.status', 'published');

        $this->assertSame(JobStatus::Published, $job->fresh()->status);
        $this->getJson("/api/jobs/{$job->id}")->assertOk();

        $this->actingAs($user)
            ->postJson("/api/company/jobs/{$job->id}/publish")
            ->assertStatus(409);

        $this->actingAs($user)
            ->postJson("/api/company/jobs/{$job->id}/close")
            ->assertOk()
            ->assertJsonPath('data.status', 'closed');

        $this->assertSame(JobStatus::Closed, $job->fresh()->status);
        $this->getJson("/api/jobs/{$job->id}")->assertNotFound();

        $this->actingAs($user)
            ->postJson("/api/company/jobs/{$job->id}/close")
            ->assertStatus(409);

        $this->actingAs($user)
            ->postJson("/api/company/jobs/{$job->id}/publish")
            ->assertStatus(409);

        $this->assertSame(JobStatus::Closed, $job->fresh()->status);
    }

    public function test_publikasi_ditolak_409_bila_deadline_sudah_lewat_menurut_asia_jakarta(): void
    {
        // 15 Des 2026 18:30 UTC = 16 Des 2026 01:30 Asia/Jakarta.
        Carbon::setTestNow(Carbon::parse('2026-12-15 18:30:00', 'UTC'));

        [$user, $company] = $this->companyAccount();
        $expired = Job::factory()->create([
            'company_id' => $company->id,
            'deadline' => '2026-12-15',
        ]);
        $today = Job::factory()->create([
            'company_id' => $company->id,
            'deadline' => '2026-12-16',
        ]);

        $this->actingAs($user)
            ->postJson("/api/company/jobs/{$expired->id}/publish")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Lowongan tidak dapat dipublikasikan karena deadline telah lewat.');

        $this->assertSame(JobStatus::Draft, $expired->fresh()->status);

        $this->actingAs($user)
            ->postJson("/api/company/jobs/{$today->id}/publish")
            ->assertOk()
            ->assertJsonPath('data.status', 'published');
    }
}
