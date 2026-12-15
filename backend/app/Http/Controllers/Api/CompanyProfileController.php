<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\CompanyProfile\UpdateCompanyProfileRequest;
use App\Http\Resources\CompanyResource;
use App\Models\Company;
use App\Models\User;
use Illuminate\Http\Request;

class CompanyProfileController extends Controller
{
    /**
     * CMP-01: profil perusahaan milik Company yang sedang login (FR-14).
     */
    public function show(Request $request): CompanyResource
    {
        return new CompanyResource($this->companyFor($request->user()));
    }

    /**
     * CMP-02: perbarui profil perusahaan. Perubahan setelah Approved diizinkan
     * tanpa verifikasi ulang (O-06); status tidak diubah dari endpoint ini.
     */
    public function update(UpdateCompanyProfileRequest $request): CompanyResource
    {
        $company = $this->companyFor($request->user());
        $company->update($request->validated());

        return new CompanyResource($company->refresh());
    }

    private function companyFor(User $user): Company
    {
        return $user->company()->first() ?? $user->company()->create([
            'name' => $user->name,
        ]);
    }
}
