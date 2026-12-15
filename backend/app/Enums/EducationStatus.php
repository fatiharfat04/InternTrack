<?php

namespace App\Enums;

enum EducationStatus: string
{
    case Studying = 'studying';
    case Graduated = 'graduated';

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
            self::Studying => 'Sedang menempuh',
            self::Graduated => 'Sudah lulus',
        };
    }
}
