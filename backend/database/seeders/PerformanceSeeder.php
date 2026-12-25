<?php

namespace Database\Seeders;

use App\Enums\ApplicationStatus;
use App\Enums\CompanyStatus;
use App\Enums\EducationLevel;
use App\Enums\EducationStatus;
use App\Enums\JobStatus;
use App\Enums\UserRole;
use Illuminate\Database\Seeder;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

/**
 * Dataset uji performa NFR-15…NFR-18: 1.000 lowongan dan 5.000 lamaran.
 *
 * Jalankan hanya pada basis data uji, bukan basis data pengembangan/produksi:
 * php artisan db:seed --class=PerformanceSeeder
 */
class PerformanceSeeder extends Seeder
{
    private const COMPANIES = 20;

    private const STUDENTS = 500;

    private const JOBS = 1000;

    private const APPLICATIONS = 5000;

    private const PASSWORD = 'Password#123';

    public function run(): void
    {
        if (DB::table('users')->where('email', 'like', 'perf-%@interntrack.test')->exists()) {
            $this->command?->warn('Data performa (perf-*@interntrack.test) sudah ada; seeder dilewati.');

            return;
        }

        $this->call(CategorySeeder::class);

        $categoryIds = DB::table('categories')->pluck('id')->all();
        $now = Carbon::now();

        $companyUserIds = $this->insertUsers('company', 'Perusahaan Uji', self::COMPANIES, $now);
        $studentUserIds = $this->insertUsers('student', 'Mahasiswa Uji', self::STUDENTS, $now);

        $companyIds = $this->insertCompanies($companyUserIds, $now);
        $this->insertStudentProfiles($studentUserIds, $now);
        $publishedJobIds = $this->insertJobs($companyIds, $categoryIds, $now);

        $studentIds = DB::table('student_profiles')
            ->whereIn('user_id', $studentUserIds)
            ->orderBy('id')
            ->pluck('id')
            ->all();

        $this->insertApplications($publishedJobIds, $studentIds, $now);
    }

    /**
     * @return list<int>
     */
    private function insertUsers(string $role, string $namePrefix, int $count, Carbon $now): array
    {
        $password = Hash::make(self::PASSWORD);
        $rows = [];

        for ($i = 1; $i <= $count; $i++) {
            $rows[] = [
                'name' => $namePrefix.' '.$i,
                'email' => sprintf('perf-%s-%03d@interntrack.test', $role, $i),
                'password' => $password,
                'role' => $role === 'company' ? UserRole::Company->value : UserRole::Student->value,
                'is_active' => true,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 50) as $chunk) {
            DB::table('users')->insert($chunk);
        }

        return DB::table('users')
            ->where('email', 'like', "perf-{$role}-%@interntrack.test")
            ->orderBy('id')
            ->pluck('id')
            ->all();
    }

    /**
     * @param  list<int>  $userIds
     * @return list<int>
     */
    private function insertCompanies(array $userIds, Carbon $now): array
    {
        $rows = [];

        foreach ($userIds as $index => $userId) {
            $rows[] = [
                'user_id' => $userId,
                'name' => 'PT Perusahaan Uji '.($index + 1),
                'description' => 'Perusahaan mitra dataset uji performa.',
                'address' => 'Jakarta',
                'website' => 'https://perusahaan-uji-'.($index + 1).'.example.test',
                'status' => CompanyStatus::Approved->value,
                'submitted_at' => $now,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 50) as $chunk) {
            DB::table('companies')->insert($chunk);
        }

        return DB::table('companies')
            ->where('name', 'like', 'PT Perusahaan Uji %')
            ->orderBy('id')
            ->pluck('id')
            ->all();
    }

    /**
     * @param  list<int>  $userIds
     */
    private function insertStudentProfiles(array $userIds, Carbon $now): void
    {
        $rows = [];

        foreach ($userIds as $index => $userId) {
            $rows[] = [
                'user_id' => $userId,
                'education_level' => EducationLevel::Sarjana->value,
                'education_status' => EducationStatus::Studying->value,
                'institution' => 'Universitas Uji '.($index + 1),
                'major' => 'Teknik Informatika',
                'student_number' => sprintf('PERF%06d', $index + 1),
                'current_term' => 6,
                'graduation_year' => null,
                'grade_average' => 3.50,
                'phone' => '081234567890',
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 50) as $chunk) {
            DB::table('student_profiles')->insert($chunk);
        }
    }

    /**
     * @param  list<int>  $companyIds
     * @param  list<int>  $categoryIds
     * @return list<int> ID lowongan berstatus Published.
     */
    private function insertJobs(array $companyIds, array $categoryIds, Carbon $now): array
    {
        $locations = ['DKI Jakarta', 'Bandung', 'Surabaya', 'Yogyakarta', 'Remote'];
        $deadline = $now->copy()->addDays(30)->toDateString();
        $rows = [];

        for ($i = 0; $i < self::JOBS; $i++) {
            $bucket = $i % 100;
            $status = $bucket < 70
                ? JobStatus::Published->value
                : ($bucket < 85 ? JobStatus::Draft->value : JobStatus::Closed->value);

            $rows[] = [
                'company_id' => $companyIds[$i % count($companyIds)],
                'category_id' => $categoryIds[$i % count($categoryIds)],
                'title' => 'Lowongan Uji '.($i + 1),
                'description' => 'Deskripsi lowongan dataset uji performa nomor '.($i + 1).'.',
                'requirements' => 'Mahasiswa aktif, mampu bekerja dalam tim.',
                'location' => $locations[$i % count($locations)],
                'quota' => 3,
                'duration_months' => 6,
                'deadline' => $deadline,
                'status' => $status,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 50) as $chunk) {
            DB::table('jobs')->insert($chunk);
        }

        return DB::table('jobs')
            ->where('title', 'like', 'Lowongan Uji %')
            ->where('status', JobStatus::Published->value)
            ->orderBy('id')
            ->pluck('id')
            ->all();
    }

    /**
     * @param  list<int>  $jobIds
     * @param  list<int>  $studentIds
     */
    private function insertApplications(array $jobIds, array $studentIds, Carbon $now): void
    {
        $statuses = array_column(ApplicationStatus::cases(), 'value');
        $studentCount = count($studentIds);
        $jobCount = count($jobIds);
        $rows = [];

        for ($i = 0; $i < self::APPLICATIONS; $i++) {
            $jobId = $jobIds[intdiv($i, 8) % $jobCount];
            $studentId = $studentIds[($i * 7) % $studentCount];
            $appliedAt = $now->copy()->subDays($i % 30);

            $rows[] = [
                'job_id' => $jobId,
                'student_id' => $studentId,
                'cv_path' => 'cvs/perf-'.$jobId.'-'.$studentId.'.pdf',
                'status' => $statuses[$i % count($statuses)],
                'applied_at' => $appliedAt,
                'created_at' => $now,
                'updated_at' => $now,
            ];
        }

        foreach (array_chunk($rows, 100) as $chunk) {
            DB::table('applications')->insert($chunk);
        }
    }
}
