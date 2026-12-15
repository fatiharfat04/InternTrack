<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class PublicJobTest extends TestCase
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
     */
    private function job(array $attributes = []): Job
    {
        return Job::factory()->published()->create(array_merge([
            'title' => 'Magang Backend Developer',
            'location' => 'Bandung',
            'deadline' => now('Asia/Jakarta')->addMonth()->toDateString(),
        ], $attributes));
    }

    public function test_daftar_lowongan_hanya_menampilkan_published_yang_belum_lewat_deadline(): void
    {
        $published = $this->job(['title' => 'Magang Aktif']);
        Job::factory()->create(['title' => 'Masih Draft']);
        $this->job(['title' => 'Sudah Ditutup', 'status' => 'closed']);
        Job::factory()->expired()->create(['title' => 'Kedaluwarsa']);

        $this->getJson('/api/jobs')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $published->id)
            ->assertJsonPath('data.0.title', 'Magang Aktif')
            ->assertJsonPath('meta.total', 1)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.current_page', 1);
    }

    public function test_daftar_lowongan_urut_terbaru_dan_berpaginasi_sepuluh_per_halaman(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-01 08:00:00', 'UTC'));

        $jobs = [];
        for ($i = 1; $i <= 12; $i++) {
            $jobs[] = $this->job(['title' => "Lowongan {$i}"]);
            Carbon::setTestNow(Carbon::parse('2026-12-01 08:00:00', 'UTC')->addMinutes($i));
        }

        $response = $this->getJson('/api/jobs')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.current_page', 1);

        $this->assertSame(12, $response->json('data.0.id'));
        $this->assertSame(3, $response->json('data.9.id'));

        $pageTwo = $this->getJson('/api/jobs?page=2')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.current_page', 2);

        $this->assertSame(2, $pageTwo->json('data.0.id'));
        $this->assertSame(1, $pageTwo->json('data.1.id'));
    }

    public function test_deadline_berlaku_sampai_23_59_asia_jakarta(): void
    {
        // 15 Des 2026 18:30 UTC = 16 Des 2026 01:30 Asia/Jakarta.
        Carbon::setTestNow(Carbon::parse('2026-12-15 18:30:00', 'UTC'));

        $expiredInJakarta = $this->job([
            'title' => 'Deadline 15 Des',
            'deadline' => '2026-12-15',
        ]);
        $stillOpen = $this->job([
            'title' => 'Deadline 16 Des',
            'deadline' => '2026-12-16',
        ]);

        $this->getJson('/api/jobs')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $stillOpen->id);

        $this->getJson("/api/jobs/{$expiredInJakarta->id}")->assertNotFound();
        $this->getJson("/api/jobs/{$stillOpen->id}")
            ->assertOk()
            ->assertJsonPath('data.deadline', '2026-12-16');
    }

    public function test_pencarian_q_mencari_judul_dan_nama_perusahaan(): void
    {
        $company = Company::factory()->approved()->create(['name' => 'PT Nusantara Digital']);
        $category = Category::factory()->create();

        $backend = $this->job([
            'company_id' => $company->id,
            'category_id' => $category->id,
            'title' => 'Magang Backend Engineer',
        ]);
        $design = $this->job([
            'company_id' => Company::factory()->approved()->create(['name' => 'Studio Kreatif'])->id,
            'category_id' => $category->id,
            'title' => 'Magang Desain Grafis',
        ]);

        $this->getJson('/api/jobs?q=backend')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $backend->id);

        $this->getJson('/api/jobs?q=Nusantara')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $backend->id);

        $this->getJson('/api/jobs?q=desain')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $design->id);

        $this->getJson('/api/jobs?q=tidak-ada-yang-cocok')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.total', 0);
    }

    public function test_filter_kategori_dan_lokasi(): void
    {
        $categoryA = Category::factory()->create(['name' => 'Teknologi Informasi']);
        $categoryB = Category::factory()->create(['name' => 'Desain']);

        $bandung = $this->job([
            'title' => 'Magang Web',
            'category_id' => $categoryA->id,
            'location' => 'Bandung',
        ]);
        $jakarta = $this->job([
            'title' => 'Magang UI/UX',
            'category_id' => $categoryB->id,
            'location' => 'DKI Jakarta',
        ]);

        $this->getJson("/api/jobs?category_id={$categoryA->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $bandung->id);

        $this->getJson('/api/jobs?location=jakarta')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $jakarta->id);

        $this->getJson("/api/jobs?category_id={$categoryA->id}&location=Bandung&q=web")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $bandung->id);

        $this->getJson('/api/jobs?location=Surabaya')
            ->assertOk()
            ->assertJsonCount(0, 'data');
    }

    public function test_parameter_tidak_valid_menghasilkan_422(): void
    {
        $this->getJson('/api/jobs?category_id=999999')
            ->assertStatus(422)
            ->assertJsonValidationErrors('category_id');

        $this->getJson('/api/jobs?category_id=abc')
            ->assertStatus(422)
            ->assertJsonValidationErrors('category_id');

        $this->getJson('/api/jobs?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');

        $this->getJson('/api/jobs?page=dua')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');

        $this->getJson('/api/jobs?q='.str_repeat('a', 101))
            ->assertStatus(422)
            ->assertJsonValidationErrors('q');

        $this->getJson('/api/jobs?location='.str_repeat('a', 101))
            ->assertStatus(422)
            ->assertJsonValidationErrors('location');
    }

    public function test_detail_lowongan_published_mengembalikan_field_sesuai_kebutuhan(): void
    {
        $company = Company::factory()->approved()->create(['name' => 'PT Maju Bersama']);
        $category = Category::factory()->create(['name' => 'Teknologi Informasi', 'slug' => 'teknologi-informasi']);
        $job = $this->job([
            'company_id' => $company->id,
            'category_id' => $category->id,
            'title' => 'Magang Full Stack Developer',
            'description' => "Membangun fitur aplikasi.\nBerkoordinasi dengan tim.",
            'requirements' => 'Menguasai JavaScript dan SQL.',
            'location' => 'DKI Jakarta',
            'quota' => 3,
            'duration_months' => 6,
            'deadline' => '2027-01-31',
        ]);

        $this->getJson("/api/jobs/{$job->id}")
            ->assertOk()
            ->assertJsonPath('data.id', $job->id)
            ->assertJsonPath('data.title', 'Magang Full Stack Developer')
            ->assertJsonPath('data.description', "Membangun fitur aplikasi.\nBerkoordinasi dengan tim.")
            ->assertJsonPath('data.requirements', 'Menguasai JavaScript dan SQL.')
            ->assertJsonPath('data.location', 'DKI Jakarta')
            ->assertJsonPath('data.quota', 3)
            ->assertJsonPath('data.duration_months', 6)
            ->assertJsonPath('data.deadline', '2027-01-31')
            ->assertJsonPath('data.status', 'published')
            ->assertJsonPath('data.company.id', $company->id)
            ->assertJsonPath('data.company.name', 'PT Maju Bersama')
            ->assertJsonPath('data.category.id', $category->id)
            ->assertJsonPath('data.category.name', 'Teknologi Informasi')
            ->assertJsonMissingPath('data.company.user')
            ->assertJsonMissingPath('data.cv_path');
    }

    public function test_detail_lowongan_draft_closed_kedaluwarsa_atau_tidak_ada_404(): void
    {
        $draft = Job::factory()->create();
        $closed = $this->job(['status' => 'closed']);
        $expired = Job::factory()->expired()->create();

        $this->getJson("/api/jobs/{$draft->id}")->assertNotFound();
        $this->getJson("/api/jobs/{$closed->id}")->assertNotFound();
        $this->getJson("/api/jobs/{$expired->id}")->assertNotFound();
        $this->getJson('/api/jobs/999999')->assertNotFound();
    }

    public function test_kategori_publik_tersedia_untuk_tamu_dan_terurut_nama(): void
    {
        Category::factory()->create(['name' => 'Keuangan', 'slug' => 'keuangan']);
        Category::factory()->create(['name' => 'Administrasi', 'slug' => 'administrasi']);
        Category::factory()->create(['name' => 'Pemasaran', 'slug' => 'pemasaran']);

        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.name', 'Administrasi')
            ->assertJsonPath('data.0.slug', 'administrasi')
            ->assertJsonPath('data.1.name', 'Keuangan')
            ->assertJsonPath('data.2.name', 'Pemasaran')
            ->assertJsonStructure(['data' => [['id', 'name', 'slug']]]);
    }
}
