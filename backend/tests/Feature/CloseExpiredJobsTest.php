<?php

namespace Tests\Feature;

use App\Enums\JobStatus;
use App\Models\Job;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Tests\TestCase;

class CloseExpiredJobsTest extends TestCase
{
    use RefreshDatabase;

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    public function test_perintah_menutup_published_kedaluwarsa_sesuai_tanggal_asia_jakarta(): void
    {
        // 15 Des 2026 18:30 UTC = 16 Des 2026 01:30 Asia/Jakarta.
        Carbon::setTestNow(Carbon::parse('2026-12-15 18:30:00', 'UTC'));

        $expired = Job::factory()->published()->create(['deadline' => '2026-12-15']);
        $stillOpen = Job::factory()->published()->create(['deadline' => '2026-12-16']);
        $draftExpired = Job::factory()->create(['deadline' => '2026-12-01']);
        $closedExpired = Job::factory()->closed()->create(['deadline' => '2026-12-01']);

        $this->artisan('jobs:close-expired')
            ->expectsOutput('1 lowongan kedaluwarsa ditutup.')
            ->assertSuccessful();

        $this->assertSame(JobStatus::Closed, $expired->fresh()->status);
        $this->assertSame(JobStatus::Published, $stillOpen->fresh()->status);
        $this->assertSame(JobStatus::Draft, $draftExpired->fresh()->status);
        $this->assertSame(JobStatus::Closed, $closedExpired->fresh()->status);

        $this->artisan('jobs:close-expired')
            ->expectsOutput('0 lowongan kedaluwarsa ditutup.')
            ->assertSuccessful();
    }

    public function test_lowongan_kedaluwarsa_tidak_tampil_publik_dan_setelah_ditutup_menjadi_404(): void
    {
        Carbon::setTestNow(Carbon::parse('2026-12-20 03:00:00', 'UTC'));

        $job = Job::factory()->published()->create(['deadline' => '2026-12-19']);

        $this->getJson('/api/jobs')
            ->assertOk()
            ->assertJsonCount(0, 'data');

        $this->artisan('jobs:close-expired')->assertSuccessful();

        $this->assertSame(JobStatus::Closed, $job->fresh()->status);
        $this->getJson("/api/jobs/{$job->id}")->assertNotFound();
    }
}
