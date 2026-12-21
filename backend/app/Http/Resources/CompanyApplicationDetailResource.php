<?php

namespace App\Http\Resources;

use App\Models\Application;
use App\Models\Interview;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Bentuk data detail pelamar untuk Company: Application + profil pendidikan
 * + riwayat status + jadwal wawancara (APL-02, FR-18, UI-13).
 * `cv_path` tetap tidak pernah diekspos.
 *
 * @mixin Application
 */
class CompanyApplicationDetailResource extends JsonResource
{
    /**
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $interviews = $this->interviews->map(function (Interview $interview) {
            $interview->setRelation('application', $this->resource);

            return $interview;
        });

        return [
            ...(new ApplicationResource($this->resource))->toArray($request),
            'profile' => new ApplicantProfileResource($this->student),
            'histories' => ApplicationStatusHistoryResource::collection($this->statusHistories),
            'interviews' => InterviewResource::collection($interviews),
        ];
    }
}
