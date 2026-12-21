<?php

namespace App\Http\Requests\CompanyInterview;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi pembuatan dan perubahan jadwal wawancara Company (INT-02, INT-03,
 * FR-20). `scheduled_at` dikirim sebagai tanggal-waktu ISO-8601 (UTC).
 */
class SaveCompanyInterviewRequest extends FormRequest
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
            'scheduled_at' => ['required', 'date', 'after:now'],
            'location' => ['required', 'string', 'max:255'],
            'notes' => ['nullable', 'string'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'scheduled_at.required' => 'Waktu wawancara wajib diisi.',
            'scheduled_at.date' => 'Waktu wawancara harus berupa tanggal dan waktu yang valid.',
            'scheduled_at.after' => 'Waktu wawancara harus di masa depan.',
            'location.required' => 'Lokasi atau tautan wawancara wajib diisi.',
            'location.max' => 'Lokasi atau tautan wawancara maksimal 255 karakter.',
        ];
    }
}
