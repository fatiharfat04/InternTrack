<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AuthController;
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
