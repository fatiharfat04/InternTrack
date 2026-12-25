<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Services\StatisticsService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Statistik platform dan ekspor PDF oleh Admin (FR-25, FR-29; STA-01, STA-02,
 * K-06). Hanya agregat; tanpa data pribadi maupun berkas CV.
 */
class StatisticsController extends Controller
{
    public function __construct(private readonly StatisticsService $statistics) {}

    /**
     * STA-01: ringkasan jumlah pengguna, perusahaan, lowongan, dan lamaran
     * per role/status sesuai basis data.
     */
    public function show(): JsonResponse
    {
        return response()->json([
            'data' => $this->statistics->platformStatistics(),
        ]);
    }

    /**
     * STA-02: ekspor ringkasan statistik yang sama ke PDF via DomPDF (K-06).
     */
    public function pdf(): StreamedResponse
    {
        $generatedAt = now(config('app.display_timezone'));

        $pdf = Pdf::loadView('pdf.statistics', [
            'statistics' => $this->statistics->platformStatistics(),
            'generatedAt' => $generatedAt,
        ])->setPaper('a4', 'portrait');

        $filename = 'laporan-statistik-interntrack-'.$generatedAt->format('Ymd-His').'.pdf';

        return response()->streamDownload(function () use ($pdf): void {
            echo $pdf->output();
        }, $filename, ['Content-Type' => 'application/pdf']);
    }
}
