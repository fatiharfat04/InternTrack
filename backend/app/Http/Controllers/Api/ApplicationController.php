<?php

namespace App\Http\Controllers\Api;

use App\Enums\ApplicationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\Application\StoreApplicationRequest;
use App\Http\Resources\ApplicationResource;
use App\Models\Application;
use App\Models\Job;
use App\Notifications\ApplicationSubmitted;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Throwable;

/**
 * Pengajuan lamaran Student (FR-10; APP-01).
 */
class ApplicationController extends Controller
{
    /**
     * APP-01: kirim lamaran dengan CV PDF ≤ 2 MB.
     *
     * Pemeriksaan BR-03/04 (lowongan Published & belum deadline) → 409,
     * BR-05 (satu lamaran per lowongan per Student) → 409,
     * BR-11 (profil pendidikan lengkap) → 409.
     */
    public function store(StoreApplicationRequest $request, Job $job): JsonResponse
    {
        $user = $request->user();
        $profile = $user->studentProfile()->first();

        abort_if($profile === null, 404, 'Profil pendidikan tidak ditemukan.');

        if (! $job->isOpenForApplications()) {
            abort(409, 'Lowongan tidak tersedia untuk lamaran karena belum dipublikasikan atau deadline telah lewat.');
        }

        $alreadyApplied = Application::query()
            ->where('job_id', $job->id)
            ->where('student_id', $profile->id)
            ->exists();

        if ($alreadyApplied) {
            abort(409, 'Anda sudah pernah melamar lowongan ini.');
        }

        if (! $profile->isComplete()) {
            abort(409, 'Profil pendidikan belum lengkap. Lengkapi profil pendidikan sebelum melamar.');
        }

        $filename = Str::uuid()->toString().'.pdf';
        $cvPath = Storage::disk('local')->putFileAs('cvs', $request->file('cv'), $filename);

        if ($cvPath === false) {
            abort(500, 'Berkas CV gagal disimpan. Silakan coba lagi.');
        }

        try {
            $application = DB::transaction(function () use ($job, $profile, $cvPath, $user): Application {
                $now = now();

                $application = Application::create([
                    'job_id' => $job->id,
                    'student_id' => $profile->id,
                    'cv_path' => $cvPath,
                    'status' => ApplicationStatus::Submitted,
                    'applied_at' => $now,
                ]);

                $application->statusHistories()->create([
                    'old_status' => null,
                    'new_status' => ApplicationStatus::Submitted,
                    'changed_by' => $user->id,
                    'changed_at' => $now,
                    'note' => null,
                ]);

                $job->loadMissing('company.user');

                if ($job->company?->user !== null) {
                    $job->company->user->notify(new ApplicationSubmitted($application));
                }

                return $application;
            });
        } catch (UniqueConstraintViolationException) {
            Storage::disk('local')->delete($cvPath);

            abort(409, 'Anda sudah pernah melamar lowongan ini.');
        } catch (Throwable $exception) {
            Storage::disk('local')->delete($cvPath);

            throw $exception;
        }

        return (new ApplicationResource($application->load(['job.company:id,name', 'job.category:id,name'])))
            ->response()
            ->setStatusCode(201);
    }
}
