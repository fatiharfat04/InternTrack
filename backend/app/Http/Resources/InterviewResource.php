<?php

namespace App\Http\Resources;

use App\Models\Interview;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk data jadwal wawancara beserta konteks lamaran/lowongannya (INT-01).
 *
 * @mixin Interview
 */
class InterviewResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'scheduled_at' => $this->scheduled_at?->toISOString(),
            'location' => $this->location,
            'notes' => $this->notes,
            'application' => new ApplicationResource($this->application),
        ];
    }
}
