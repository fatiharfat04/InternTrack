<?php

namespace App\Console\Commands;

use App\Enums\JobStatus;
use App\Models\Job;
use Illuminate\Console\Command;

/**
 * D-04/K-10: menutup otomatis lowongan Published yang deadline-nya sudah
 * terlewati (sebelum tanggal hari ini di Asia/Jakarta).
 */
class CloseExpiredJobs extends Command
{
    /**
     * @var string
     */
    protected $signature = 'jobs:close-expired';

    /**
     * @var string
     */
    protected $description = 'Tutup otomatis lowongan Published yang telah melewati deadline (D-04)';

    public function handle(): int
    {
        $closedCount = Job::query()
            ->where('status', JobStatus::Published->value)
            ->whereDate('deadline', '<', now('Asia/Jakarta')->toDateString())
            ->update([
                'status' => JobStatus::Closed->value,
                'updated_at' => now(),
            ]);

        $this->info("{$closedCount} lowongan kedaluwarsa ditutup.");

        return self::SUCCESS;
    }
}
