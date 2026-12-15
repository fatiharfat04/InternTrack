<?php

namespace App\Notifications;

use App\Models\Company;
use Illuminate\Notifications\Notification;

class CompanyVerificationSubmitted extends Notification
{
    public function __construct(public Company $company) {}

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
        return [
            'title' => 'Pengajuan verifikasi perusahaan',
            'message' => "Perusahaan {$this->company->name} mengajukan verifikasi dan menunggu peninjauan.",
            'action_url' => '/admin/companies',
        ];
    }
}
