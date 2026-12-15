<?php

namespace App\Enums;

enum ApplicationStatus: string
{
    case Submitted = 'submitted';
    case Reviewing = 'reviewing';
    case Shortlisted = 'shortlisted';
    case Interview = 'interview';
    case Accepted = 'accepted';
    case Rejected = 'rejected';
    case Withdrawn = 'withdrawn';

    /**
     * @return array<int, string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    public function label(): string
    {
        return match ($this) {
            self::Submitted => 'Submitted',
            self::Reviewing => 'Reviewing',
            self::Shortlisted => 'Shortlisted',
            self::Interview => 'Interview',
            self::Accepted => 'Accepted',
            self::Rejected => 'Rejected',
            self::Withdrawn => 'Withdrawn',
        };
    }

    /**
     * Status akhir tidak dapat diubah lagi oleh aktor mana pun.
     */
    public function isFinal(): bool
    {
        return in_array($this, [self::Accepted, self::Rejected, self::Withdrawn], true);
    }

    /**
     * Matriks transisi SRS Tabel 26/Tabel 35 (K-07).
     *
     * @return array<int, string>
     */
    public function allowedTransitions(): array
    {
        return match ($this) {
            self::Submitted => [self::Reviewing->value, self::Rejected->value, self::Withdrawn->value],
            self::Reviewing => [self::Shortlisted->value, self::Rejected->value, self::Withdrawn->value],
            self::Shortlisted => [self::Interview->value, self::Rejected->value, self::Withdrawn->value],
            self::Interview => [self::Accepted->value, self::Rejected->value, self::Withdrawn->value],
            self::Accepted, self::Rejected, self::Withdrawn => [],
        };
    }

    public function canTransitionTo(self $target): bool
    {
        return in_array($target->value, $this->allowedTransitions(), true);
    }

    /**
     * Transisi yang boleh dilakukan Company (BR-10: Student tidak boleh).
     *
     * @return array<int, self>
     */
    public function companyTransitions(): array
    {
        return array_values(array_filter(
            array_map(fn (string $value) => self::from($value), $this->allowedTransitions()),
            fn (self $status) => $status !== self::Withdrawn,
        ));
    }
}
