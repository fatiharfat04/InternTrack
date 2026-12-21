<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\NotificationResource;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Notifications\DatabaseNotification;

/**
 * Notifikasi dalam aplikasi milik pengguna yang login (FR-28; NTF-01, NTF-02).
 *
 * Semua role (Student, Company, Admin) memakai endpoint yang sama; setiap
 * pengguna hanya dapat melihat dan menandai notifikasinya sendiri.
 */
class NotificationController extends Controller
{
    /**
     * NTF-01: daftar notifikasi milik sendiri, terbaru lebih dulu, 10 per
     * halaman.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $notifications = $request->user()
            ->notifications()
            ->orderByDesc('created_at')
            ->orderByDesc('id')
            ->paginate(10)
            ->withQueryString();

        return NotificationResource::collection($notifications);
    }

    /**
     * NTF-02: tandai notifikasi milik sendiri sebagai sudah dibaca. Notifikasi
     * milik pengguna lain atau yang tidak ada diperlakukan sama-sama 404
     * (D-03). Menandai ulang notifikasi yang sudah dibaca tidak mengubah
     * `read_at`.
     */
    public function markAsRead(Request $request, DatabaseNotification $notification): NotificationResource
    {
        abort_unless(
            $notification->notifiable_type === $request->user()->getMorphClass()
                && (int) $notification->notifiable_id === (int) $request->user()->id,
            404,
            'Notifikasi tidak ditemukan.'
        );

        if ($notification->read_at === null) {
            $notification->markAsRead();
        }

        return new NotificationResource($notification->refresh());
    }
}
