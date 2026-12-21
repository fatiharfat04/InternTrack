<?php

namespace App\Http\Requests\CompanyJob;

use App\Enums\JobStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validasi parameter daftar lowongan milik Company (CJOB-01, FR-15).
 */
class IndexCompanyJobRequest extends FormRequest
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
            'status' => ['nullable', Rule::enum(JobStatus::class)],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
