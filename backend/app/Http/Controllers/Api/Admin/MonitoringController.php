<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminMonitoring\IndexAdminApplicationRequest;
use App\Http\Requests\AdminMonitoring\IndexAdminJobRequest;
use App\Http\Resources\AdminApplicationResource;
use App\Http\Resources\JobResource;
use App\Models\Application;
use App\Models\Job;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Pemantauan seluruh lowongan dan lamaran oleh Admin (FR-24, FR-26; MON-01,
 * MON-02). Hanya baca (A-04, K-05) dan tanpa akses CV (K-13, NFR-23).
 */
class MonitoringController extends Controller
{
    /**
     * MON-01: seluruh lowongan dari semua perusahaan tanpa memandang status,
     * terbaru lebih dulu, 10 per halaman, dengan filter status dan perusahaan.
     */
    public function jobs(IndexAdminJobRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();

        $jobs = Job::query()
            ->when(
                filled($filters['status'] ?? null),
                fn ($query) => $query->where('status', $filters['status'])
            )
            ->when(
                filled($filters['company_id'] ?? null),
                fn ($query) => $query->where('company_id', (int) $filters['company_id'])
            )
            ->with(['category:id,name', 'company:id,name'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return JobResource::collection($jobs);
    }

    /**
     * MON-02: seluruh lamaran lintas perusahaan, terbaru lebih dulu, 10 per
     * halaman, dengan filter status dan lowongan; tanpa data CV.
     */
    public function applications(IndexAdminApplicationRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();

        $applications = Application::query()
            ->when(
                filled($filters['status'] ?? null),
                fn ($query) => $query->where('status', $filters['status'])
            )
            ->when(
                filled($filters['job_id'] ?? null),
                fn ($query) => $query->where('job_id', (int) $filters['job_id'])
            )
            ->with(['student.user', 'job.company:id,name'])
            ->orderByDesc('applied_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return AdminApplicationResource::collection($applications);
    }
}
