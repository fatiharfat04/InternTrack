<?php

namespace App\Http\Resources;

use App\Models\Application;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk data lamaran untuk pemantauan Admin (MON-02, FR-26, K-05, K-13).
 * Sengaja terpisah dari ApplicationResource agar `cv_path` dan data berkas
 * CV tidak pernah ikut terkirim ke Admin (T-06, NFR-23).
 *
 * @mixin Application
 */
class AdminApplicationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $this->loadMissing(['student.user', 'job.company']);

        return [
            'id' => $this->id,
            'status' => $this->status->value,
            'applied_at' => $this->applied_at?->toISOString(),
            'applicant' => [
                'name' => $this->student?->user?->name,
            ],
            'job' => [
                'id' => $this->job?->id,
                'title' => $this->job?->title,
                'company' => [
                    'id' => $this->job?->company?->id,
                    'name' => $this->job?->company?->name,
                ],
            ],
        ];
    }
}
