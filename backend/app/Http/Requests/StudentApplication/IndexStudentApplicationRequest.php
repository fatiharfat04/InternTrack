<?php

namespace App\Http\Requests\StudentApplication;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi parameter daftar lamaran milik Student (APP-02, FR-11).
 */
class IndexStudentApplicationRequest extends FormRequest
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
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
