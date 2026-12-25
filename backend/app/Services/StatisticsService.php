<?php

namespace App\Services;

use App\Enums\ApplicationStatus;
use App\Enums\CompanyStatus;
use App\Enums\JobStatus;
use App\Enums\UserRole;
use App\Models\Application;
use App\Models\Company;
use App\Models\Job;
use App\Models\User;

/**
 * Agregasi statistik platform untuk FR-25 (STA-01) dan FR-29 (STA-02).
 * Kedua endpoint memakai service yang sama sehingga angkanya selalu identik.
 */
class StatisticsService
{
    /**
     * @return array{
     *   users: array<string, int>,
     *   companies: array<string, int>,
     *   jobs: array<string, int>,
     *   applications: array<string, int>
     * }
     */
    public function platformStatistics(): array
    {
        return [
            'users' => $this->countBy(User::class, 'role', UserRole::values()),
            'companies' => $this->countBy(Company::class, 'status', CompanyStatus::values()),
            'jobs' => $this->countBy(Job::class, 'status', JobStatus::values()),
            'applications' => $this->countBy(
                Application::class,
                'status',
                ApplicationStatus::values()
            ),
        ];
    }

    /**
     * Hitung baris per nilai kolom dari satu query agregat. Semua nilai enum
     * selalu muncul dengan angka 0 bila belum ada barisnya.
     *
     * @param  class-string<User|Company|Job|Application>  $modelClass
     * @param  array<int, string>  $keys
     * @return array<string, int>
     */
    private function countBy(string $modelClass, string $column, array $keys): array
    {
        $counts = array_fill_keys($keys, 0);

        $rows = $modelClass::query()
            ->selectRaw("{$column} as status_value, COUNT(*) as total")
            ->groupBy($column)
            ->pluck('total', 'status_value');

        foreach ($rows as $value => $total) {
            if (array_key_exists((string) $value, $counts)) {
                $counts[(string) $value] = (int) $total;
            }
        }

        return $counts;
    }
}
