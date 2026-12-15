<?php

namespace App\Http\Resources;

use App\Models\Application;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk data lamaran (APP-01, dan daftar/detail berikutnya). `cv_path` tidak
 * pernah diekspos; berkas CV hanya dapat diakses lewat endpoint unduhan (APP-05).
 *
 * @mixin Application
 */
class ApplicationResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $this->loadMissing(['job.category', 'job.company']);

        return [
            'id' => $this->id,
            'job' => new JobResource($this->job),
            'status' => $this->status->value,
            'applied_at' => $this->applied_at?->toISOString(),
        ];
    }
}
