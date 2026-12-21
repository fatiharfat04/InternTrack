<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Application;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Unduhan berkas CV privat (APP-05, FR-18, NFR-23). Hanya Student pemilik
 * lamaran dan Company pemilik lowongan yang diizinkan; Admin ditolak 403.
 */
class ApplicationCvController extends Controller
{
    public function show(Request $request, Application $application): StreamedResponse
    {
        $user = $request->user();

        abort_if(
            $user->isAdmin(),
            403,
            'Admin tidak diizinkan mengakses berkas CV pelamar.'
        );

        $allowed = $user->isStudent()
            ? Gate::forUser($user)->allows('viewAsStudent', $application)
            : Gate::forUser($user)->allows('viewAsCompany', $application);

        abort_unless($allowed, 404);

        $disk = Storage::disk('local');

        abort_unless($disk->exists($application->cv_path), 404);

        $application->loadMissing('student.user');
        $studentName = $application->student?->user?->name ?? 'Pelamar';
        $slug = Str::slug($studentName);
        $filename = 'CV-'.($slug !== '' ? $slug : 'Pelamar').'.pdf';

        return $disk->download($application->cv_path, $filename, [
            'Content-Type' => 'application/pdf',
        ]);
    }
}
