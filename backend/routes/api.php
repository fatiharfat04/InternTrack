<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\CompanyProfileController;
use App\Http\Controllers\Api\CompanyVerificationController;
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

Route::middleware('auth:sanctum')->group(function (): void {
    Route::post('/logout', [AuthController::class, 'logout']);
});

Route::middleware(['auth:sanctum', 'active'])->group(function (): void {
    Route::get('/user', [AuthController::class, 'user']);

    Route::patch('/account', [AccountController::class, 'update']);
    Route::put('/account/password', [AccountController::class, 'password']);
});

// FR-06 / UI-05: profil pendidikan Student (EDU-01, EDU-02).
Route::middleware(['auth:sanctum', 'active', 'role:student'])->group(function (): void {
    Route::get('/student/profile', [StudentProfileController::class, 'show']);
    Route::put('/student/profile', [StudentProfileController::class, 'update']);
});

// FR-14 / UI-10: profil perusahaan dan pengajuan verifikasi (CMP-01, CMP-02, VER-01).
Route::middleware(['auth:sanctum', 'active', 'role:company'])->group(function (): void {
    Route::get('/company/profile', [CompanyProfileController::class, 'show']);
    Route::put('/company/profile', [CompanyProfileController::class, 'update']);
    Route::post('/company/verification', [CompanyVerificationController::class, 'store']);
});
