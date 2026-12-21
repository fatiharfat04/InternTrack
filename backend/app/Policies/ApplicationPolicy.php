<?php

namespace App\Policies;

use App\Models\Application;
use App\Models\User;

/**
 * BR-08: Student hanya dapat melihat dan membatalkan lamaran miliknya sendiri.
 * Akses ke lamaran Student lain diperlakukan sebagai tidak ditemukan (D-03).
 */
class ApplicationPolicy
{
    public function viewAsStudent(User $user, Application $application): bool
    {
        return $user->isStudent()
            && $application->student()->where('user_id', $user->id)->exists();
    }

    public function withdraw(User $user, Application $application): bool
    {
        return $this->viewAsStudent($user, $application);
    }
}
