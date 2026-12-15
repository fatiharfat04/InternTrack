<?php

namespace App\Models;

use App\Enums\EducationLevel;
use App\Enums\EducationStatus;
use Database\Factories\StudentProfileFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'user_id',
    'education_level',
    'education_status',
    'institution',
    'major',
    'student_number',
    'current_term',
    'graduation_year',
    'grade_average',
    'phone',
])]
class StudentProfile extends Model
{
    /** @use HasFactory<StudentProfileFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'education_level' => EducationLevel::class,
            'education_status' => EducationStatus::class,
            'current_term' => 'integer',
            'graduation_year' => 'integer',
            'grade_average' => 'decimal:2',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class, 'student_id');
    }

    /**
     * BR-11: kelengkapan profil pendidikan tanpa mewajibkan telepon.
     */
    public function isComplete(): bool
    {
        if (
            $this->education_level === null
            || $this->education_status === null
            || blank($this->institution)
            || blank($this->major)
        ) {
            return false;
        }

        return match ($this->education_status) {
            EducationStatus::Studying => $this->current_term !== null,
            EducationStatus::Graduated => $this->graduation_year !== null,
        };
    }
}
