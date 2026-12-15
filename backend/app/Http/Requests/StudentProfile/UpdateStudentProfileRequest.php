<?php

namespace App\Http\Requests\StudentProfile;

use App\Enums\EducationLevel;
use App\Enums\EducationStatus;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateStudentProfileRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user() !== null;
    }

    /**
     * Aturan kondisional Tabel 13 dan 14 SRS (FR-06): rentang periode dan
     * nilai rata-rata mengikuti jenjang, tahun lulus mengikuti status.
     *
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        $levelInput = $this->input('education_level');
        $statusInput = $this->input('education_status');

        $level = is_string($levelInput) ? EducationLevel::tryFrom($levelInput) : null;
        $status = is_string($statusInput) ? EducationStatus::tryFrom($statusInput) : null;

        $rules = [
            'education_level' => ['required', Rule::enum(EducationLevel::class)],
            'education_status' => ['required', Rule::enum(EducationStatus::class)],
            'institution' => ['required', 'string', 'max:255'],
            'major' => ['required', 'string', 'max:255'],
            'student_number' => ['nullable', 'string', 'max:50'],
            'current_term' => ['nullable', 'integer'],
            'graduation_year' => ['nullable', 'integer'],
            'grade_average' => ['nullable', 'numeric'],
            'phone' => ['nullable', 'string', 'max:30'],
        ];

        if ($status === EducationStatus::Studying && $level !== null) {
            [$min, $max] = $level->termRange();
            $rules['current_term'] = ['required', 'integer', "between:{$min},{$max}"];
        }

        if ($status === EducationStatus::Graduated) {
            $rules['graduation_year'] = ['required', 'integer', 'digits:4', 'max:'.now()->year];
        }

        $rules['grade_average'] = match ($level) {
            EducationLevel::Sma, EducationLevel::Smk => ['nullable', 'numeric', 'between:0,100'],
            EducationLevel::Diploma, EducationLevel::Sarjana => ['nullable', 'numeric', 'between:0,4'],
            default => ['nullable', 'numeric'],
        };

        return $rules;
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return [
            'current_term.required' => 'Periode berjalan wajib diisi saat status sedang menempuh.',
            'current_term.between' => 'Periode berjalan harus antara :min sampai :max untuk jenjang yang dipilih.',
            'graduation_year.required' => 'Tahun lulus wajib diisi saat status sudah lulus.',
            'graduation_year.digits' => 'Tahun lulus harus terdiri dari 4 digit.',
            'graduation_year.max' => 'Tahun lulus tidak boleh melebihi tahun berjalan.',
            'grade_average.between' => 'Nilai rata-rata harus antara :min sampai :max sesuai jenjang yang dipilih.',
        ];
    }
}
