<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Enums\CompanyStatus;
use App\Enums\JobStatus;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use App\Services\StatisticsService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminStatisticsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', 'http://localhost');
    }

    private function studentWithProfile(bool $active = true): User
    {
        $student = User::factory()->student()->create(['is_active' => $active]);

        StudentProfile::factory()->create(['user_id' => $student->id]);

        return $student;
    }

    /**
     * Data campuran untuk menguji STA-01/STA-02: 9 Student (1 nonaktif),
     * 4 Company, 2 Admin; 4 perusahaan; 4 lowongan; 9 lamaran.
     */
    private function seedMixedData(User $admin): void
    {
        User::factory()->admin()->create();

        $studentProfiles = collect(range(1, 9))
            ->map(fn (int $index): StudentProfile => $this->studentWithProfile($index !== 9)->studentProfile);

        $companyUsers = User::factory()->company()->count(4)->create();
        $companies = $companyUsers->values()->map(fn (User $user, int $index): Company => Company::factory()->create([
            'user_id' => $user->id,
            'status' => match ($index) {
                0, 1 => CompanyStatus::Approved,
                2 => CompanyStatus::Pending,
                default => CompanyStatus::Rejected,
            },
        ]));

        $category = Category::factory()->create();

        $jobs = collect([
            JobStatus::Published,
            JobStatus::Published,
            JobStatus::Draft,
            JobStatus::Closed,
        ])->map(fn (JobStatus $status): Job => Job::factory()->create([
            'company_id' => $companies[0]->id,
            'category_id' => $category->id,
            'status' => $status,
        ]));

        collect([
            ApplicationStatus::Submitted,
            ApplicationStatus::Submitted,
            ApplicationStatus::Reviewing,
            ApplicationStatus::Shortlisted,
            ApplicationStatus::Interview,
            ApplicationStatus::Accepted,
            ApplicationStatus::Rejected,
            ApplicationStatus::Rejected,
            ApplicationStatus::Withdrawn,
        ])->each(function (ApplicationStatus $status, int $index) use ($jobs, $studentProfiles): void {
            Application::factory()->create([
                'job_id' => $jobs[$index % $jobs->count()]->id,
                'student_id' => $studentProfiles[$index]->id,
                'status' => $status,
            ]);
        });
    }

    public function test_tamu_role_selain_admin_dan_akun_nonaktif_ditolak(): void
    {
        $admin = User::factory()->admin()->create();

        $this->getJson('/api/admin/statistics')->assertUnauthorized();
        $this->get('/api/admin/statistics/pdf')->assertUnauthorized();

        foreach ([User::factory()->student()->create(), User::factory()->company()->create()] as $user) {
            $this->actingAs($user)->getJson('/api/admin/statistics')->assertForbidden();
            $this->actingAs($user)->get('/api/admin/statistics/pdf')->assertForbidden();
        }

        $inactiveAdmin = User::factory()->admin()->inactive()->create();

        $this->actingAs($inactiveAdmin)
            ->getJson('/api/admin/statistics')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi administrator.');
        $this->actingAs($inactiveAdmin)
            ->get('/api/admin/statistics/pdf')
            ->assertUnauthorized();

        $this->actingAs($admin)->getJson('/api/admin/statistics')->assertOk();
    }

    public function test_sta_01_mengembalikan_seluruh_kunci_status_dengan_angka_nol_saat_kosong(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/statistics')
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    'users' => ['student' => 0, 'company' => 0, 'admin' => 1],
                    'companies' => ['pending' => 0, 'approved' => 0, 'rejected' => 0],
                    'jobs' => ['draft' => 0, 'published' => 0, 'closed' => 0],
                    'applications' => [
                        'submitted' => 0,
                        'reviewing' => 0,
                        'shortlisted' => 0,
                        'interview' => 0,
                        'accepted' => 0,
                        'rejected' => 0,
                        'withdrawn' => 0,
                    ],
                ],
            ]);

        $this->assertSame(
            ['users', 'companies', 'jobs', 'applications'],
            array_keys($response->json('data'))
        );
    }

    public function test_sta_01_menghitung_data_sesuai_basis_data(): void
    {
        $admin = User::factory()->admin()->create();
        $this->seedMixedData($admin);

        $this->actingAs($admin)
            ->getJson('/api/admin/statistics')
            ->assertOk()
            ->assertExactJson([
                'data' => [
                    'users' => ['student' => 9, 'company' => 4, 'admin' => 2],
                    'companies' => ['pending' => 1, 'approved' => 2, 'rejected' => 1],
                    'jobs' => ['draft' => 1, 'published' => 2, 'closed' => 1],
                    'applications' => [
                        'submitted' => 2,
                        'reviewing' => 1,
                        'shortlisted' => 1,
                        'interview' => 1,
                        'accepted' => 1,
                        'rejected' => 2,
                        'withdrawn' => 1,
                    ],
                ],
            ]);
    }

    public function test_sta_01_tidak_memuat_data_pribadi_atau_cv(): void
    {
        $admin = User::factory()->admin()->create(['name' => 'Admin Rahasia', 'email' => 'rahasia@example.test']);
        $this->seedMixedData($admin);

        $body = $this->actingAs($admin)
            ->getJson('/api/admin/statistics')
            ->assertOk()
            ->getContent();

        $this->assertStringNotContainsString('Admin Rahasia', $body);
        $this->assertStringNotContainsString('rahasia@example.test', $body);
        $this->assertStringNotContainsString('cv_path', $body);
        $this->assertStringNotContainsString('@example', $body);
    }

    public function test_sta_02_mengekspor_pdf_untuk_admin(): void
    {
        $admin = User::factory()->admin()->create();
        $this->seedMixedData($admin);

        $response = $this->actingAs($admin)->get('/api/admin/statistics/pdf');

        $response->assertOk();
        $this->assertStringContainsString(
            'application/pdf',
            (string) $response->headers->get('content-type')
        );
        $this->assertStringContainsString(
            'attachment',
            (string) $response->headers->get('content-disposition')
        );
        $this->assertMatchesRegularExpression(
            '/laporan-statistik-interntrack-\d{8}-\d{6}\.pdf/',
            (string) $response->headers->get('content-disposition')
        );

        $this->assertStringStartsWith('%PDF-', $response->streamedContent());
    }

    public function test_tampilan_pdf_memakai_angka_yang_sama_dengan_sta_01(): void
    {
        $admin = User::factory()->admin()->create();
        $this->seedMixedData($admin);

        $statistics = app(StatisticsService::class)->platformStatistics();

        $html = view('pdf.statistics', [
            'statistics' => $statistics,
            'generatedAt' => Carbon::parse('2026-12-23 15:30', 'Asia/Jakarta'),
        ])->render();

        $this->assertStringContainsString('Laporan Statistik Platform Manajemen Magang &amp; Rekrutmen', $html);
        $this->assertStringContainsString('Dibuat: 23-12-2026 15:30 WIB', $html);
        $this->assertStringContainsString('1. Pengguna Berdasarkan Peran', $html);
        $this->assertStringContainsString('2. Perusahaan Berdasarkan Status Verifikasi', $html);
        $this->assertStringContainsString('3. Lowongan Berdasarkan Status', $html);
        $this->assertStringContainsString('4. Lamaran Berdasarkan Status', $html);

        foreach (['Total Pengguna', 'Total Perusahaan', 'Total Lowongan', 'Total Lamaran'] as $label) {
            $this->assertStringContainsString($label, $html);
        }

        // 9 Student, 4 Company, 2 Admin; 4 perusahaan; 4 lowongan; 9 lamaran.
        $this->assertSame(9, array_sum($statistics['applications']));
        $this->assertStringContainsString('>9<', preg_replace('/\s+/', '', $html) ?? '');
        $this->assertStringNotContainsString('Admin Rahasia', $html);
        $this->assertStringNotContainsString('cv_path', $html);
    }

    public function test_statistik_dan_pdf_hanya_menerima_get(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)->postJson('/api/admin/statistics')->assertStatus(405);
        $this->actingAs($admin)->putJson('/api/admin/statistics')->assertStatus(405);
        $this->actingAs($admin)->deleteJson('/api/admin/statistics')->assertStatus(405);
        $this->actingAs($admin)->postJson('/api/admin/statistics/pdf')->assertStatus(405);
    }
}
