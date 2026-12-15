<?php

namespace App\Http\Requests\Application;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi unggahan CV pada pengajuan lamaran (APP-01, BR-03, NFR-23).
 */
class StoreApplicationRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, string>>
     */
    public function rules(): array
    {
        return [
            'cv' => ['required', 'file', 'mimes:pdf', 'max:2048'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'cv.required' => 'Berkas CV wajib diunggah.',
            'cv.file' => 'Berkas CV tidak valid.',
            'cv.uploaded' => 'Berkas CV gagal diunggah. Pastikan ukurannya maksimal 2 MB.',
            'cv.mimes' => 'Berkas CV harus berupa PDF.',
            'cv.max' => 'Ukuran berkas CV maksimal 2 MB.',
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'cv' => 'CV',
        ];
    }
}
