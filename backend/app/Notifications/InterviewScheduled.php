<?php

namespace App\Notifications;

use App\Models\Interview;
use Illuminate\Notifications\Notification;

/**
 * FR-20/FR-28: notifikasi database ke Student saat Company membuat jadwal
 * wawancara. Bila lamaran sebelumnya Shortlisted, notifikasi juga memberi tahu
 * perubahan status menjadi Interview.
 */
class InterviewScheduled extends Notification
{
    public function __construct(
        public Interview $interview,
        public bool $statusChanged = false
    ) {}

    /**
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * @return array<string, string>
     */
    public function toDatabase(object $notifiable): array
    {
        $this->interview->loadMissing(['application.job']);

        $jobTitle = $this->interview->application?->job?->title ?? 'lowongan';
        $schedule = $this->formattedSchedule();
        $location = $this->interview->location;

        $message = $this->statusChanged
            ? "Status lamaran Anda untuk posisi {$jobTitle} menjadi Interview dan wawancara dijadwalkan pada {$schedule} di {$location}."
            : "Wawancara untuk posisi {$jobTitle} dijadwalkan pada {$schedule} di {$location}.";

        return [
            'title' => 'Jadwal wawancara baru',
            'message' => $message,
            'action_url' => '/student/interviews',
        ];
    }

    private function formattedSchedule(): string
    {
        return $this->interview->scheduled_at
            ->copy()
            ->timezone('Asia/Jakarta')
            ->locale('id')
            ->translatedFormat('j F Y, H:i').' WIB';
    }
}
