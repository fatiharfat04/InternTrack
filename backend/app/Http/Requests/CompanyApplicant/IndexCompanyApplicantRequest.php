<?php

namespace App\Http\Requests\CompanyApplicant;

use App\Enums\ApplicationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validasi filter daftar pelamar pada lowongan milik Company (APL-01, FR-17).
 */
class IndexCompanyApplicantRequest extends FormRequest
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
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'status.in' => 'Status lamaran yang dipilih tidak valid.',
            'page.min' => 'Halaman harus berupa bilangan bulat minimal 1.',
        ];
    }
}
