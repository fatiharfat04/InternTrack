<?php

namespace App\Http\Resources;

use App\Models\Application;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk data pelamar pada daftar pelamar sebuah lowongan (APL-01, FR-17).
 * `cv_path` dan data internal lain tidak diekspos.
 *
 * @mixin Application
 */
class ApplicantResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $this->loadMissing(['student.user']);

        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'applied_at' => $this->applied_at?->toISOString(),
            'applicant' => [
                'name' => $this->student?->user?->name,
                'education_level' => $this->student?->education_level?->value,
                'education_status' => $this->student?->education_status?->value,
                'institution' => $this->student?->institution,
                'major' => $this->student?->major,
            ],
        ];
    }
}
