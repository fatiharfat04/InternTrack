<?php

namespace App\Notifications;

use App\Models\Interview;
use Illuminate\Notifications\Notification;

/**
 * FR-20/FR-28: notifikasi database ke Student saat Company mengubah jadwal
 * wawancara pada lamaran berstatus Interview.
 */
class InterviewUpdated extends Notification
{
    public function __construct(public Interview $interview) {}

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

        return [
            'title' => 'Jadwal wawancara diperbarui',
            'message' => "Jadwal wawancara untuk posisi {$jobTitle} telah diperbarui menjadi {$schedule} di {$location}.",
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
