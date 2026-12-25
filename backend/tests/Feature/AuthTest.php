<?php

namespace Tests\Feature;

use App\Enums\CompanyStatus;
use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\RateLimiter;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
    }

    public function test_registrasi_student_membuat_akun_dan_profil_kosong(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Budi Santoso',
            'email' => 'budi@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'role' => 'student',
        ]);

        $response->assertCreated()
            ->assertJsonPath('data.name', 'Budi Santoso')
            ->assertJsonPath('data.email', 'budi@example.com')
            ->assertJsonPath('data.role', 'student')
            ->assertJsonMissingPath('data.password');

        $user = User::where('email', 'budi@example.com')->firstOrFail();

        $this->assertSame(UserRole::Student, $user->role);
        $this->assertTrue($user->is_active);
        $this->assertTrue(Hash::check('rahasia123', $user->password));
        $this->assertNotNull($user->studentProfile);
        $this->assertNull($user->studentProfile->education_level);
        $this->assertNull($user->company);
    }

    public function test_registrasi_langsung_membuat_sesi_login(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'Sari Lestari',
            'email' => 'sari@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'role' => 'student',
        ]);

        $response->assertCreated();

        $user = User::where('email', 'sari@example.com')->firstOrFail();

        $this->assertAuthenticatedAs($user);
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data.email', 'sari@example.com');
    }

    public function test_registrasi_company_membuat_profil_perusahaan_pending(): void
    {
        $response = $this->postJson('/api/register', [
            'name' => 'PT Maju Bersama',
            'email' => 'hr@majubersama.test',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'role' => 'company',
        ]);

        $response->assertCreated()->assertJsonPath('data.role', 'company');

        $company = User::where('email', 'hr@majubersama.test')->firstOrFail()->company;

        $this->assertNotNull($company);
        $this->assertSame('PT Maju Bersama', $company->name);
        $this->assertSame(CompanyStatus::Pending, $company->status);
    }

    public function test_registrasi_email_huruf_besar_disimpan_sebagai_huruf_kecil(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Budi',
            'email' => 'Budi.Santoso@Example.COM',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'role' => 'student',
        ])->assertCreated()
            ->assertJsonPath('data.email', 'budi.santoso@example.com');

        $this->assertDatabaseHas('users', ['email' => 'budi.santoso@example.com']);
    }

    public function test_registrasi_role_admin_ditolak(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Penyusup',
            'email' => 'admin2@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'role' => 'admin',
        ])->assertStatus(422)->assertJsonValidationErrors('role');

        $this->assertDatabaseMissing('users', ['email' => 'admin2@example.com']);
    }

    public function test_registrasi_email_duplikat_dan_password_tidak_cocok_ditolak(): void
    {
        User::factory()->create(['email' => 'sudah@example.com']);

        $this->postJson('/api/register', [
            'name' => 'Baru',
            'email' => 'sudah@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'role' => 'student',
        ])->assertStatus(422)->assertJsonValidationErrors('email');

        $this->postJson('/api/register', [
            'name' => 'Baru',
            'email' => 'baru@example.com',
            'password' => 'rahasia123',
            'password_confirmation' => 'beda12345',
            'role' => 'student',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
    }

    public function test_password_kurang_dari_delapan_karakter_ditolak(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Baru',
            'email' => 'pendek@example.com',
            'password' => 'pendek',
            'password_confirmation' => 'pendek',
            'role' => 'student',
        ])->assertStatus(422)->assertJsonValidationErrors('password');
    }

    public function test_login_berhasil_membuat_sesi(): void
    {
        $user = User::factory()->create([
            'email' => 'student@example.com',
            'password' => 'rahasia123',
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'STUDENT@example.com',
            'password' => 'rahasia123',
        ]);

        $response->assertOk()
            ->assertJsonPath('data.id', $user->id)
            ->assertJsonPath('data.email', 'student@example.com')
            ->assertJsonPath('data.role', 'student');

        $this->assertAuthenticatedAs($user);
    }

    public function test_login_kredensial_salah_memberi_pesan_umum(): void
    {
        User::factory()->create([
            'email' => 'student@example.com',
            'password' => 'rahasia123',
        ]);

        $response = $this->postJson('/api/login', [
            'email' => 'student@example.com',
            'password' => 'salahbanget',
        ]);

        $response->assertStatus(422)
            ->assertJsonValidationErrors('email')
            ->assertJsonPath('errors.email.0', 'Email atau kata sandi salah.');

        $this->assertGuest();
    }

    public function test_akun_nonaktif_tidak_dapat_login(): void
    {
        User::factory()->inactive()->create([
            'email' => 'nonaktif@example.com',
            'password' => 'rahasia123',
        ]);

        $this->postJson('/api/login', [
            'email' => 'nonaktif@example.com',
            'password' => 'rahasia123',
        ])->assertStatus(422)
            ->assertJsonPath('errors.email.0', 'Akun Anda dinonaktifkan. Hubungi administrator.');

        $this->assertGuest();
    }

    public function test_login_dibatasi_lima_kegagalan_per_menit(): void
    {
        User::factory()->create([
            'email' => 'limit@example.com',
            'password' => 'rahasia123',
        ]);

        for ($attempt = 1; $attempt <= 5; $attempt++) {
            $this->postJson('/api/login', [
                'email' => 'limit@example.com',
                'password' => 'salah',
            ])->assertStatus(422);
        }

        $this->postJson('/api/login', [
            'email' => 'limit@example.com',
            'password' => 'salah',
        ])->assertStatus(429);

        $this->postJson('/api/login', [
            'email' => 'limit@example.com',
            'password' => 'rahasia123',
        ])->assertStatus(429);

        RateLimiter::clear('login|limit@example.com|127.0.0.1');
    }

    public function test_login_berhasil_mereset_penghitung_kegagalan(): void
    {
        User::factory()->create([
            'email' => 'reset@example.com',
            'password' => 'rahasia123',
        ]);

        for ($attempt = 1; $attempt <= 4; $attempt++) {
            $this->postJson('/api/login', [
                'email' => 'reset@example.com',
                'password' => 'salah',
            ])->assertStatus(422);
        }

        $this->postJson('/api/login', [
            'email' => 'reset@example.com',
            'password' => 'rahasia123',
        ])->assertOk();

        $this->postJson('/api/logout')->assertNoContent();

        $this->postJson('/api/login', [
            'email' => 'reset@example.com',
            'password' => 'salah',
        ])->assertStatus(422);
    }

    public function test_logout_mengakhiri_sesi(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)->postJson('/api/logout')->assertNoContent();

        $this->app['auth']->forgetGuards();

        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_endpoint_user_mewajibkan_sesi(): void
    {
        $this->getJson('/api/user')->assertUnauthorized();
    }

    public function test_endpoint_user_mengembalikan_data_diri(): void
    {
        $user = User::factory()->create([
            'name' => 'Siti Aminah',
            'email' => 'siti@example.com',
            'role' => UserRole::Admin,
        ]);

        $this->actingAs($user)
            ->getJson('/api/user')
            ->assertOk()
            ->assertJsonPath('data', [
                'id' => $user->id,
                'name' => 'Siti Aminah',
                'email' => 'siti@example.com',
                'role' => 'admin',
            ]);
    }

    public function test_akun_nonaktif_dengan_sesi_lama_ditolak(): void
    {
        $user = User::factory()->inactive()->create();

        $this->actingAs($user)
            ->getJson('/api/user')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi administrator.');
    }

    public function test_akun_diperbarui_dan_role_diabaikan(): void
    {
        $user = User::factory()->create([
            'name' => 'Nama Lama',
            'email' => 'lama@example.com',
        ]);

        $this->actingAs($user)
            ->patchJson('/api/account', [
                'name' => 'Nama Baru',
                'email' => 'baru@example.com',
                'role' => 'admin',
            ])
            ->assertOk()
            ->assertJsonPath('data.name', 'Nama Baru')
            ->assertJsonPath('data.email', 'baru@example.com')
            ->assertJsonPath('data.role', 'student');

        $user->refresh();
        $this->assertSame('baru@example.com', $user->email);
        $this->assertSame(UserRole::Student, $user->role);
    }

    public function test_email_akun_tidak_boleh_duplikat_dengan_akun_lain(): void
    {
        User::factory()->create(['email' => 'dipakai@example.com']);
        $user = User::factory()->create(['email' => 'milikku@example.com']);

        $this->actingAs($user)
            ->patchJson('/api/account', [
                'name' => $user->name,
                'email' => 'dipakai@example.com',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email');
    }

    public function test_email_sendiri_tidak_dianggap_duplikat(): void
    {
        $user = User::factory()->create(['email' => 'milikku@example.com']);

        $this->actingAs($user)
            ->patchJson('/api/account', [
                'name' => 'Nama Tetap',
                'email' => 'milikku@example.com',
            ])
            ->assertOk();
    }

    public function test_ubah_password_memerlukan_password_lama(): void
    {
        $user = User::factory()->create(['password' => 'rahasia123']);

        $this->actingAs($user)
            ->putJson('/api/account/password', [
                'current_password' => 'salah',
                'password' => 'barusekali123',
                'password_confirmation' => 'barusekali123',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('current_password');

        $this->assertTrue(Hash::check('rahasia123', $user->fresh()->password));
    }

    public function test_ubah_password_berhasil(): void
    {
        $user = User::factory()->create(['password' => 'rahasia123']);

        $this->actingAs($user)
            ->putJson('/api/account/password', [
                'current_password' => 'rahasia123',
                'password' => 'barusekali123',
                'password_confirmation' => 'barusekali123',
            ])
            ->assertNoContent();

        $this->assertTrue(Hash::check('barusekali123', $user->fresh()->password));
    }

    public function test_konfirmasi_password_baru_harus_sama(): void
    {
        $user = User::factory()->create(['password' => 'rahasia123']);

        $this->actingAs($user)
            ->putJson('/api/account/password', [
                'current_password' => 'rahasia123',
                'password' => 'barusekali123',
                'password_confirmation' => 'beda12345',
            ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('password');
    }

    public function test_pesan_validasi_memakai_bahasa_indonesia(): void
    {
        $this->postJson('/api/register', [
            'name' => '',
            'email' => 'bukan-email',
            'password' => 'rahasia123',
            'password_confirmation' => 'rahasia123',
            'role' => 'student',
        ])->assertStatus(422)
            ->assertJsonPath('errors.name.0', 'nama wajib diisi.')
            ->assertJsonPath('errors.email.0', 'email harus berupa alamat email yang valid.');
    }

    public function test_profil_student_baru_belum_lengkap(): void
    {
        $user = User::factory()->create();

        $profile = $user->studentProfile()->create([]);

        $this->assertNull($profile->education_level);
        $this->assertFalse($profile->isComplete());
    }
}
