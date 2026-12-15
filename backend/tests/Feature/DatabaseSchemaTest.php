<?php

namespace Tests\Feature;

use App\Enums\ApplicationStatus;
use App\Enums\CompanyStatus;
use App\Enums\EducationLevel;
use App\Enums\EducationStatus;
use App\Enums\JobStatus;
use App\Enums\UserRole;
use App\Models\Application;
use App\Models\ApplicationStatusHistory;
use App\Models\Company;
use App\Models\Interview;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Database\QueryException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class DatabaseSchemaTest extends TestCase
{
    use RefreshDatabase;

    public function test_default_status_sesuai_srs(): void
    {
        $company = Company::factory()->create();
        $job = Job::factory()->create(['company_id' => $company->id]);
        $application = Application::factory()->create(['job_id' => $job->id]);

        $this->assertSame(CompanyStatus::Pending, $company->status);
        $this->assertSame(JobStatus::Draft, $job->status);
        $this->assertSame(ApplicationStatus::Submitted, $application->status);
    }

    public function test_relasi_user_student_dan_company(): void
    {
        $studentUser = User::factory()->create();
        $profile = StudentProfile::factory()->create(['user_id' => $studentUser->id]);

        $companyUser = User::factory()->company()->create();
        $company = Company::factory()->create(['user_id' => $companyUser->id]);

        $this->assertSame(UserRole::Student, $studentUser->role);
        $this->assertTrue($studentUser->isStudent());
        $this->assertTrue($profile->user->is($studentUser));
        $this->assertTrue($studentUser->studentProfile->is($profile));

        $this->assertSame(UserRole::Company, $companyUser->role);
        $this->assertTrue($companyUser->isCompany());
        $this->assertTrue($company->user->is($companyUser));
        $this->assertTrue($companyUser->company->is($company));
    }

    public function test_br_05_satu_lamaran_per_lowongan_dan_student(): void
    {
        $profile = StudentProfile::factory()->create();
        $job = Job::factory()->published()->create();

        Application::factory()->create([
            'job_id' => $job->id,
            'student_id' => $profile->id,
        ]);

        $this->expectException(QueryException::class);

        Application::factory()->create([
            'job_id' => $job->id,
            'student_id' => $profile->id,
        ]);
    }

    public function test_profil_student_terhapus_saat_user_dihapus(): void
    {
        $profile = StudentProfile::factory()->create();
        $userId = $profile->user_id;

        User::findOrFail($userId)->delete();

        $this->assertDatabaseMissing('student_profiles', ['id' => $profile->id]);
    }

    public function test_profil_student_dengan_lamaran_tidak_dapat_dihapus(): void
    {
        $application = Application::factory()->create();

        $this->expectException(QueryException::class);

        $application->student->delete();
    }

    public function test_lowongan_dengan_lamaran_tidak_dapat_dihapus(): void
    {
        $application = Application::factory()->create();

        $this->expectException(QueryException::class);

        $application->job->delete();
    }

    public function test_kategori_yang_dipakai_lowongan_tidak_dapat_dihapus(): void
    {
        $job = Job::factory()->create();

        $this->expectException(QueryException::class);

        $job->category->delete();
    }

    public function test_riwayat_status_terhapus_saat_lamaran_dihapus(): void
    {
        $application = Application::factory()->create();
        $history = ApplicationStatusHistory::factory()->create(['application_id' => $application->id]);

        $application->delete();

        $this->assertDatabaseMissing('application_status_histories', ['id' => $history->id]);
    }

    public function test_wawancara_terhapus_saat_lamaran_dihapus(): void
    {
        $interview = Interview::factory()->create();

        $interview->application->delete();

        $this->assertDatabaseMissing('interviews', ['id' => $interview->id]);
    }

    public function test_notifikasi_polymorphic_tersimpan_dengan_uuid(): void
    {
        $user = User::factory()->create();

        $notification = $user->notifications()->create([
            'id' => (string) Str::uuid(),
            'type' => 'App\\Notifications\\ContohNotifikasi',
            'data' => ['title' => 'Halo', 'message' => 'Pesan', 'action_url' => '/student'],
            'read_at' => null,
        ]);

        $this->assertDatabaseHas('notifications', [
            'id' => $notification->id,
            'notifiable_id' => $user->id,
            'notifiable_type' => User::class,
        ]);
        $this->assertSame('Halo', $notification->fresh()->data['title']);
        $this->assertNull($notification->fresh()->read_at);
    }

    public function test_br_11_kelengkapan_profil_tanpa_telepon(): void
    {
        $complete = StudentProfile::factory()->make([
            'education_level' => EducationLevel::Sma,
            'education_status' => EducationStatus::Studying,
            'institution' => 'SMA Negeri 1 Jakarta',
            'major' => 'IPA',
            'current_term' => 11,
            'graduation_year' => null,
            'phone' => null,
        ]);
        $this->assertTrue($complete->isComplete());

        $withoutTerm = StudentProfile::factory()->make([
            'education_level' => EducationLevel::Sma,
            'education_status' => EducationStatus::Studying,
            'institution' => 'SMA Negeri 1 Jakarta',
            'major' => 'IPA',
            'current_term' => null,
            'graduation_year' => null,
            'phone' => '08123456789',
        ]);
        $this->assertFalse($withoutTerm->isComplete());

        $graduated = StudentProfile::factory()->make([
            'education_level' => EducationLevel::Sarjana,
            'education_status' => EducationStatus::Graduated,
            'institution' => 'Universitas Indonesia',
            'major' => 'Ilmu Komputer',
            'current_term' => null,
            'graduation_year' => 2025,
        ]);
        $this->assertTrue($graduated->isComplete());
    }

    public function test_jumlah_tabel_domain_sesuai_srs(): void
    {
        $expected = [
            'users',
            'student_profiles',
            'companies',
            'categories',
            'jobs',
            'applications',
            'application_status_histories',
            'interviews',
            'notifications',
        ];

        foreach ($expected as $table) {
            $this->assertTrue(DB::getSchemaBuilder()->hasTable($table), "Tabel $table tidak ditemukan");
        }
    }
}
