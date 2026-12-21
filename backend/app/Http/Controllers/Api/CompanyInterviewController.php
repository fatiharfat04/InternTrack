<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CompanyInterview\SaveCompanyInterviewRequest;
use App\Http\Resources\InterviewResource;
use App\Models\Application;
use App\Models\Interview;
use App\Services\ApplicationService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;

/**
 * Penjadwalan wawancara oleh Company pemilik lowongan (FR-20; INT-02,
 * INT-03).
 */
class CompanyInterviewController extends Controller
{
    /**
     * INT-02: buat jadwal wawancara untuk lamaran Shortlisted atau Interview.
     * Lamaran Shortlisted otomatis berubah menjadi Interview.
     */
    public function store(
        SaveCompanyInterviewRequest $request,
        Application $application,
        ApplicationService $service
    ): JsonResponse {
        $this->authorizeOwnedApplication($request, $application);

        $interview = $service->scheduleInterview(
            $application,
            $request->validated(),
            $request->user()
        );

        return (new InterviewResource($interview))->response()->setStatusCode(201);
    }

    /**
     * INT-03: ubah jadwal wawancara selama lamaran berstatus Interview.
     */
    public function update(
        SaveCompanyInterviewRequest $request,
        Interview $interview,
        ApplicationService $service
    ): InterviewResource {
        $interview->loadMissing('application');

        $this->authorizeOwnedApplication($request, $interview->application);

        $updated = $service->updateInterview($interview, $request->validated());

        return new InterviewResource($updated);
    }

    /**
     * BR-07/D-03: lamaran pada lowongan perusahaan lain diperlakukan sebagai
     * tidak ditemukan.
     */
    private function authorizeOwnedApplication(Request $request, Application $application): void
    {
        abort_unless(
            Gate::forUser($request->user())->allows('viewAsCompany', $application),
            404
        );
    }
}
