<?php

namespace App\Services;

use App\Enums\ApplicationStatus;
use App\Models\Application;
use App\Models\Interview;
use App\Models\User;
use App\Notifications\ApplicationStatusChanged;
use App\Notifications\ApplicationWithdrawn;
use App\Notifications\InterviewScheduled;
use App\Notifications\InterviewUpdated;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Logika transisi status lamaran dan penjadwalan wawancara yang memerlukan
 * transaksi atomik serta pencatatan riwayat (BR-09, NFR-04).
 */
class ApplicationService
{
    public const WITHDRAW_CONFLICT_MESSAGE = 'Lamaran tidak dapat dibatalkan karena sudah berstatus akhir.';

    public const STATUS_CONFLICT_MESSAGE = 'Transisi status lamaran tidak diizinkan.';

    public const SCHEDULE_CONFLICT_MESSAGE = 'Jadwal wawancara hanya dapat dibuat untuk lamaran berstatus Shortlisted atau Interview.';

    public const UPDATE_INTERVIEW_CONFLICT_MESSAGE = 'Jadwal wawancara hanya dapat diubah selama lamaran berstatus Interview.';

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

    /**
     * FR-19/STS-01: Company pemilik lowongan mengubah status seleksi sesuai
     * matriks transisi Company (tanpa Withdrawn). Status, riwayat, dan
     * notifikasi Student dijalankan atomik.
     */
    public function updateStatusByCompany(
        Application $application,
        ApplicationStatus $newStatus,
        User $companyUser
    ): Application {
        return DB::transaction(function () use ($application, $newStatus, $companyUser): Application {
            /** @var Application $locked */
            $locked = Application::query()
                ->whereKey($application->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $currentStatus = $locked->status;
            $allowedTargets = array_map(
                fn (ApplicationStatus $status): string => $status->value,
                $currentStatus->companyTransitions()
            );

            abort_unless(
                in_array($newStatus->value, $allowedTargets, true),
                409,
                self::STATUS_CONFLICT_MESSAGE
            );

            $now = now();

            $locked->update(['status' => $newStatus]);

            $locked->statusHistories()->create([
                'old_status' => $currentStatus,
                'new_status' => $newStatus,
                'changed_by' => $companyUser->id,
                'changed_at' => $now,
                'note' => null,
            ]);

            $locked->loadMissing('student.user');
            $studentUser = $locked->student?->user;

            if ($studentUser !== null) {
                $studentUser->notify(new ApplicationStatusChanged($locked));
            }

            return $locked;
        });
    }

    /**
     * FR-20/INT-02: Company membuat jadwal wawancara untuk lamaran Shortlisted
     * atau Interview. Lamaran Shortlisted otomatis berubah menjadi Interview
     * dengan satu baris riwayat (K-08). Student menerima notifikasi.
     *
     * @param  array{scheduled_at: string, location: string, notes?: string|null}  $data
     */
    public function scheduleInterview(
        Application $application,
        array $data,
        User $companyUser
    ): Interview {
        return DB::transaction(function () use ($application, $data, $companyUser): Interview {
            /** @var Application $locked */
            $locked = Application::query()
                ->whereKey($application->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $currentStatus = $locked->status;

            abort_unless(
                in_array($currentStatus, [ApplicationStatus::Shortlisted, ApplicationStatus::Interview], true),
                409,
                self::SCHEDULE_CONFLICT_MESSAGE
            );

            $interview = $locked->interviews()->create([
                'scheduled_at' => Carbon::parse($data['scheduled_at'])->utc(),
                'location' => $data['location'],
                'notes' => $data['notes'] ?? null,
            ]);

            $statusChanged = false;

            if ($currentStatus === ApplicationStatus::Shortlisted) {
                $locked->update(['status' => ApplicationStatus::Interview]);

                $locked->statusHistories()->create([
                    'old_status' => ApplicationStatus::Shortlisted,
                    'new_status' => ApplicationStatus::Interview,
                    'changed_by' => $companyUser->id,
                    'changed_at' => now(),
                    'note' => null,
                ]);

                $statusChanged = true;
            }

            $locked->loadMissing('student.user');
            $studentUser = $locked->student?->user;

            if ($studentUser !== null) {
                $studentUser->notify(new InterviewScheduled($interview, $statusChanged));
            }

            return $interview->load(['application.job.category', 'application.job.company']);
        });
    }

    /**
     * FR-20/INT-03/O-02: Company mengubah jadwal wawancara selama lamaran
     * berstatus Interview. Student menerima notifikasi perubahan jadwal.
     *
     * @param  array{scheduled_at: string, location: string, notes?: string|null}  $data
     */
    public function updateInterview(Interview $interview, array $data): Interview
    {
        return DB::transaction(function () use ($interview, $data): Interview {
            /** @var Application $lockedApplication */
            $lockedApplication = Application::query()
                ->whereKey($interview->application_id)
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $lockedApplication->status === ApplicationStatus::Interview,
                409,
                self::UPDATE_INTERVIEW_CONFLICT_MESSAGE
            );

            /** @var Interview $lockedInterview */
            $lockedInterview = Interview::query()
                ->whereKey($interview->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            $lockedInterview->update([
                'scheduled_at' => Carbon::parse($data['scheduled_at'])->utc(),
                'location' => $data['location'],
                'notes' => $data['notes'] ?? null,
            ]);

            $lockedApplication->loadMissing('student.user');
            $studentUser = $lockedApplication->student?->user;

            if ($studentUser !== null) {
                $studentUser->notify(new InterviewUpdated($lockedInterview));
            }

            return $lockedInterview->load(['application.job.category', 'application.job.company']);
        });
    }
}
