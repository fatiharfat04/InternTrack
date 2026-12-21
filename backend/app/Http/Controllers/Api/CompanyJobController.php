<?php

namespace App\Http\Controllers\Api;

use App\Enums\JobStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\CompanyJob\IndexCompanyJobRequest;
use App\Http\Requests\CompanyJob\SaveCompanyJobRequest;
use App\Http\Resources\JobResource;
use App\Models\Company;
use App\Models\Job;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;
use Symfony\Component\HttpFoundation\Response;

/**
 * Manajemen lowongan milik Company (FR-15, FR-16; CJOB-01…CJOB-07).
 */
class CompanyJobController extends Controller
{
    /**
     * CJOB-01: daftar lowongan milik Company, terbaru lebih dulu, 10 per
     * halaman, dengan filter status.
     */
    public function index(IndexCompanyJobRequest $request): AnonymousResourceCollection
    {
        $company = $this->companyFor($request);
        $filters = $request->validated();

        $jobs = Job::query()
            ->where('company_id', $company->id)
            ->when(
                filled($filters['status'] ?? null),
                fn ($query) => $query->where('status', $filters['status'])
            )
            ->with(['category:id,name', 'company:id,name'])
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return JobResource::collection($jobs);
    }

    /**
     * CJOB-02: buat lowongan baru; status selalu Draft (K-10).
     */
    public function store(SaveCompanyJobRequest $request): JsonResponse
    {
        $company = $this->companyFor($request);

        $job = Job::create([
            ...$request->validated(),
            'company_id' => $company->id,
            'status' => JobStatus::Draft,
        ]);

        return $this->toResource($job)->response()->setStatusCode(201);
    }

    /**
     * CJOB-03: detail lowongan milik Company; lowongan perusahaan lain 404.
     */
    public function show(Request $request, Job $job): JobResource
    {
        $this->authorizeOwnedJob($request, $job);

        return $this->toResource($job);
    }

    /**
     * CJOB-04: perbarui lowongan milik Company tanpa mengubah status.
     */
    public function update(SaveCompanyJobRequest $request, Job $job): JobResource
    {
        $this->authorizeOwnedJob($request, $job);

        $job->update($request->validated());

        return $this->toResource($job->refresh());
    }

    /**
     * CJOB-05: hapus lowongan milik Company hanya bila belum ada lamaran
     * (K-09). Bila sudah ada lamaran, Company diarahkan menutup lowongan.
     */
    public function destroy(Request $request, Job $job): Response
    {
        $this->authorizeOwnedJob($request, $job);

        abort_if(
            $job->applications()->exists(),
            409,
            'Lowongan sudah memiliki lamaran dan tidak dapat dihapus. Tutup lowongan untuk menghentikan penerimaan lamaran.'
        );

        $job->delete();

        return response()->noContent();
    }

    /**
     * CJOB-06: publikasikan lowongan Draft. Perusahaan harus Approved (BR-02)
     * dan deadline belum lewat (K-10).
     */
    public function publish(Request $request, Job $job): JobResource
    {
        $this->authorizeOwnedJob($request, $job);
        $company = $this->companyFor($request);

        abort_unless(
            $company->isApproved(),
            403,
            'Hanya perusahaan berstatus Approved yang dapat mempublikasikan lowongan.'
        );

        abort_unless(
            $job->status === JobStatus::Draft,
            409,
            'Hanya lowongan berstatus Draft yang dapat dipublikasikan.'
        );

        abort_if(
            $job->isDeadlinePassed(),
            409,
            'Lowongan tidak dapat dipublikasikan karena deadline telah lewat.'
        );

        $job->update(['status' => JobStatus::Published]);

        return $this->toResource($job->refresh());
    }

    /**
     * CJOB-07: tutup lowongan Published; lowongan Closed tidak dapat dibuka
     * kembali (O-07).
     */
    public function close(Request $request, Job $job): JobResource
    {
        $this->authorizeOwnedJob($request, $job);

        abort_unless(
            $job->status === JobStatus::Published,
            409,
            'Hanya lowongan berstatus Published yang dapat ditutup.'
        );

        $job->update(['status' => JobStatus::Closed]);

        return $this->toResource($job->refresh());
    }

    private function companyFor(Request $request): Company
    {
        $company = $request->user()?->company()->first();

        abort_if($company === null, 404, 'Data perusahaan tidak ditemukan.');

        return $company;
    }

    /**
     * BR-06/D-03: lowongan milik perusahaan lain diperlakukan seperti tidak ada.
     */
    private function authorizeOwnedJob(Request $request, Job $job): void
    {
        abort_unless(
            Gate::forUser($request->user())->allows('manage', $job),
            404,
            'Lowongan tidak ditemukan.'
        );
    }

    private function toResource(Job $job): JobResource
    {
        return new JobResource($job->load(['category:id,name', 'company:id,name']));
    }
}
