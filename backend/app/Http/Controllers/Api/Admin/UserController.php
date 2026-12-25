<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminUser\IndexAdminUserRequest;
use App\Http\Requests\AdminUser\UpdateAdminUserRequest;
use App\Http\Resources\AdminUserResource;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;

/**
 * Manajemen pengguna oleh Admin (FR-21; ADU-01…ADU-03).
 */
class UserController extends Controller
{
    /**
     * ADU-01: daftar seluruh pengguna, terbaru lebih dulu, 10 per halaman,
     * dengan filter role dan pencarian nama/email.
     */
    public function index(IndexAdminUserRequest $request): AnonymousResourceCollection
    {
        $filters = $request->validated();
        $keyword = trim((string) ($filters['q'] ?? ''));

        $users = User::query()
            ->when(
                filled($filters['role'] ?? null),
                fn ($query) => $query->where('role', $filters['role'])
            )
            ->when($keyword !== '', function ($query) use ($keyword): void {
                $query->where(function ($inner) use ($keyword): void {
                    $inner->where('name', 'like', "%{$keyword}%")
                        ->orWhere('email', 'like', "%{$keyword}%");
                });
            })
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return AdminUserResource::collection($users);
    }

    /**
     * ADU-02: aktifkan atau nonaktifkan pengguna. Admin tidak dapat
     * menonaktifkan akunnya sendiri (Q-8).
     */
    public function update(UpdateAdminUserRequest $request, User $user): AdminUserResource
    {
        $isActive = $request->boolean('is_active');

        abort_if(
            $user->is($request->user()) && ! $isActive,
            409,
            'Admin tidak dapat menonaktifkan akunnya sendiri.'
        );

        $user->update(['is_active' => $isActive]);

        return new AdminUserResource($user->refresh());
    }

    /**
     * ADU-03: hapus pengguna tanpa lowongan atau lamaran (O-01). Akun dengan
     * lowongan/lamaran dan penghapusan diri sendiri ditolak 409 (Q-8).
     * Notifikasi pengguna dihapus manual dalam transaksi yang sama.
     */
    public function destroy(Request $request, User $user): Response
    {
        abort_if(
            $user->is($request->user()),
            409,
            'Admin tidak dapat menghapus akunnya sendiri.'
        );

        abort_if(
            $this->hasJobsOrApplications($user),
            409,
            'Akun yang memiliki lowongan atau lamaran tidak dapat dihapus. Nonaktifkan akun untuk menghentikan aksesnya.'
        );

        DB::transaction(function () use ($user): void {
            $user->notifications()->delete();
            $user->delete();
        });

        return response()->noContent();
    }

    /**
     * O-01: Company yang masih memiliki lowongan atau Student yang masih
     * memiliki lamaran tidak boleh dihapus.
     */
    private function hasJobsOrApplications(User $user): bool
    {
        if ($user->isCompany()) {
            $company = $user->company()->first();

            return $company !== null && $company->jobs()->exists();
        }

        if ($user->isStudent()) {
            $profile = $user->studentProfile()->first();

            return $profile !== null && $profile->applications()->exists();
        }

        return false;
    }
}
