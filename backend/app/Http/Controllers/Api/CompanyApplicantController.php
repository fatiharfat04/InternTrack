<?php

namespace App\Http\Controllers\Api;

use App\Enums\ApplicationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\CompanyApplicant\IndexCompanyApplicantRequest;
use App\Http\Requests\CompanyApplicant\UpdateApplicationStatusRequest;
use App\Http\Resources\ApplicantResource;
use App\Http\Resources\ApplicationResource;
use App\Http\Resources\CompanyApplicationDetailResource;
use App\Models\Application;
use App\Models\Job;
use App\Services\ApplicationService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

/**
 * Manajemen pelamar pada lowongan milik Company (FR-17–FR-19; APL-01,
 * APL-02, STS-01).
 */
class CompanyApplicantController extends Controller
{
    /**
     * APL-01: daftar pelamar pada lowongan milik Company, terbaru lebih dulu,
     * 10 per halaman, dengan filter status lamaran.
     */
    public function index(IndexCompanyApplicantRequest $request, Job $job): AnonymousResourceCollection
    {
        $this->authorizeOwnedJob($request, $job);

        $filters = $request->validated();

        $applications = $job->applications()
            ->with(['student.user'])
            ->when(
                filled($filters['status'] ?? null),
                fn ($query) => $query->where('status', $filters['status'])
            )
            ->orderByDesc('applied_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return ApplicantResource::collection($applications);
    }

    /**
     * APL-02: detail pelamar pada lowongan milik Company, lengkap dengan
     * profil pendidikan, riwayat status, dan jadwal wawancara yang sudah ada.
     */
    public function show(Request $request, Application $application): CompanyApplicationDetailResource
    {
        $this->authorizeOwnedApplication($request, $application);

        $application->load([
            'job.category:id,name',
            'job.company:id,name',
            'student.user',
            'statusHistories' => fn ($query) => $query->orderBy('changed_at')->orderBy('id'),
            'interviews' => fn ($query) => $query->orderBy('scheduled_at')->orderBy('id'),
        ]);

        return new CompanyApplicationDetailResource($application);
    }

    /**
     * STS-01: Company pemilik lowongan mengubah status seleksi sesuai matriks
     * transisi. Status, riwayat, dan notifikasi Student dijalankan atomik.
     */
    public function updateStatus(
        UpdateApplicationStatusRequest $request,
        Application $application,
        ApplicationService $service
    ): ApplicationResource {
        $this->authorizeOwnedApplication($request, $application);

        $updated = $service->updateStatusByCompany(
            $application,
            ApplicationStatus::from($request->validated('status')),
            $request->user()
        );

        return new ApplicationResource($updated->load(['job.category:id,name', 'job.company:id,name']));
    }

    /**
     * BR-06/BR-07/D-03: lowongan milik perusahaan lain diperlakukan sebagai
     * tidak ditemukan.
     */
    private function authorizeOwnedJob(Request $request, Job $job): void
    {
        abort_unless(
            Gate::forUser($request->user())->allows('manage', $job),
            404
        );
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
