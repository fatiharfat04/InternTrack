<?php

namespace App\Http\Controllers\Api;

use App\Enums\EducationStatus;
use App\Http\Controllers\Controller;
use App\Http\Requests\StudentProfile\UpdateStudentProfileRequest;
use App\Http\Resources\StudentProfileResource;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class StudentProfileController extends Controller
{
    /**
     * EDU-01: profil pendidikan milik Student yang sedang login (FR-06).
     */
    public function show(Request $request): JsonResponse
    {
        return $this->respond($this->profileFor($request->user()));
    }

    /**
     * EDU-02: simpan profil pendidikan dengan aturan kondisional FR-06.
     */
    public function update(UpdateStudentProfileRequest $request): JsonResponse
    {
        $profile = $this->profileFor($request->user());
        $data = $request->validated();

        $status = EducationStatus::from($data['education_status']);

        // Status menentukan periode mana yang berlaku; kolom lainnya
        // dikosongkan (Tabel 14 SRS).
        $data['current_term'] = $status === EducationStatus::Studying
            ? (int) $data['current_term']
            : null;
        $data['graduation_year'] = $status === EducationStatus::Graduated
            ? (int) $data['graduation_year']
            : null;

        $profile->update($data);

        return $this->respond($profile->refresh());
    }

    private function respond(StudentProfile $profile): JsonResponse
    {
        return response()->json([
            'data' => (new StudentProfileResource($profile))->resolve(),
            'is_complete' => $profile->isComplete(),
        ]);
    }

    private function profileFor(User $user): StudentProfile
    {
        return $user->studentProfile()->firstOrCreate([]);
    }
}
