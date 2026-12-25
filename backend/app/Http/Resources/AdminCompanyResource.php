<?php

namespace App\Http\Resources;

use App\Models\Company;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Company
 */
class AdminCompanyResource extends JsonResource
{
    /**
     * Bentuk data perusahaan untuk verifikasi Admin (ADV-01, ADV-02).
     * Menyertakan akun pemilik tanpa data sensitif.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'description' => $this->description,
            'address' => $this->address,
            'website' => $this->website,
            'status' => $this->status->value,
            'rejection_reason' => $this->rejection_reason,
            'submitted_at' => $this->submitted_at?->toISOString(),
            'is_profile_complete' => $this->isProfileComplete(),
            'created_at' => $this->created_at?->toISOString(),
            'user' => [
                'id' => $this->user?->id,
                'name' => $this->user?->name,
                'email' => $this->user?->email,
            ],
        ];
    }
}
