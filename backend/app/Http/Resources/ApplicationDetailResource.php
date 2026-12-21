<?php

namespace App\Http\Resources;

use App\Models\Application;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk data lamaran beserta timeline status untuk APP-03 (FR-12).
 * `cv_path` tetap tidak pernah diekspos.
 *
 * @mixin Application
 */
class ApplicationDetailResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            ...(new ApplicationResource($this->resource))->toArray($request),
            'histories' => ApplicationStatusHistoryResource::collection($this->statusHistories),
        ];
    }
}
