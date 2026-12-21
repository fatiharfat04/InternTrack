<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ApplicationCvTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    private const PDF_CONTENT = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF";

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
        Storage::fake('local');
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

    private function applicationFor(Company $company, User $student, ?string $cvPath = 'cvs/berkas-rahasia.pdf'): Application
    {
        $job = Job::factory()->published()->create([
            'company_id' => $company->id,
            'category_id' => Category::factory()->create()->id,
        ]);

        return Application::factory()
            ->withStatus(ApplicationStatus::Submitted)
            ->create([
                'job_id' => $job->id,
                'student_id' => $student->studentProfile->id,
                'cv_path' => $cvPath,
            ]);
    }

    public function test_tamu_tidak_dapat_mengunduh_cv_401(): void
    {
        [, $company] = $this->companyAccount();
        $application = $this->applicationFor($company, $this->student());

        $this->getJson("/api/applications/{$application->id}/cv")->assertUnauthorized();
    }

    public function test_student_pemilik_dan_company_pemilik_dapat_mengunduh_cv_pdf(): void
    {
        [$companyUser, $company] = $this->companyAccount();
        $student = $this->student('Budi Santoso');
        $application = $this->applicationFor($company, $student);
        Storage::disk('local')->put($application->cv_path, self::PDF_CONTENT);

        foreach ([$student, $companyUser] as $user) {
            $response = $this->actingAs($user)->getJson("/api/applications/{$application->id}/cv");

            $response->assertOk()
                ->assertHeader('content-type', 'application/pdf');

            $this->assertStringContainsString(
                'CV-budi-santoso.pdf',
                (string) $response->headers->get('content-disposition')
            );
            $this->assertSame(self::PDF_CONTENT, $response->streamedContent());
        }

        $this->assertSame($application->cv_path, $application->refresh()->cv_path);
    }

    public function test_student_lain_dan_company_lain_ditolak_404(): void
    {
        [, $company] = $this->companyAccount();
        $owner = $this->student('Budi Santoso');
        $application = $this->applicationFor($company, $owner);
        Storage::disk('local')->put($application->cv_path, self::PDF_CONTENT);

        $otherStudent = $this->student('Siti Aminah');
        [$otherCompanyUser] = $this->companyAccount('PT Lain');
        $companyWithoutProfile = User::factory()->company()->create();

        foreach ([$otherStudent, $otherCompanyUser, $companyWithoutProfile] as $user) {
            $this->actingAs($user)
                ->getJson("/api/applications/{$application->id}/cv")
                ->assertNotFound();
        }

        $owner->refresh();
        $this->actingAs($owner)
            ->getJson('/api/applications/99999/cv')
            ->assertNotFound();
    }

    public function test_admin_ditolak_403_untuk_berkas_cv(): void
    {
        [, $company] = $this->companyAccount();
        $application = $this->applicationFor($company, $this->student());
        Storage::disk('local')->put($application->cv_path, self::PDF_CONTENT);

        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->getJson("/api/applications/{$application->id}/cv")
            ->assertForbidden()
            ->assertJsonPath('message', 'Admin tidak diizinkan mengakses berkas CV pelamar.');
    }

    public function test_berkas_cv_yang_tidak_ada_di_penyimpanan_404(): void
    {
        [$companyUser, $company] = $this->companyAccount();
        $student = $this->student();
        $application = $this->applicationFor($company, $student, 'cvs/tidak-ada.pdf');

        $this->actingAs($student)
            ->getJson("/api/applications/{$application->id}/cv")
            ->assertNotFound()
            ->assertJsonPath('message', 'Data atau halaman tidak ditemukan.');

        $this->actingAs($companyUser)
            ->getJson("/api/applications/{$application->id}/cv")
            ->assertNotFound();
    }
}
