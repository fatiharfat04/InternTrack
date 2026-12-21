<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Resources\InterviewResource;
use App\Models\Interview;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Jadwal wawancara milik Student (FR-13; INT-01).
 */
class StudentInterviewController extends Controller
{
    /**
     * INT-01: seluruh jadwal wawancara pada lamaran milik Student yang login,
     * diurutkan berdasarkan waktu wawancara.
     */
    public function index(Request $request): AnonymousResourceCollection
    {
        $interviews = Interview::query()
            ->whereHas(
                'application.student',
                fn ($query) => $query->where('user_id', $request->user()->id)
            )
            ->with([
                'application.job.category:id,name',
                'application.job.company:id,name',
            ])
            ->orderBy('scheduled_at')
            ->orderBy('id')
            ->get();

        return InterviewResource::collection($interviews);
    }
}
