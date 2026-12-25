<?php

namespace App\Http\Requests\AdminCategory;

use Illuminate\Foundation\Http\FormRequest;

/**
 * Validasi parameter daftar kategori (CAT-01, FR-23).
 */
class IndexAdminCategoryRequest extends FormRequest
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
            'page' => ['nullable', 'integer', 'min:1'],
        ];
    }
}
