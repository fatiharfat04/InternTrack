<?php

namespace App\Notifications;

use App\Enums\CompanyStatus;
use App\Models\Company;
use Illuminate\Notifications\Notification;

/**
 * FR-22/FR-28: notifikasi database ke Company saat Admin menetapkan hasil
 * verifikasi perusahaan (Approved/Rejected).
 */
class CompanyVerificationDecided extends Notification
{
    public function __construct(
        public Company $company,
        public CompanyStatus $decision,
        public ?string $rejectionReason = null,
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
        if ($this->decision === CompanyStatus::Approved) {
            return [
                'title' => 'Verifikasi perusahaan disetujui',
                'message' => "Pengajuan verifikasi perusahaan {$this->company->name} telah disetujui. Anda dapat mulai mempublikasikan lowongan.",
                'action_url' => '/company/profile',
            ];
        }

        return [
            'title' => 'Verifikasi perusahaan ditolak',
            'message' => "Pengajuan verifikasi perusahaan {$this->company->name} ditolak. Alasan: {$this->rejectionReason}",
            'action_url' => '/company/profile',
        ];
    }
}
