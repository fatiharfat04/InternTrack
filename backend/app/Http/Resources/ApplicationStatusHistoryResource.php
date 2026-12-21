<?php

namespace App\Http\Resources;

use App\Models\ApplicationStatusHistory;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Satu baris riwayat perubahan status lamaran (FR-12, BR-09, D-08).
 *
 * @mixin ApplicationStatusHistory
 */
class ApplicationStatusHistoryResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'old_status' => $this->old_status?->value,
            'new_status' => $this->new_status->value,
            'changed_at' => $this->changed_at?->toISOString(),
            'note' => $this->note,
        ];
    }
}
