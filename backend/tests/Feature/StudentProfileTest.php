<?php

namespace Tests\Feature;

use App\Enums\EducationLevel;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class StudentProfileTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
    }

    private function student(array $attributes = []): User
    {
        $user = User::factory()->student()->create($attributes);
        $user->studentProfile()->create([]);

        return $user;
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function studyingPayload(array $overrides = []): array
    {
        return array_merge([
            'education_level' => 'sarjana',
            'education_status' => 'studying',
            'institution' => 'Universitas Indonesia',
            'major' => 'Teknik Informatika',
            'student_number' => '2106123456',
            'current_term' => 4,
            'graduation_year' => null,
            'grade_average' => 3.75,
            'phone' => '081234567890',
        ], $overrides);
    }

    /**
     * @param  array<string, mixed>  $overrides
     * @return array<string, mixed>
     */
    private function graduatedPayload(array $overrides = []): array
    {
        return array_merge([
            'education_level' => 'sarjana',
            'education_status' => 'graduated',
            'institution' => 'Universitas Gadjah Mada',
            'major' => 'Sistem Informasi',
            'student_number' => null,
            'current_term' => null,
            'graduation_year' => now()->year - 1,
            'grade_average' => 3.5,
            'phone' => null,
        ], $overrides);
    }

    public function test_tamu_tidak_dapat_mengakses_profil_pendidikan(): void
    {
        $this->getJson('/api/student/profile')->assertUnauthorized();
        $this->putJson('/api/student/profile', $this->studyingPayload())->assertUnauthorized();
    }

    public function test_role_selain_student_ditolak_403(): void
    {
        $company = User::factory()->company()->create();
        $admin = User::factory()->admin()->create();

        foreach ([$company, $admin] as $user) {
            $this->actingAs($user)->getJson('/api/student/profile')->assertForbidden();
            $this->actingAs($user)
                ->putJson('/api/student/profile', $this->studyingPayload())
                ->assertForbidden();
        }
    }

    public function test_profil_baru_kosong_dan_belum_lengkap(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->getJson('/api/student/profile')
            ->assertOk()
            ->assertJsonPath('is_complete', false)
            ->assertJsonPath('data', [
                'education_level' => null,
                'education_status' => null,
                'institution' => null,
                'major' => null,
                'student_number' => null,
                'current_term' => null,
                'graduation_year' => null,
                'grade_average' => null,
                'phone' => null,
            ]);
    }

    public function test_menyimpan_profil_sedang_menempuh_berhasil_dan_lengkap(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload())
            ->assertOk()
            ->assertJsonPath('is_complete', true)
            ->assertJsonPath('data.education_level', 'sarjana')
            ->assertJsonPath('data.education_status', 'studying')
            ->assertJsonPath('data.institution', 'Universitas Indonesia')
            ->assertJsonPath('data.major', 'Teknik Informatika')
            ->assertJsonPath('data.student_number', '2106123456')
            ->assertJsonPath('data.current_term', 4)
            ->assertJsonPath('data.graduation_year', null)
            ->assertJsonPath('data.grade_average', 3.75)
            ->assertJsonPath('data.phone', '081234567890');

        $this->assertDatabaseHas('student_profiles', [
            'user_id' => $user->id,
            'education_level' => 'sarjana',
            'education_status' => 'studying',
            'institution' => 'Universitas Indonesia',
            'major' => 'Teknik Informatika',
            'current_term' => 4,
            'graduation_year' => null,
        ]);
    }

    public function test_menyimpan_profil_sudah_lulus_berhasil_dan_lengkap(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->graduatedPayload())
            ->assertOk()
            ->assertJsonPath('is_complete', true)
            ->assertJsonPath('data.education_status', 'graduated')
            ->assertJsonPath('data.graduation_year', now()->year - 1)
            ->assertJsonPath('data.current_term', null);
    }

    public function test_isian_yang_tidak_berlaku_dikosongkan_otomatis(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload(['graduation_year' => 2020]))
            ->assertOk()
            ->assertJsonPath('data.graduation_year', null);

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->graduatedPayload(['current_term' => 6]))
            ->assertOk()
            ->assertJsonPath('data.current_term', null);
    }

    public function test_periode_berjalan_batas_atas_tiap_jenjang_diterima(): void
    {
        $user = $this->student();

        $cases = [
            ['sma', 12],
            ['smk', 13],
            ['diploma', 8],
            ['sarjana', 14],
        ];

        foreach ($cases as [$level, $term]) {
            $this->actingAs($user)
                ->putJson('/api/student/profile', $this->studyingPayload([
                    'education_level' => $level,
                    'current_term' => $term,
                ]))
                ->assertOk()
                ->assertJsonPath('data.education_level', $level)
                ->assertJsonPath('data.current_term', $term);
        }
    }

    public function test_periode_berjalan_di_luar_rentang_jenjang_ditolak(): void
    {
        $user = $this->student();

        $cases = [
            ['sma', 13],
            ['sma', 9],
            ['smk', 14],
            ['smk', 9],
            ['diploma', 9],
            ['diploma', 0],
            ['sarjana', 15],
        ];

        foreach ($cases as [$level, $term]) {
            $this->actingAs($user)
                ->putJson('/api/student/profile', $this->studyingPayload([
                    'education_level' => $level,
                    'current_term' => $term,
                ]))
                ->assertStatus(422)
                ->assertJsonValidationErrors('current_term');
        }
    }

    public function test_status_sedang_menempuh_wajib_periode_berjalan(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload(['current_term' => null]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_term');
    }

    public function test_status_sudah_lulus_wajib_tahun_lulus(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->graduatedPayload(['graduation_year' => null]))
            ->assertStatus(422)
            ->assertJsonValidationErrors('graduation_year');
    }

    public function test_tahun_lulus_harus_empat_digit_dan_tidak_melebihi_tahun_berjalan(): void
    {
        $user = $this->student();

        foreach ([26, now()->year + 1] as $year) {
            $this->actingAs($user)
                ->putJson('/api/student/profile', $this->graduatedPayload(['graduation_year' => $year]))
                ->assertStatus(422)
                ->assertJsonValidationErrors('graduation_year');
        }
    }

    public function test_nilai_rata_rata_mengikuti_rentang_jenjang(): void
    {
        $user = $this->student();

        $invalid = [
            ['sma', 11, -1],
            ['sma', 11, 100.5],
            ['smk', 11, 101],
            ['diploma', 4, 4.01],
            ['sarjana', 4, -0.1],
            ['sarjana', 4, 'bukan-angka'],
        ];

        foreach ($invalid as [$level, $term, $grade]) {
            $this->actingAs($user)
                ->putJson('/api/student/profile', $this->studyingPayload([
                    'education_level' => $level,
                    'current_term' => $term,
                    'grade_average' => $grade,
                ]))
                ->assertStatus(422)
                ->assertJsonValidationErrors('grade_average');
        }

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload([
                'education_level' => 'sma',
                'current_term' => 11,
                'grade_average' => 100,
            ]))
            ->assertOk()
            ->assertJsonPath('data.grade_average', 100);

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload([
                'education_level' => 'sarjana',
                'grade_average' => 4,
            ]))
            ->assertOk()
            ->assertJsonPath('data.grade_average', 4);
    }

    public function test_isian_wajib_jenjang_status_institusi_dan_jurusan_divalidasi(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors([
                'education_level',
                'education_status',
                'institution',
                'major',
            ]);
    }

    public function test_isian_opsional_boleh_kosong_dan_profil_tetap_lengkap(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload([
                'student_number' => null,
                'grade_average' => null,
                'phone' => null,
            ]))
            ->assertOk()
            ->assertJsonPath('is_complete', true)
            ->assertJsonPath('data.student_number', null)
            ->assertJsonPath('data.grade_average', null)
            ->assertJsonPath('data.phone', null);
    }

    public function test_nilai_enum_tidak_valid_ditolak(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload([
                'education_level' => 'sd',
                'education_status' => 'lulus',
            ]))
            ->assertStatus(422)
            ->assertJsonValidationErrors(['education_level', 'education_status']);
    }

    public function test_pesan_validasi_profil_pendidikan_berbahasa_indonesia(): void
    {
        $user = $this->student();

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload(['current_term' => 20]))
            ->assertStatus(422)
            ->assertJsonPath(
                'errors.current_term.0',
                'Periode berjalan harus antara 1 sampai 14 untuk jenjang yang dipilih.'
            );

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->studyingPayload(['current_term' => null]))
            ->assertStatus(422)
            ->assertJsonPath('errors.current_term.0', 'Periode berjalan wajib diisi saat status sedang menempuh.');

        $this->actingAs($user)
            ->putJson('/api/student/profile', $this->graduatedPayload(['graduation_year' => null]))
            ->assertStatus(422)
            ->assertJsonPath('errors.graduation_year.0', 'Tahun lulus wajib diisi saat status sudah lulus.');
    }

    public function test_rentang_periode_jenjang_sesuai_tabel_srs(): void
    {
        $this->assertSame([10, 12], EducationLevel::Sma->termRange());
        $this->assertSame([10, 13], EducationLevel::Smk->termRange());
        $this->assertSame([1, 8], EducationLevel::Diploma->termRange());
        $this->assertSame([1, 14], EducationLevel::Sarjana->termRange());
    }
}
