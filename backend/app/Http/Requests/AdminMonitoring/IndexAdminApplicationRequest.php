<?php

namespace App\Http\Requests\AdminMonitoring;

use App\Enums\ApplicationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validasi parameter pemantauan seluruh lamaran (MON-02, FR-26).
 */
class IndexAdminApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'status' => ['nullable', 'string', Rule::in(ApplicationStatus::values())],
            'job_id' => ['nullable', 'integer', 'exists:jobs,id'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
