<?php

namespace App\Http\Resources;

use App\Models\StudentProfile;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Profil pelamar untuk Company: nama akun ditambah profil pendidikan
 * (APL-02, FR-18).
 *
 * @mixin StudentProfile
 */
class ApplicantProfileResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $this->loadMissing(['user']);

        return [
            'name' => $this->user?->name,
            ...(new StudentProfileResource($this->resource))->toArray($request),
        ];
    }
}
