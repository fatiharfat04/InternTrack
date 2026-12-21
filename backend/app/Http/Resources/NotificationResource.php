<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;
use Illuminate\Notifications\DatabaseNotification;

/**
 * @mixin DatabaseNotification
 */
class NotificationResource extends JsonResource
{
    /**
     * Bentuk data notifikasi dalam aplikasi milik pengguna yang login
     * (FR-28; NTF-01, NTF-02). `type` internal Laravel tidak diekspos.
     *
     * @return array<string, mixed>
     */
    public function toArray(Request $request): array
    {
        $data = is_array($this->data) ? $this->data : [];

        return [
            'id' => $this->id,
            'title' => is_string($data['title'] ?? null) ? $data['title'] : 'Notifikasi',
            'message' => is_string($data['message'] ?? null) ? $data['message'] : '',
            'action_url' => is_string($data['action_url'] ?? null) ? $data['action_url'] : null,
            'read_at' => $this->read_at?->toISOString(),
            'created_at' => $this->created_at?->toISOString(),
        ];
    }
}
