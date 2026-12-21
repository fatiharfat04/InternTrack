<?php

namespace App\Models;

use App\Enums\JobStatus;
use Database\Factories\JobFactory;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

#[Fillable([
    'company_id',
    'category_id',
    'title',
    'description',
    'requirements',
    'location',
    'quota',
    'duration_months',
    'deadline',
    'status',
])]
class Job extends Model
{
    /** @use HasFactory<JobFactory> */
    use HasFactory;

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'deadline' => 'date',
            'status' => JobStatus::class,
            'quota' => 'integer',
            'duration_months' => 'integer',
        ];
    }

    public function company(): BelongsTo
    {
        return $this->belongsTo(Company::class);
    }

    public function category(): BelongsTo
    {
        return $this->belongsTo(Category::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }

    public function isPublished(): bool
    {
        return $this->status === JobStatus::Published;
    }

    /**
     * K-10/D-04: deadline sudah terlewati menurut tanggal Asia/Jakarta.
     */
    public function isDeadlinePassed(): bool
    {
        return $this->deadline->toDateString() < now('Asia/Jakarta')->toDateString();
    }

    /**
     * D-04/D-05: Published dan deadline belum lewat (s.d. 23:59 Asia/Jakarta).
     * DATE deadline dibandingkan dengan tanggal hari ini di zona Asia/Jakarta.
     */
    public function isOpenForApplications(): bool
    {
        return $this->isPublished() && ! $this->isDeadlinePassed();
    }

    /**
     * Filter kueri lowongan publik (FR-07, K-10, D-04).
     *
     * @param  Builder<Job>  $query
     */
    public function scopeOpenForApplications(Builder $query): void
    {
        $query->where('status', JobStatus::Published->value)
            ->whereDate('deadline', '>=', now('Asia/Jakarta')->toDateString());
    }
}
