<?php

namespace App\Http\Resources;

use App\Models\StudentProfile;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * @mixin StudentProfile
 */
class StudentProfileResource extends JsonResource
{
    /**
     * Bentuk data profil pendidikan (EDU-01/EDU-02). Kode enum dikirim apa
     * adanya; label Indonesia dipetakan di frontend.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        return [
            'education_level' => $this->education_level?->value,
            'education_status' => $this->education_status?->value,
            'institution' => $this->institution,
            'major' => $this->major,
            'student_number' => $this->student_number,
            'current_term' => $this->current_term,
            'graduation_year' => $this->graduation_year,
            'grade_average' => $this->grade_average === null ? null : (float) $this->grade_average,
            'phone' => $this->phone,
        ];
    }
}
