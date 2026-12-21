<?php

namespace App\Services;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\User;
use App\Notifications\ApplicationWithdrawn;
use Illuminate\Support\Facades\DB;

/**
 * Logika transisi status lamaran yang memerlukan transaksi atomik dan
 * pencatatan riwayat (BR-09, T-04).
 */
class ApplicationService
{
    public const WITHDRAW_CONFLICT_MESSAGE = 'Lamaran tidak dapat dibatalkan karena sudah berstatus akhir.';

    /**
     * FR-27/APP-04: Student membatalkan lamaran miliknya yang belum berstatus
     * akhir. Status berubah menjadi Withdrawn, satu baris riwayat ditambahkan,
     * dan Company pemilik lowongan menerima notifikasi (O-04).
     */
    public function withdraw(Application $application, User $student): Application
    {
        return DB::transaction(function () use ($application, $student): Application {
            /** @var Application $locked */
            $locked = Application::query()
                ->whereKey($application->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $currentStatus = $locked->status;

            abort_if(
                $currentStatus->isFinal()
                    || ! $currentStatus->canTransitionTo(ApplicationStatus::Withdrawn),
                409,
                self::WITHDRAW_CONFLICT_MESSAGE
            );

            $now = now();

            $locked->update(['status' => ApplicationStatus::Withdrawn]);

            $locked->statusHistories()->create([
                'old_status' => $currentStatus,
                'new_status' => ApplicationStatus::Withdrawn,
                'changed_by' => $student->id,
                'changed_at' => $now,
                'note' => null,
            ]);

            $locked->loadMissing('job.company.user');
            $companyUser = $locked->job?->company?->user;

            if ($companyUser !== null) {
                $companyUser->notify(new ApplicationWithdrawn($locked));
            }

            return $locked;
        });
    }
}
