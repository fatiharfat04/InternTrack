<?php

namespace App\Http\Controllers\Api\Admin;

use App\Enums\CompanyStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\AdminCompany\DecideCompanyVerificationRequest;
use App\Http\Requests\AdminCompany\IndexAdminCompanyRequest;
use App\Http\Resources\AdminCompanyResource;
use App\Models\Company;
use App\Notifications\CompanyVerificationDecided;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\DB;

/**
 * Verifikasi perusahaan oleh Admin (FR-22; ADV-01, ADV-02, UC-02).
 */
class CompanyVerificationController extends Controller
{
    private const OWNER_COLUMNS = 'user:id,name,email';

    /**
     * ADV-01: daftar perusahaan, pengajuan terbaru lebih dulu (yang belum
     * mengajukan di akhir), 10 per halaman, dengan filter status.
     */
    public function index(IndexAdminCompanyRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();

        $companies = Company::query()
            ->with(self::OWNER_COLUMNS)
            ->when(
                filled($filters['status'] ?? null),
                fn ($query) => $query->where('status', $filters['status'])
            )
            ->orderByRaw('submitted_at IS NULL')
            ->orderByDesc('submitted_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return AdminCompanyResource::collection($companies);
    }

    /**
     * ADV-02: tetapkan Approved atau Rejected. Hanya perusahaan berstatus
     * Pending yang telah mengajukan (submitted_at terisi) yang dapat
     * diputuskan; selain itu 409. Rejected wajib alasan (422).
     */
    public function decision(
        DecideCompanyVerificationRequest $request,
        Company $company
    ): AdminCompanyResource {
        abort_unless(
            $company->status === CompanyStatus::Pending && $company->submitted_at !== null,
            409,
            'Hanya perusahaan berstatus Pending yang telah mengajukan verifikasi yang dapat diputuskan.'
        );

        $validated = $request->validated();
        $decision = CompanyStatus::from($validated['status']);
        $reason = $decision === CompanyStatus::Rejected
            ? trim((string) $validated['rejection_reason'])
            : null;

        DB::transaction(function () use ($company, $decision, $reason): void {
            $company->update([
                'status' => $decision,
                'rejection_reason' => $reason,
            ]);

            $owner = $company->user()->first();

            if ($owner !== null) {
                $owner->notify(new CompanyVerificationDecided($company, $decision, $reason));
            }
        });

        return new AdminCompanyResource(
            $company->refresh()->load(self::OWNER_COLUMNS)
        );
    }
}
