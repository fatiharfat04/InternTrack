<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Enums\JobStatus;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminMonitoringTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', 'http://localhost');
    }

    private function jobAt(Job $job, string $createdAt): Job
    {
        $job->forceFill(['created_at' => Carbon::parse($createdAt, 'UTC')])->saveQuietly();

        return $job;
    }

    /**
     * @param  array<string, mixed>  $attributes
     */
    private function applicationFor(
        Job $job,
        string $studentName,
        array $attributes = []
    ): Application {
        $studentUser = User::factory()->student()->create(['name' => $studentName]);
        $student = StudentProfile::factory()->create(['user_id' => $studentUser->id]);

        return Application::factory()->create([
            'job_id' => $job->id,
            'student_id' => $student->id,
            ...$attributes,
        ]);
    }

    public function test_tamu_role_selain_admin_dan_akun_nonaktif_ditolak(): void
    {
        $admin = User::factory()->admin()->create();
        $job = Job::factory()->published()->create();
        $application = $this->applicationFor($job, 'Siti Aminah');

        $this->getJson('/api/admin/jobs')->assertUnauthorized();
        $this->getJson('/api/admin/applications')->assertUnauthorized();

        foreach ([User::factory()->student()->create(), User::factory()->company()->create()] as $user) {
            $this->actingAs($user)->getJson('/api/admin/jobs')->assertForbidden();
            $this->actingAs($user)->getJson('/api/admin/applications')->assertForbidden();
        }

        $inactiveAdmin = User::factory()->admin()->inactive()->create();

        $this->actingAs($inactiveAdmin)
            ->getJson('/api/admin/jobs')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi administrator.');
        $this->actingAs($inactiveAdmin)
            ->getJson('/api/admin/applications')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi administrator.');

        $this->actingAs($admin)
            ->getJson('/api/admin/applications')
            ->assertOk()
            ->assertJsonPath('data.0.id', $application->id);
    }

    public function test_pemantauan_lowongan_menampilkan_semua_status_dan_bentuk_resource(): void
    {
        $admin = User::factory()->admin()->create();
        $companyA = Company::factory()->approved()->create(['name' => 'PT Alfa']);
        $companyB = Company::factory()->create(['name' => 'PT Beta']);
        $category = Category::factory()->create(['name' => 'Desain', 'slug' => 'desain']);

        $old = Job::factory()->published()->create([
            'company_id' => $companyA->id,
            'category_id' => $category->id,
            'title' => 'Lowongan Lama',
            'location' => 'Bandung',
            'deadline' => '2026-12-31',
        ]);
        $this->jobAt($old, '2026-12-01 08:00:00');

        $mid = Job::factory()->closed()->create([
            'company_id' => $companyB->id,
            'category_id' => $category->id,
            'title' => 'Lowongan Tengah',
            'deadline' => '2027-01-15',
        ]);
        $this->jobAt($mid, '2026-12-02 08:00:00');

        $new = Job::factory()->create([
            'company_id' => $companyB->id,
            'category_id' => $category->id,
            'title' => 'Lowongan Baru',
            'status' => JobStatus::Draft,
            'deadline' => '2027-02-01',
        ]);
        $this->jobAt($new, '2026-12-03 08:00:00');

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/jobs')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('data.0.title', 'Lowongan Baru')
            ->assertJsonPath('data.0.status', 'draft')
            ->assertJsonPath('data.0.company.name', 'PT Beta')
            ->assertJsonPath('data.0.category.name', 'Desain')
            ->assertJsonPath('data.1.title', 'Lowongan Tengah')
            ->assertJsonPath('data.1.status', 'closed')
            ->assertJsonPath('data.2.title', 'Lowongan Lama')
            ->assertJsonPath('data.2.status', 'published')
            ->assertJsonPath('data.2.deadline', '2026-12-31')
            ->assertJsonPath('data.2.location', 'Bandung');

        $this->assertSame(
            [
                'id',
                'title',
                'description',
                'requirements',
                'location',
                'quota',
                'duration_months',
                'deadline',
                'status',
                'category',
                'company',
            ],
            array_keys($response->json('data.0'))
        );
        $this->assertSame(['id', 'name'], array_keys($response->json('data.0.category')));
        $this->assertSame(['id', 'name'], array_keys($response->json('data.0.company')));
    }

    public function test_pemantauan_lowongan_difilter_status_dan_perusahaan(): void
    {
        $admin = User::factory()->admin()->create();
        $companyA = Company::factory()->approved()->create(['name' => 'PT Alfa']);
        $companyB = Company::factory()->approved()->create(['name' => 'PT Beta']);

        $publishedA = Job::factory()->published()->create([
            'company_id' => $companyA->id,
            'title' => 'Terbit Alfa',
        ]);
        $draftA = Job::factory()->create([
            'company_id' => $companyA->id,
            'title' => 'Draft Alfa',
            'status' => JobStatus::Draft,
        ]);
        $publishedB = Job::factory()->published()->create([
            'company_id' => $companyB->id,
            'title' => 'Terbit Beta',
        ]);

        $this->actingAs($admin)
            ->getJson('/api/admin/jobs?status=published')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2);

        $this->actingAs($admin)
            ->getJson("/api/admin/jobs?company_id={$companyA->id}")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2);

        $combined = $this->actingAs($admin)
            ->getJson("/api/admin/jobs?status=published&company_id={$companyA->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $publishedA->id)
            ->assertJsonPath('meta.total', 1);

        $this->assertNotSame($publishedB->id, $combined->json('data.0.id'));
        $this->assertNotSame($draftA->id, $combined->json('data.0.id'));

        $this->actingAs($admin)
            ->getJson('/api/admin/jobs?status=closed')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.total', 0);

        $this->actingAs($admin)
            ->getJson('/api/admin/jobs?status=archived')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->actingAs($admin)
            ->getJson('/api/admin/jobs?company_id=99999')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['company_id']);

        $this->actingAs($admin)
            ->getJson('/api/admin/jobs?page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['page']);
    }

    public function test_pemantauan_lowongan_dipaginasi_sepuluh_per_halaman_dan_links_mempertahankan_filter(): void
    {
        $admin = User::factory()->admin()->create();
        $company = Company::factory()->approved()->create();
        $otherCompany = Company::factory()->approved()->create();

        Job::factory()->create([
            'company_id' => $otherCompany->id,
            'title' => 'Perusahaan Lain',
        ]);

        $base = Carbon::parse('2026-12-01 08:00:00', 'UTC');

        foreach (range(1, 11) as $index) {
            $job = Job::factory()->published()->create([
                'company_id' => $company->id,
                'title' => sprintf('Lowongan %02d', $index),
            ]);
            $job->forceFill(['created_at' => $base->copy()->addMinutes($index)])->saveQuietly();
        }

        $pageOne = $this->actingAs($admin)
            ->getJson("/api/admin/jobs?company_id={$company->id}")
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('data.0.title', 'Lowongan 11')
            ->assertJsonPath('meta.total', 11)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.from', 1)
            ->assertJsonPath('meta.to', 10);

        $this->assertStringContainsString("company_id={$company->id}", $pageOne->json('links.next'));
        $this->assertStringContainsString('page=2', $pageOne->json('links.next'));

        $this->actingAs($admin)
            ->getJson("/api/admin/jobs?company_id={$company->id}&page=2")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Lowongan 01')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.from', 11)
            ->assertJsonPath('meta.to', 11);
    }

    public function test_pemantauan_lamaran_menampilkan_semua_lamaran_tanpa_data_cv(): void
    {
        $admin = User::factory()->admin()->create();
        $companyA = Company::factory()->approved()->create(['name' => 'PT Alfa']);
        $companyB = Company::factory()->approved()->create(['name' => 'PT Beta']);
        $jobA = Job::factory()->published()->create([
            'company_id' => $companyA->id,
            'title' => 'Magang Desain',
        ]);
        $jobB = Job::factory()->published()->create([
            'company_id' => $companyB->id,
            'title' => 'Magang Data',
        ]);

        $old = $this->applicationFor($jobA, 'Siti Aminah', [
            'status' => ApplicationStatus::Submitted,
            'applied_at' => Carbon::parse('2026-12-01 08:00:00', 'UTC'),
            'cv_path' => 'cvs/rahasia-lama.pdf',
        ]);
        $mid = $this->applicationFor($jobB, 'Budi Santoso', [
            'status' => ApplicationStatus::Accepted,
            'applied_at' => Carbon::parse('2026-12-02 09:00:00', 'UTC'),
            'cv_path' => 'cvs/rahasia-tengah.pdf',
        ]);
        $new = $this->applicationFor($jobB, 'Siti Aminah', [
            'status' => ApplicationStatus::Rejected,
            'applied_at' => Carbon::parse('2026-12-03 10:00:00', 'UTC'),
            'cv_path' => 'cvs/rahasia-baru.pdf',
        ]);

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/applications')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('data.0.id', $new->id)
            ->assertJsonPath('data.0.status', 'rejected')
            ->assertJsonPath('data.0.applicant.name', 'Siti Aminah')
            ->assertJsonPath('data.0.job.id', $jobB->id)
            ->assertJsonPath('data.0.job.title', 'Magang Data')
            ->assertJsonPath('data.0.job.company.id', $companyB->id)
            ->assertJsonPath('data.0.job.company.name', 'PT Beta')
            ->assertJsonPath('data.1.id', $mid->id)
            ->assertJsonPath('data.1.applicant.name', 'Budi Santoso')
            ->assertJsonPath('data.2.id', $old->id)
            ->assertJsonPath('data.2.status', 'submitted')
            ->assertJsonPath('data.2.job.company.name', 'PT Alfa');

        $this->assertSame(
            ['id', 'status', 'applied_at', 'applicant', 'job'],
            array_keys($response->json('data.0'))
        );
        $this->assertSame(['name'], array_keys($response->json('data.0.applicant')));
        $this->assertSame(['id', 'title', 'company'], array_keys($response->json('data.0.job')));
        $this->assertSame(['id', 'name'], array_keys($response->json('data.0.job.company')));
        $this->assertStringStartsWith('2026-12-03T10:00:00', $response->json('data.0.applied_at'));

        $body = $response->getContent();
        $this->assertStringNotContainsString('cv_path', $body);
        $this->assertStringNotContainsString('rahasia-', $body);
    }

    public function test_pemantauan_lamaran_difilter_status_dan_lowongan(): void
    {
        $admin = User::factory()->admin()->create();
        $jobA = Job::factory()->published()->create(['title' => 'Magang Desain']);
        $jobB = Job::factory()->published()->create(['title' => 'Magang Data']);

        $acceptedA = $this->applicationFor($jobA, 'Siti Aminah', [
            'status' => ApplicationStatus::Accepted,
            'applied_at' => Carbon::parse('2026-12-01 08:00:00', 'UTC'),
        ]);
        $reviewingB = $this->applicationFor($jobB, 'Budi Santoso', [
            'status' => ApplicationStatus::Reviewing,
            'applied_at' => Carbon::parse('2026-12-02 08:00:00', 'UTC'),
        ]);
        $rejectedB = $this->applicationFor($jobB, 'Rina Kartika', [
            'status' => ApplicationStatus::Rejected,
            'applied_at' => Carbon::parse('2026-12-03 08:00:00', 'UTC'),
        ]);

        $this->actingAs($admin)
            ->getJson('/api/admin/applications?status=accepted')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $acceptedA->id);

        $this->actingAs($admin)
            ->getJson("/api/admin/applications?job_id={$jobB->id}")
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('data.0.id', $rejectedB->id)
            ->assertJsonPath('data.1.id', $reviewingB->id);

        $this->actingAs($admin)
            ->getJson("/api/admin/applications?status=rejected&job_id={$jobB->id}")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $rejectedB->id);

        $this->actingAs($admin)
            ->getJson('/api/admin/applications?status=withdrawn')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.total', 0);

        $this->actingAs($admin)
            ->getJson('/api/admin/applications?status=hired')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['status']);

        $this->actingAs($admin)
            ->getJson('/api/admin/applications?job_id=99999')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['job_id']);

        $this->actingAs($admin)
            ->getJson('/api/admin/applications?page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['page']);
    }

    public function test_pemantauan_lamaran_dipaginasi_sepuluh_per_halaman_dan_links_mempertahankan_filter(): void
    {
        $admin = User::factory()->admin()->create();
        $job = Job::factory()->published()->create(['title' => 'Magang Data']);
        $otherJob = Job::factory()->published()->create(['title' => 'Magang Lain']);
        $base = Carbon::parse('2026-12-01 08:00:00', 'UTC');

        $this->applicationFor($otherJob, 'Pelamar Lain', [
            'applied_at' => $base,
        ]);

        foreach (range(1, 11) as $index) {
            $this->applicationFor($job, sprintf('Pelamar %02d', $index), [
                'applied_at' => $base->copy()->addMinutes($index),
            ]);
        }

        $pageOne = $this->actingAs($admin)
            ->getJson("/api/admin/applications?job_id={$job->id}")
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('data.0.applicant.name', 'Pelamar 11')
            ->assertJsonPath('meta.total', 11)
            ->assertJsonPath('meta.last_page', 2);

        $this->assertStringContainsString("job_id={$job->id}", $pageOne->json('links.next'));
        $this->assertStringContainsString('page=2', $pageOne->json('links.next'));

        $this->actingAs($admin)
            ->getJson("/api/admin/applications?job_id={$job->id}&page=2")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.applicant.name', 'Pelamar 01')
            ->assertJsonPath('meta.current_page', 2);
    }

    public function test_pemantauan_hanya_baca_dan_admin_tetap_ditolak_mengakses_cv(): void
    {
        $admin = User::factory()->admin()->create();
        $job = Job::factory()->published()->create();
        $application = $this->applicationFor($job, 'Siti Aminah', [
            'cv_path' => 'cvs/rahasia.pdf',
        ]);

        $this->actingAs($admin)->postJson('/api/admin/jobs', ['title' => 'Baru'])->assertStatus(405);
        $this->actingAs($admin)->putJson("/api/admin/jobs/{$job->id}", ['title' => 'Ubah'])->assertNotFound();
        $this->actingAs($admin)->deleteJson("/api/admin/jobs/{$job->id}")->assertNotFound();

        $this->actingAs($admin)
            ->postJson('/api/admin/applications', ['status' => 'accepted'])
            ->assertStatus(405);
        $this->actingAs($admin)
            ->patchJson("/api/admin/applications/{$application->id}", ['status' => 'accepted'])
            ->assertNotFound();
        $this->actingAs($admin)
            ->deleteJson("/api/admin/applications/{$application->id}")
            ->assertNotFound();

        $this->actingAs($admin)
            ->getJson("/api/applications/{$application->id}/cv")
            ->assertForbidden()
            ->assertJsonPath('message', 'Admin tidak diizinkan mengakses berkas CV pelamar.');

        $this->assertDatabaseHas('jobs', ['id' => $job->id, 'title' => $job->title]);
        $this->assertDatabaseHas('applications', [
            'id' => $application->id,
            'status' => ApplicationStatus::Submitted->value,
        ]);
    }
}
