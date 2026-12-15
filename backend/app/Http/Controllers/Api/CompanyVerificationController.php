<?php

namespace App\Http\Controllers\Api;

use App\Enums\CompanyStatus;
use App\Enums\UserRole;
use App\Http\Controllers\Controller;
use App\Http\Resources\CompanyResource;
use App\Models\Company;
use App\Models\User;
use App\Notifications\CompanyVerificationSubmitted;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Notification;
use Illuminate\Validation\ValidationException;

class CompanyVerificationController extends Controller
{
    /**
     * VER-01: ajukan verifikasi perusahaan (FR-14, K-01, K-02).
     *
     * Status tetap Pending sampai Admin memutuskan; pengajuan ulang perusahaan
     * Rejected mengembalikan status ke Pending dan mengosongkan alasan lama.
     */
    public function store(Request $request): CompanyResource
    {
        $company = $request->user()->company()->first();

        abort_if($company === null, 404, 'Profil perusahaan tidak ditemukan.');

        if ($company->status === CompanyStatus::Approved) {
            abort(409, 'Perusahaan sudah terverifikasi (Approved).');
        }

        if ($company->status === CompanyStatus::Pending && $company->submitted_at !== null) {
            abort(409, 'Pengajuan verifikasi sedang menunggu peninjauan Admin.');
        }

        $missing = $this->missingProfileFields($company);

        if ($missing !== []) {
            throw ValidationException::withMessages($missing);
        }

        DB::transaction(function () use ($company): void {
            $company->update([
                'status' => CompanyStatus::Pending,
                'submitted_at' => now(),
                'rejection_reason' => null,
            ]);

            $admins = User::where('role', UserRole::Admin->value)->get();

            if ($admins->isNotEmpty()) {
                Notification::send($admins, new CompanyVerificationSubmitted($company));
            }
        });

        return new CompanyResource($company->refresh());
    }

    /**
     * Kolom wajib pengajuan verifikasi (UC-02 precondition): nama, deskripsi,
     * alamat. Situs web opsional.
     *
     * @return array<string, string>
     */
    private function missingProfileFields(Company $company): array
    {
        $missing = [];

        if (blank($company->name)) {
            $missing['name'] = 'Nama perusahaan wajib diisi.';
        }

        if (blank($company->description)) {
            $missing['description'] = 'Deskripsi perusahaan wajib diisi.';
        }

        if (blank($company->address)) {
            $missing['address'] = 'Alamat perusahaan wajib diisi.';
        }

        return $missing;
    }
}
