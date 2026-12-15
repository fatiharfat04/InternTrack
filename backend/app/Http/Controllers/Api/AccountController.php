<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Account\UpdateAccountRequest;
use App\Http\Requests\Account\UpdatePasswordRequest;
use App\Http\Resources\UserResource;
use Illuminate\Http\Response;

class AccountController extends Controller
{
    /**
     * ACC-01: ubah nama/email sendiri; role dan status diabaikan (FR-05).
     */
    public function update(UpdateAccountRequest $request): UserResource
    {
        $user = $request->user();
        $user->update($request->validated());

        return new UserResource($user);
    }

    /**
     * ACC-02: ubah password dengan verifikasi password lama.
     */
    public function password(UpdatePasswordRequest $request): Response
    {
        $request->user()->update([
            'password' => $request->validated('password'),
        ]);

        return response()->noContent();
    }
}
