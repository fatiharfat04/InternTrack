<?php

namespace App\Http\Resources;

use App\Models\Category;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin Category
 */
class AdminCategoryResource extends JsonResource
{
    /**
     * Bentuk data kategori untuk manajemen Admin (CAT-01…CAT-03).
     * jobs_count diisi lewat withCount/loadCount oleh controller.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'name' => $this->name,
            'slug' => $this->slug,
            'jobs_count' => (int) $this->jobs_count,
        ];
    }
}
