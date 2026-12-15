<?php

namespace App\Http\Resources;

use App\Models\Job;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk data lowongan publik (JOB-01, JOB-02). Hanya field yang tampil di
 * daftar/detail; ID internal perusahaan/pengguna tidak diekspos.
 *
 * @mixin Job
 */
class JobResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'title' => $this->title,
            'description' => $this->description,
            'requirements' => $this->requirements,
            'location' => $this->location,
            'quota' => $this->quota,
            'duration_months' => $this->duration_months,
            'deadline' => $this->deadline->toDateString(),
            'status' => $this->status->value,
            'category' => [
                'id' => $this->category?->id,
                'name' => $this->category?->name,
            ],
            'company' => [
                'id' => $this->company?->id,
                'name' => $this->company?->name,
            ],
        ];
    }
}
