<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StudentApplication\IndexStudentApplicationRequest;
use App\Http\Resources\ApplicationDetailResource;
use App\Http\Resources\ApplicationResource;
use App\Models\Application;
use App\Services\ApplicationService;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Facades\Gate;

/**
 * Riwayat, detail, dan pembatalan lamaran milik Student (FR-11, FR-12, FR-27;
 * APP-02, APP-03, APP-04).
 */
class StudentApplicationController extends Controller
{
    /**
     * APP-02: daftar lamaran milik Student yang login, terbaru lebih dulu,
     * 10 per halaman.
     */
    public function index(IndexStudentApplicationRequest $request): AnonymousResourceCollection
    {
        $applications = Application::query()
            ->whereHas(
                'student',
                fn ($query) => $query->where('user_id', $request->user()->id)
            )
            ->with(['job.category:id,name', 'job.company:id,name'])
            ->orderByDesc('applied_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return ApplicationResource::collection($applications);
    }

    /**
     * APP-03: detail lamaran milik Student beserta riwayat statusnya. Lamaran
     * Student lain atau ID yang tidak ada menghasilkan 404 (BR-08).
     */
    public function show(Request $request, Application $application): ApplicationDetailResource
    {
        $this->authorizeStudent($request, $application, 'viewAsStudent');

        $application->load([
            'job.category:id,name',
            'job.company:id,name',
            'statusHistories' => fn ($query) => $query->orderBy('changed_at')->orderBy('id'),
        ]);

        return new ApplicationDetailResource($application);
    }

    /**
     * APP-04: batalkan lamaran milik Student yang belum berstatus akhir
     * (FR-27, K-03). Perubahan status, riwayat, dan notifikasi Company
     * dijalankan atomik oleh ApplicationService.
     */
    public function withdraw(
        Request $request,
        Application $application,
        ApplicationService $service
    ): ApplicationResource {
        $this->authorizeStudent($request, $application, 'withdraw');

        $updated = $service->withdraw($application, $request->user());

        return new ApplicationResource($updated->load(['job.category:id,name', 'job.company:id,name']));
    }

    /**
     * BR-08/D-03: lamaran milik Student lain diperlakukan seperti tidak ada.
     */
    private function authorizeStudent(Request $request, Application $application, string $ability): void
    {
        abort_unless(
            Gate::forUser($request->user())->allows($ability, $application),
            404,
            'Lamaran tidak ditemukan.'
        );
    }
}
