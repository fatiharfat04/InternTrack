<?php

namespace App\Http\Requests\CompanyJob;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi pembuatan dan perubahan lowongan Company (CJOB-02, CJOB-04, FR-15,
 * FR-16). Status lowongan tidak pernah diambil dari payload.
 */
class SaveCompanyJobRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['required', 'string'],
            'requirements' => ['nullable', 'string'],
            'category_id' => ['required', 'integer', 'exists:categories,id'],
            'location' => ['required', 'string', 'max:255'],
            'quota' => ['nullable', 'integer', 'min:1', 'max:65535'],
            'duration_months' => ['nullable', 'integer', 'min:1', 'max:255'],
            'deadline' => ['required', 'date_format:Y-m-d'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'deadline.date_format' => 'Deadline harus berupa tanggal yang valid dengan format YYYY-MM-DD.',
            'category_id.exists' => 'Kategori yang dipilih tidak valid.',
            'quota.min' => 'Kuota minimal 1 orang.',
            'quota.max' => 'Kuota terlalu besar.',
            'duration_months.min' => 'Durasi minimal 1 bulan.',
            'duration_months.max' => 'Durasi terlalu panjang.',
        ];
    }
}
