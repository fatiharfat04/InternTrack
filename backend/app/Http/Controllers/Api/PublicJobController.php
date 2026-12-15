<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Job\IndexJobRequest;
use App\Http\Resources\JobResource;
use App\Models\Job;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Lowongan publik (FR-07, FR-08, FR-09; JOB-01, JOB-02).
 */
class PublicJobController extends Controller
{
    /**
     * JOB-01: daftar lowongan Published yang deadline-nya belum lewat,
     * terbaru lebih dulu, 10 per halaman, dengan filter q/category_id/location.
     */
    public function index(IndexJobRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();

        $jobs = Job::query()
            ->openForApplications()
            ->with(['company:id,name', 'category:id,name'])
            ->when(filled($filters['q'] ?? null), function ($query) use ($filters): void {
                $keyword = trim((string) $filters['q']);

                if ($keyword === '') {
                    return;
                }

                $query->where(function ($inner) use ($keyword): void {
                    $inner->where('title', 'like', "%{$keyword}%")
                        ->orWhereHas('company', fn ($company) => $company->where('name', 'like', "%{$keyword}%"));
                });
            })
            ->when(filled($filters['category_id'] ?? null), fn ($query) => $query->where('category_id', (int) $filters['category_id']))
            ->when(filled($filters['location'] ?? null), function ($query) use ($filters): void {
                $location = trim((string) $filters['location']);

                if ($location !== '') {
                    $query->where('location', 'like', "%{$location}%");
                }
            })
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return JobResource::collection($jobs);
    }

    /**
     * JOB-02: detail lowongan Published yang belum lewat deadline; selain itu 404.
     */
    public function show(Job $job): JobResource
    {
        abort_unless($job->isOpenForApplications(), 404, 'Lowongan tidak ditemukan.');

        $job->loadMissing(['company:id,name', 'category:id,name']);

        return new JobResource($job);
    }
}
