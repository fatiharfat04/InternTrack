<?php

namespace App\Enums;

enum EducationLevel: string
{
    case Sma = 'sma';
    case Smk = 'smk';
    case Diploma = 'diploma';
    case Sarjana = 'sarjana';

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
            self::Sma => 'SMA/MA',
            self::Smk => 'SMK',
            self::Diploma => 'Diploma',
            self::Sarjana => 'Sarjana',
        };
    }

    /**
     * Rentang periode berjalan (kelas/semester) yang sah untuk jenjang ini.
     *
     * @return array{0: int, 1: int}
     */
    public function termRange(): array
    {
        return match ($this) {
            self::Sma => [10, 12],
            self::Smk => [10, 13],
            self::Diploma => [1, 8],
            self::Sarjana => [1, 14],
        };
    }
}
