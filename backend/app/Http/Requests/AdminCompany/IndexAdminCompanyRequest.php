<?php

namespace App\Http\Requests\AdminCompany;

use App\Enums\CompanyStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validasi parameter daftar perusahaan (ADV-01, FR-22).
 */
class IndexAdminCompanyRequest extends FormRequest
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
            'status' => ['nullable', 'string', Rule::enum(CompanyStatus::class)],
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
