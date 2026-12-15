<?php

namespace Tests\Unit;

use App\Enums\ApplicationStatus;
use PHPUnit\Framework\TestCase;

class ApplicationStatusTest extends TestCase
{
    public function test_semua_transisi_sah_pada_tabel_35_diizinkan(): void
    {
        $valid = [
            [ApplicationStatus::Submitted, ApplicationStatus::Reviewing],
            [ApplicationStatus::Submitted, ApplicationStatus::Rejected],
            [ApplicationStatus::Submitted, ApplicationStatus::Withdrawn],
            [ApplicationStatus::Reviewing, ApplicationStatus::Shortlisted],
            [ApplicationStatus::Reviewing, ApplicationStatus::Rejected],
            [ApplicationStatus::Reviewing, ApplicationStatus::Withdrawn],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Interview],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Rejected],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Withdrawn],
            [ApplicationStatus::Interview, ApplicationStatus::Accepted],
            [ApplicationStatus::Interview, ApplicationStatus::Rejected],
            [ApplicationStatus::Interview, ApplicationStatus::Withdrawn],
        ];

        foreach ($valid as [$from, $to]) {
            $this->assertTrue($from->canTransitionTo($to), "$from->value -> $to->value seharusnya sah");
        }
    }

    public function test_transisi_di_luar_matriks_ditolak(): void
    {
        $invalid = [
            [ApplicationStatus::Submitted, ApplicationStatus::Shortlisted],
            [ApplicationStatus::Submitted, ApplicationStatus::Accepted],
            [ApplicationStatus::Reviewing, ApplicationStatus::Interview],
            [ApplicationStatus::Shortlisted, ApplicationStatus::Accepted],
            [ApplicationStatus::Interview, ApplicationStatus::Shortlisted],
            [ApplicationStatus::Rejected, ApplicationStatus::Reviewing],
            [ApplicationStatus::Accepted, ApplicationStatus::Rejected],
            [ApplicationStatus::Withdrawn, ApplicationStatus::Submitted],
        ];

        foreach ($invalid as [$from, $to]) {
            $this->assertFalse($from->canTransitionTo($to), "$from->value -> $to->value seharusnya ditolak");
        }
    }

    public function test_status_akhir_terkunci(): void
    {
        foreach ([ApplicationStatus::Accepted, ApplicationStatus::Rejected, ApplicationStatus::Withdrawn] as $status) {
            $this->assertTrue($status->isFinal());
            $this->assertSame([], $status->allowedTransitions());
        }
    }

    public function test_company_tidak_dapat_melakukan_transisi_withdrawn(): void
    {
        foreach (ApplicationStatus::cases() as $status) {
            foreach ($status->companyTransitions() as $target) {
                $this->assertNotSame(ApplicationStatus::Withdrawn, $target);
            }
        }
    }
}
