<?php

namespace App\Policies;

use App\Models\Application;
use App\Models\User;

/**
 * BR-07/BR-08: akses lamaran dibatasi pada Student pemilik lamaran atau
 * Company pemilik lowongan. Akses di luar kepemilikan diperlakukan sebagai
 * tidak ditemukan (D-03).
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

    public function viewAsCompany(User $user, Application $application): bool
    {
        return $user->isCompany()
            && $application->job()
                ->whereHas(
                    'company',
                    fn ($query) => $query->where('user_id', $user->id)
                )
                ->exists();
    }
}
