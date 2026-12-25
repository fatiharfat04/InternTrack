<?php

namespace App\Http\Requests\AdminCompany;

use App\Enums\CompanyStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Validasi keputusan verifikasi perusahaan (ADV-02, FR-22, UC-02):
 * status approved/rejected, alasan wajib bila rejected.
 */
class DecideCompanyVerificationRequest extends FormRequest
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
            'status' => [
                'required',
                'string',
                Rule::in([CompanyStatus::Approved->value, CompanyStatus::Rejected->value]),
            ],
            'rejection_reason' => [
                'nullable',
                'string',
                'max:1000',
                Rule::requiredIf(
                    fn (): bool => $this->input('status') === CompanyStatus::Rejected->value
                ),
            ],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'status.required' => 'Keputusan verifikasi wajib diisi.',
            'status.string' => 'Keputusan verifikasi harus berupa teks.',
            'status.in' => 'Keputusan verifikasi harus approved atau rejected.',
            'rejection_reason.string' => 'Alasan penolakan harus berupa teks.',
            'rejection_reason.max' => 'Alasan penolakan maksimal 1000 karakter.',
            'rejection_reason.required' => 'Alasan penolakan wajib diisi.',
        ];
    }
}
