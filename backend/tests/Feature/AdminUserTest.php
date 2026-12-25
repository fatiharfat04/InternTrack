<?php

namespace Tests\Feature;

use App\Models\Application;
use App\Models\Category;
use App\Models\Company;
use App\Models\Job;
use App\Models\StudentProfile;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Tests\TestCase;

class AdminUserTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
    }

    protected function tearDown(): void
    {
        Carbon::setTestNow();

        parent::tearDown();
    }

    private function setCreatedAt(User $user, string $at): void
    {
        $user->forceFill(['created_at' => Carbon::parse($at, 'UTC')])->saveQuietly();
    }

    private function notificationFor(User $user): string
    {
        $id = (string) Str::uuid();

        DB::table('notifications')->insert([
            'id' => $id,
            'type' => 'App\\Notifications\\TestNotification',
            'notifiable_type' => User::class,
            'notifiable_id' => $user->id,
            'data' => json_encode(['title' => 'Uji', 'message' => 'Pesan uji']),
            'read_at' => null,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $id;
    }

    public function test_tamu_401_role_selain_admin_403_dan_akun_nonaktif_401(): void
    {
        $target = User::factory()->student()->create();

        $this->getJson('/api/admin/users')->assertUnauthorized();
        $this->patchJson("/api/admin/users/{$target->id}", ['is_active' => false])->assertUnauthorized();
        $this->deleteJson("/api/admin/users/{$target->id}")->assertUnauthorized();

        $student = User::factory()->student()->create();
        $company = User::factory()->company()->create();

        foreach ([$student, $company] as $user) {
            $this->actingAs($user)->getJson('/api/admin/users')->assertForbidden();
            $this->actingAs($user)
                ->patchJson("/api/admin/users/{$target->id}", ['is_active' => false])
                ->assertForbidden();
            $this->actingAs($user)
                ->deleteJson("/api/admin/users/{$target->id}")
                ->assertForbidden();
        }

        $inactiveAdmin = User::factory()->admin()->inactive()->create();

        $this->actingAs($inactiveAdmin)
            ->getJson('/api/admin/users')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi administrator.');

        $this->actingAs($inactiveAdmin)
            ->patchJson("/api/admin/users/{$target->id}", ['is_active' => false])
            ->assertUnauthorized();

        $this->actingAs($inactiveAdmin)
            ->deleteJson("/api/admin/users/{$target->id}")
            ->assertUnauthorized();

        $this->assertDatabaseHas('users', ['id' => $target->id, 'is_active' => true]);
    }

    public function test_daftar_pengguna_menampilkan_semua_role_dengan_resource_dan_urutan_terbaru(): void
    {
        $admin = User::factory()->admin()->create([
            'name' => 'Admin Utama',
            'email' => 'admin@example.com',
        ]);
        $this->setCreatedAt($admin, '2026-12-01 08:00:00');

        $company = User::factory()->company()->create([
            'name' => 'PT Maju Bersama',
            'email' => 'hr@example.com',
        ]);
        $this->setCreatedAt($company, '2026-12-05 08:00:00');

        $student = User::factory()->student()->create([
            'name' => 'Budi Santoso',
            'email' => 'budi@example.com',
        ]);
        $this->setCreatedAt($student, '2026-12-10 08:00:00');

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/users')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('data.0', [
                'id' => $student->id,
                'name' => 'Budi Santoso',
                'email' => 'budi@example.com',
                'role' => 'student',
                'is_active' => true,
                'created_at' => '2026-12-10T08:00:00.000000Z',
            ])
            ->assertJsonPath('data.1.id', $company->id)
            ->assertJsonPath('data.1.role', 'company')
            ->assertJsonPath('data.2.id', $admin->id)
            ->assertJsonPath('data.2.role', 'admin')
            ->assertJsonMissingPath('data.0.password')
            ->assertJsonMissingPath('data.0.remember_token');

        $this->assertStringNotContainsString('password', $response->getContent());
        $this->assertStringNotContainsString('remember_token', $response->getContent());
    }

    public function test_daftar_pengguna_dapat_difilter_role_dan_dicari_nama_atau_email(): void
    {
        $admin = User::factory()->admin()->create();

        $budi = User::factory()->student()->create([
            'name' => 'Budi Santoso',
            'email' => 'budi@example.com',
        ]);
        $siti = User::factory()->student()->create([
            'name' => 'Siti Aminah',
            'email' => 'siti@example.com',
        ]);
        $company = User::factory()->company()->create([
            'name' => 'PT Budi Jaya',
            'email' => 'hr@budijaya.example',
        ]);

        $this->actingAs($admin)
            ->getJson('/api/admin/users?role=student')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonPath('data.0.id', $siti->id)
            ->assertJsonPath('data.1.id', $budi->id);

        $this->actingAs($admin)
            ->getJson('/api/admin/users?q=budi')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonPath('meta.total', 2)
            ->assertJsonFragment(['id' => $budi->id])
            ->assertJsonFragment(['id' => $company->id]);

        $this->actingAs($admin)
            ->getJson('/api/admin/users?role=student&q=siti@example.com')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $siti->id);

        $this->actingAs($admin)
            ->getJson('/api/admin/users?q=tidak-ada-yang-cocok')
            ->assertOk()
            ->assertJsonCount(0, 'data')
            ->assertJsonPath('meta.total', 0);
    }

    public function test_daftar_pengguna_dipaginasi_sepuluh_per_halaman_dan_mempertahankan_query(): void
    {
        $admin = User::factory()->admin()->create();
        $this->setCreatedAt($admin, '2026-12-01 08:00:00');

        $created = [];

        for ($index = 0; $index < 11; $index++) {
            $student = User::factory()->student()->create();
            $this->setCreatedAt(
                $student,
                Carbon::parse('2026-12-02 08:00:00', 'UTC')->addMinutes($index)->toDateTimeString()
            );
            $created[] = $student;
        }

        $newest = $created[10];

        $this->actingAs($admin)
            ->getJson('/api/admin/users')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.last_page', 2)
            ->assertJsonPath('meta.total', 12)
            ->assertJsonPath('meta.per_page', 10)
            ->assertJsonPath('meta.from', 1)
            ->assertJsonPath('meta.to', 10)
            ->assertJsonPath('data.0.id', $newest->id)
            ->assertJsonPath('data.9.id', $created[1]->id);

        $pageTwo = $this->actingAs($admin)
            ->getJson('/api/admin/users?role=student&page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('meta.current_page', 2)
            ->assertJsonPath('meta.total', 11)
            ->assertJsonPath('meta.from', 11)
            ->assertJsonPath('meta.to', 11)
            ->assertJsonPath('data.0.id', $created[0]->id);

        $this->assertStringContainsString('role=student', (string) $pageTwo->json('links.prev'));
    }

    public function test_validasi_parameter_daftar_pengguna(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->getJson('/api/admin/users?role=superadmin')
            ->assertStatus(422)
            ->assertJsonValidationErrors('role');

        $this->actingAs($admin)
            ->getJson('/api/admin/users?page=0')
            ->assertStatus(422)
            ->assertJsonValidationErrors('page');
    }

    public function test_admin_menonaktifkan_lalu_mengaktifkan_pengguna(): void
    {
        $admin = User::factory()->admin()->create();
        $student = User::factory()->student()->create([
            'name' => 'Budi Santoso',
            'email' => 'budi@example.com',
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$student->id}", [
                'is_active' => false,
                'name' => 'Nama Palsu',
                'email' => 'palsu@example.com',
                'role' => 'admin',
            ])
            ->assertOk()
            ->assertJsonPath('data', [
                'id' => $student->id,
                'name' => 'Budi Santoso',
                'email' => 'budi@example.com',
                'role' => 'student',
                'is_active' => false,
                'created_at' => $student->created_at?->toISOString(),
            ]);

        $this->assertDatabaseHas('users', [
            'id' => $student->id,
            'name' => 'Budi Santoso',
            'email' => 'budi@example.com',
            'role' => 'student',
            'is_active' => false,
        ]);

        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');

        $this->postJson('/api/login', [
            'email' => 'budi@example.com',
            'password' => 'password',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors('email')
            ->assertJsonPath('errors.email.0', 'Akun Anda dinonaktifkan. Hubungi administrator.');

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$student->id}", ['is_active' => true])
            ->assertOk()
            ->assertJsonPath('data.is_active', true);

        $this->app['auth']->forgetGuards();
        $this->app['auth']->shouldUse('web');

        $this->postJson('/api/login', [
            'email' => 'budi@example.com',
            'password' => 'password',
        ])
            ->assertOk()
            ->assertJsonPath('data.id', $student->id)
            ->assertJsonPath('data.role', 'student');
    }

    public function test_admin_tidak_dapat_menonaktifkan_akunnya_sendiri(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$admin->id}", ['is_active' => false])
            ->assertStatus(409)
            ->assertJsonPath('message', 'Admin tidak dapat menonaktifkan akunnya sendiri.');

        $this->assertDatabaseHas('users', ['id' => $admin->id, 'is_active' => true]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$admin->id}", ['is_active' => true])
            ->assertOk()
            ->assertJsonPath('data.is_active', true);
    }

    public function test_validasi_dan_404_perubahan_status_pengguna(): void
    {
        $admin = User::factory()->admin()->create();
        $student = User::factory()->student()->create();

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$student->id}", [])
            ->assertStatus(422)
            ->assertJsonValidationErrors('is_active')
            ->assertJsonPath('errors.is_active.0', 'Status aktif wajib diisi.');

        $this->actingAs($admin)
            ->patchJson("/api/admin/users/{$student->id}", ['is_active' => 'bukan-boolean'])
            ->assertStatus(422)
            ->assertJsonValidationErrors('is_active')
            ->assertJsonPath('errors.is_active.0', 'Status aktif harus berupa boolean.');

        $this->actingAs($admin)
            ->patchJson('/api/admin/users/999999', ['is_active' => false])
            ->assertNotFound()
            ->assertJsonPath('message', 'Data atau halaman tidak ditemukan.');

        $this->assertDatabaseHas('users', ['id' => $student->id, 'is_active' => true]);
    }

    public function test_menghapus_student_tanpa_lamaran_menghapus_profil_dan_notifikasinya(): void
    {
        $admin = User::factory()->admin()->create();
        $student = User::factory()->student()->create();
        $profile = StudentProfile::factory()->create(['user_id' => $student->id]);

        $studentNotification = $this->notificationFor($student);
        $adminNotification = $this->notificationFor($admin);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/users/{$student->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('users', ['id' => $student->id]);
        $this->assertDatabaseMissing('student_profiles', ['id' => $profile->id]);
        $this->assertDatabaseMissing('notifications', ['id' => $studentNotification]);
        $this->assertDatabaseHas('notifications', ['id' => $adminNotification]);
        $this->assertDatabaseHas('users', ['id' => $admin->id]);
    }

    public function test_menghapus_company_tanpa_lowongan_menghapus_profil_perusahaan(): void
    {
        $admin = User::factory()->admin()->create();
        $companyUser = User::factory()->company()->create();
        $company = Company::factory()->create(['user_id' => $companyUser->id]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/users/{$companyUser->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('users', ['id' => $companyUser->id]);
        $this->assertDatabaseMissing('companies', ['id' => $company->id]);
    }

    public function test_akun_yang_memiliki_lowongan_atau_lamaran_tidak_dapat_dihapus(): void
    {
        $admin = User::factory()->admin()->create();

        $companyUser = User::factory()->company()->create();
        $company = Company::factory()->approved()->create(['user_id' => $companyUser->id]);
        $job = Job::factory()->create([
            'company_id' => $company->id,
            'category_id' => Category::factory()->create()->id,
        ]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/users/{$companyUser->id}")
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'Akun yang memiliki lowongan atau lamaran tidak dapat dihapus. Nonaktifkan akun untuk menghentikan aksesnya.'
            );

        $this->assertDatabaseHas('users', ['id' => $companyUser->id]);
        $this->assertDatabaseHas('jobs', ['id' => $job->id]);

        $student = User::factory()->student()->create();
        $profile = StudentProfile::factory()->create(['user_id' => $student->id]);
        $application = Application::factory()->create(['student_id' => $profile->id]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/users/{$student->id}")
            ->assertStatus(409)
            ->assertJsonPath(
                'message',
                'Akun yang memiliki lowongan atau lamaran tidak dapat dihapus. Nonaktifkan akun untuk menghentikan aksesnya.'
            );

        $this->assertDatabaseHas('users', ['id' => $student->id]);
        $this->assertDatabaseHas('student_profiles', ['id' => $profile->id]);
        $this->assertDatabaseHas('applications', ['id' => $application->id]);
    }

    public function test_admin_tidak_dapat_menghapus_akunnya_sendiri_dan_404_untuk_pengguna_tidak_ada(): void
    {
        $admin = User::factory()->admin()->create();
        $otherAdmin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->deleteJson("/api/admin/users/{$admin->id}")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Admin tidak dapat menghapus akunnya sendiri.');

        $this->assertDatabaseHas('users', ['id' => $admin->id]);

        $this->actingAs($admin)
            ->deleteJson('/api/admin/users/999999')
            ->assertNotFound()
            ->assertJsonPath('message', 'Data atau halaman tidak ditemukan.');

        $this->actingAs($admin)
            ->deleteJson("/api/admin/users/{$otherAdmin->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('users', ['id' => $otherAdmin->id]);
    }
}
