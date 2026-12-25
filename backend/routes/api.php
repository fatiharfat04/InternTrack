<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\Admin\CategoryController as AdminCategoryController;
use App\Http\Controllers\Api\Admin\CompanyVerificationController as AdminCompanyVerificationController;
use App\Http\Controllers\Api\Admin\MonitoringController as AdminMonitoringController;
use App\Http\Controllers\Api\Admin\StatisticsController as AdminStatisticsController;
use App\Http\Controllers\Api\Admin\UserController as AdminUserController;
use App\Http\Controllers\Api\ApplicationController;
use App\Http\Controllers\Api\ApplicationCvController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CategoryController;
use App\Http\Controllers\Api\CompanyApplicantController;
use App\Http\Controllers\Api\CompanyInterviewController;
use App\Http\Controllers\Api\CompanyJobController;
use App\Http\Controllers\Api\CompanyProfileController;
use App\Http\Controllers\Api\CompanyVerificationController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PublicJobController;
use App\Http\Controllers\Api\StudentApplicationController;
use App\Http\Controllers\Api\StudentInterviewController;
use App\Http\Controllers\Api\StudentProfileController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API InternTrack
|--------------------------------------------------------------------------
| Autentikasi memakai Sanctum stateful SPA (cookie sesi + CSRF), bukan token.
| Seluruh route privat: auth:sanctum, lalu middleware active (FR-21).
*/

Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// FR-07…FR-09 / UI-06, UI-07: lowongan & kategori publik (JOB-01, JOB-02, CAT-00).
Route::get('/jobs', [PublicJobController::class, 'index']);
Route::get('/jobs/{job}', [PublicJobController::class, 'show']);
Route::get('/categories', [CategoryController::class, 'index']);

Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/logout', [AuthController::class, 'logout']);
});

Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/user', [AuthController::class, 'user']);

    Route::patch('/account', [AccountController::class, 'update']);
    Route::put('/account/password', [AccountController::class, 'password']);

    // FR-18 / APP-05: unduhan CV privat untuk Student pemilik lamaran atau
    // Company pemilik lowongan; Admin ditolak 403 (NFR-23).
    Route::get('/applications/{application}/cv', [ApplicationCvController::class, 'show']);

    // FR-28 / UI-20: notifikasi dalam aplikasi milik pengguna (NTF-01, NTF-02).
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::patch('/notifications/{notification}/read', [NotificationController::class, 'markAsRead']);
});

// FR-06 / UI-05: profil pendidikan Student (EDU-01, EDU-02).
// FR-10 / UI-07: pengajuan lamaran Student (APP-01).
// FR-11–13, FR-27 / UI-08, UI-09: riwayat, detail, pembatalan lamaran, dan
// jadwal wawancara Student (APP-02…APP-04, INT-01).
Route::middleware(['auth:sanctum', 'active', 'role:student'])->group(function (): void {
    Route::get('/student/profile', [StudentProfileController::class, 'show']);
    Route::put('/student/profile', [StudentProfileController::class, 'update']);
    Route::post('/jobs/{job}/applications', [ApplicationController::class, 'store']);

    Route::get('/student/applications', [StudentApplicationController::class, 'index']);
    Route::get('/student/applications/{application}', [StudentApplicationController::class, 'show']);
    Route::post('/student/applications/{application}/withdraw', [StudentApplicationController::class, 'withdraw']);
    Route::get('/student/interviews', [StudentInterviewController::class, 'index']);
});

// FR-14 / UI-10: profil perusahaan dan pengajuan verifikasi (CMP-01, CMP-02, VER-01).
// FR-15–FR-16 / UI-11: manajemen lowongan milik Company (CJOB-01…CJOB-07).
// FR-17–FR-20 / UI-12, UI-13: pelamar, status seleksi, dan jadwal wawancara
// pada lowongan milik Company (APL-01, APL-02, STS-01, INT-02, INT-03).
Route::middleware(['auth:sanctum', 'active', 'role:company'])->group(function (): void {
    Route::get('/company/profile', [CompanyProfileController::class, 'show']);
    Route::put('/company/profile', [CompanyProfileController::class, 'update']);
    Route::post('/company/verification', [CompanyVerificationController::class, 'store']);

    Route::get('/company/jobs', [CompanyJobController::class, 'index']);
    Route::post('/company/jobs', [CompanyJobController::class, 'store']);
    Route::get('/company/jobs/{job}', [CompanyJobController::class, 'show']);
    Route::put('/company/jobs/{job}', [CompanyJobController::class, 'update']);
    Route::delete('/company/jobs/{job}', [CompanyJobController::class, 'destroy']);
    Route::post('/company/jobs/{job}/publish', [CompanyJobController::class, 'publish']);
    Route::post('/company/jobs/{job}/close', [CompanyJobController::class, 'close']);

    Route::get('/company/jobs/{job}/applications', [CompanyApplicantController::class, 'index']);
    Route::get('/company/applications/{application}', [CompanyApplicantController::class, 'show']);
    Route::patch('/company/applications/{application}/status', [CompanyApplicantController::class, 'updateStatus']);
    Route::post('/company/applications/{application}/interviews', [CompanyInterviewController::class, 'store']);
    Route::put('/company/interviews/{interview}', [CompanyInterviewController::class, 'update']);
});

// FR-21 / UI-14: manajemen pengguna oleh Admin (ADU-01…ADU-03).
// FR-22 / UI-15: verifikasi perusahaan oleh Admin (ADV-01, ADV-02).
// FR-23 / UI-16: manajemen kategori oleh Admin (CAT-01…CAT-04).
Route::middleware(['auth:sanctum', 'active', 'role:admin'])->prefix('admin')->group(function (): void {
    Route::get('/users', [AdminUserController::class, 'index']);
    Route::patch('/users/{user}', [AdminUserController::class, 'update']);
    Route::delete('/users/{user}', [AdminUserController::class, 'destroy']);

    Route::get('/companies', [AdminCompanyVerificationController::class, 'index']);
    Route::post('/companies/{company}/decision', [AdminCompanyVerificationController::class, 'decision']);

    Route::get('/categories', [AdminCategoryController::class, 'index']);
    Route::post('/categories', [AdminCategoryController::class, 'store']);
    Route::put('/categories/{category}', [AdminCategoryController::class, 'update']);
    Route::delete('/categories/{category}', [AdminCategoryController::class, 'destroy']);

    // FR-24, FR-26 / UI-17: pemantauan lowongan dan lamaran oleh Admin, hanya
    // baca dan tanpa data CV (MON-01, MON-02).
    Route::get('/jobs', [AdminMonitoringController::class, 'jobs']);
    Route::get('/applications', [AdminMonitoringController::class, 'applications']);

    // FR-25, FR-29 / UI-18: statistik platform dan ekspor PDF oleh Admin
    // (STA-01, STA-02).
    Route::get('/statistics', [AdminStatisticsController::class, 'show']);
    Route::get('/statistics/pdf', [AdminStatisticsController::class, 'pdf']);
});
