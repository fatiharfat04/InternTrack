<?php

namespace App\Policies;

use App\Models\Job;
use App\Models\User;

/**
 * BR-06: Company hanya dapat mengelola lowongan miliknya sendiri.
 */
class JobPolicy
{
    /**
     * Lowongan hanya dapat dikelola oleh pengguna Company pemilik lowongan.
     */
    public function manage(User $user, Job $job): bool
    {
        if (! $user->isCompany()) {
            return false;
        }

        return $job->company()
            ->where('user_id', $user->id)
            ->exists();
    }
}
