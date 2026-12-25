<?php

namespace App\Http\Requests\AdminMonitoring;

use App\Enums\JobStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validasi parameter pemantauan seluruh lowongan (MON-01, FR-24).
 */
class IndexAdminJobRequest extends FormRequest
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
            'status' => ['nullable', 'string', Rule::enum(JobStatus::class)],
            'company_id' => ['nullable', 'integer', 'exists:companies,id'],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
