<?php

namespace App\Notifications;

use App\Models\Application;
use Illuminate\Notifications\Notification;

/**
 * FR-19/FR-28: notifikasi database ke Student saat Company mengubah status
 * seleksi lamarannya.
 */
class ApplicationStatusChanged extends Notification
{
    public function __construct(public Application $application) {}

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
        $this->application->loadMissing(['job.company']);

        $jobTitle = $this->application->job?->title ?? 'lowongan';
        $companyName = $this->application->job?->company?->name ?? 'perusahaan';
        $statusLabel = $this->application->status->label();

        return [
            'title' => 'Status lamaran diperbarui',
            'message' => "Status lamaran Anda untuk posisi {$jobTitle} di {$companyName} berubah menjadi {$statusLabel}.",
            'action_url' => "/student/applications/{$this->application->id}",
        ];
    }
}
