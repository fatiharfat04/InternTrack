<?php

namespace App\Notifications;

use App\Models\Application;
use Illuminate\Notifications\Notification;

class ApplicationSubmitted extends Notification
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
     * Payload notifikasi dalam aplikasi (FR-28): title, message, action_url.
     *
     * @return array<string, string>
     */
    public function toDatabase(object $notifiable): array
    {
        $this->application->loadMissing(['job', 'student.user']);

        $studentName = $this->application->student?->user?->name ?? 'Student';
        $jobTitle = $this->application->job?->title ?? 'lowongan';

        return [
            'title' => 'Lamaran baru',
            'message' => "{$studentName} melamar posisi {$jobTitle}.",
            'action_url' => "/company/applicants/{$this->application->id}",
        ];
    }
}
