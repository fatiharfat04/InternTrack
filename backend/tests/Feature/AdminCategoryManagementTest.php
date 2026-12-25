<?php

namespace Tests\Feature;

use App\Models\Category;
use App\Models\Job;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminCategoryManagementTest extends TestCase
{
    use RefreshDatabase;

    private const ORIGIN = 'http://localhost';

    protected function setUp(): void
    {
        parent::setUp();

        $this->withHeader('Origin', self::ORIGIN);
    }

    /**
     * @return array{0: User, 1: Category}
     */
    private function categoryWithJobs(string $name, int $jobs = 0): array
    {
        $admin = User::factory()->admin()->create();
        $category = Category::factory()->create(['name' => $name]);

        if ($jobs > 0) {
            Job::factory()->count($jobs)->create(['category_id' => $category->id]);
        }

        return [$admin, $category->refresh()];
    }

    public function test_tamu_role_selain_admin_dan_akun_nonaktif_ditolak(): void
    {
        [, $category] = $this->categoryWithJobs('Desain');

        $this->getJson('/api/admin/categories')->assertUnauthorized();
        $this->postJson('/api/admin/categories', ['name' => 'Baru'])->assertUnauthorized();
        $this->putJson("/api/admin/categories/{$category->id}", ['name' => 'Ubah'])->assertUnauthorized();
        $this->deleteJson("/api/admin/categories/{$category->id}")->assertUnauthorized();

        $student = User::factory()->student()->create();
        $companyUser = User::factory()->company()->create();

        foreach ([$student, $companyUser] as $user) {
            $this->actingAs($user)->getJson('/api/admin/categories')->assertForbidden();
            $this->actingAs($user)
                ->postJson('/api/admin/categories', ['name' => 'Baru'])
                ->assertForbidden();
            $this->actingAs($user)
                ->putJson("/api/admin/categories/{$category->id}", ['name' => 'Ubah'])
                ->assertForbidden();
            $this->actingAs($user)
                ->deleteJson("/api/admin/categories/{$category->id}")
                ->assertForbidden();
        }

        $inactiveAdmin = User::factory()->admin()->inactive()->create();

        $this->actingAs($inactiveAdmin)
            ->getJson('/api/admin/categories')
            ->assertUnauthorized()
            ->assertJsonPath('message', 'Akun Anda dinonaktifkan. Hubungi administrator.');
        $this->actingAs($inactiveAdmin)
            ->postJson('/api/admin/categories', ['name' => 'Baru'])
            ->assertUnauthorized();

        $this->assertDatabaseHas('categories', ['name' => 'Desain']);
        $this->assertDatabaseMissing('categories', ['name' => 'Baru']);
    }

    public function test_daftar_kategori_urut_nama_dengan_jumlah_pemakaian_dan_bentuk_resource(): void
    {
        $admin = User::factory()->admin()->create();
        Category::factory()->create(['name' => 'Pemasaran', 'slug' => 'pemasaran']);
        $desain = Category::factory()->create(['name' => 'Desain', 'slug' => 'desain']);
        Category::factory()->create(['name' => 'Keuangan', 'slug' => 'keuangan']);
        Job::factory()->count(2)->create(['category_id' => $desain->id]);

        $response = $this->actingAs($admin)
            ->getJson('/api/admin/categories')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonPath('data.0.name', 'Desain')
            ->assertJsonPath('data.0.slug', 'desain')
            ->assertJsonPath('data.0.jobs_count', 2)
            ->assertJsonPath('data.1.name', 'Keuangan')
            ->assertJsonPath('data.1.jobs_count', 0)
            ->assertJsonPath('data.2.name', 'Pemasaran')
            ->assertJsonPath('data.2.jobs_count', 0)
            ->assertJsonPath('meta.total', 3)
            ->assertJsonPath('meta.current_page', 1)
            ->assertJsonPath('meta.per_page', 10);

        $this->assertSame(
            ['id', 'name', 'slug', 'jobs_count'],
            array_keys($response->json('data.0'))
        );
    }

    public function test_daftar_kategori_dipaginasi_sepuluh_per_halaman(): void
    {
        $admin = User::factory()->admin()->create();

        foreach (range(1, 11) as $index) {
            Category::factory()->create([
                'name' => sprintf('Kategori %02d', $index),
                'slug' => sprintf('kategori-%02d', $index),
            ]);
        }

        $this->actingAs($admin)
            ->getJson('/api/admin/categories')
            ->assertOk()
            ->assertJsonCount(10, 'data')
            ->assertJsonPath('data.0.name', 'Kategori 01')
            ->assertJsonPath('meta.total', 11)
            ->assertJsonPath('meta.last_page', 2);

        $this->actingAs($admin)
            ->getJson('/api/admin/categories?page=2')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.name', 'Kategori 11')
            ->assertJsonPath('meta.current_page', 2);

        $this->actingAs($admin)
            ->getJson('/api/admin/categories?page=0')
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['page']);
    }

    public function test_membuat_kategori_memangkas_nama_dan_membentuk_slug_unik(): void
    {
        $admin = User::factory()->admin()->create();

        $response = $this->actingAs($admin)
            ->postJson('/api/admin/categories', ['name' => '  Pengembangan Web  '])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Pengembangan Web')
            ->assertJsonPath('data.slug', 'pengembangan-web')
            ->assertJsonPath('data.jobs_count', 0);

        $this->assertSame(
            ['id', 'name', 'slug', 'jobs_count'],
            array_keys($response->json('data'))
        );
        $this->assertDatabaseHas('categories', [
            'name' => 'Pengembangan Web',
            'slug' => 'pengembangan-web',
        ]);

        $this->actingAs($admin)
            ->postJson('/api/admin/categories', ['name' => 'Pengembangan-Web'])
            ->assertCreated()
            ->assertJsonPath('data.name', 'Pengembangan-Web')
            ->assertJsonPath('data.slug', 'pengembangan-web-2');

        $this->assertDatabaseHas('categories', ['slug' => 'pengembangan-web-2']);
    }

    public function test_membuat_kategori_menolak_nama_kosong_terlalu_panjang_dan_duplikat(): void
    {
        $admin = User::factory()->admin()->create();
        Category::factory()->create(['name' => 'Desain', 'slug' => 'desain']);

        $this->actingAs($admin)
            ->postJson('/api/admin/categories', [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Nama kategori wajib diisi.']);

        $this->actingAs($admin)
            ->postJson('/api/admin/categories', ['name' => '   '])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Nama kategori wajib diisi.']);

        $this->actingAs($admin)
            ->postJson('/api/admin/categories', ['name' => ['Desain']])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Nama kategori harus berupa teks.']);

        $this->actingAs($admin)
            ->postJson('/api/admin/categories', ['name' => str_repeat('a', 101)])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Nama kategori maksimal 100 karakter.']);

        $this->actingAs($admin)
            ->postJson('/api/admin/categories', ['name' => '  Desain  '])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Nama kategori sudah digunakan.']);

        $this->assertDatabaseCount('categories', 1);
    }

    public function test_slug_kategori_tanpa_huruf_atau_angka_memakai_dasar_kategori(): void
    {
        $admin = User::factory()->admin()->create();

        $this->actingAs($admin)
            ->postJson('/api/admin/categories', ['name' => '!!!'])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'kategori');

        $this->actingAs($admin)
            ->postJson('/api/admin/categories', ['name' => '???'])
            ->assertCreated()
            ->assertJsonPath('data.slug', 'kategori-2');
    }

    public function test_mengubah_kategori_memperbarui_nama_slug_dan_mempertahankan_pemakaian(): void
    {
        [$admin, $category] = $this->categoryWithJobs('Desain', 3);
        Category::factory()->create(['name' => 'Pemasaran', 'slug' => 'pemasaran']);

        $this->actingAs($admin)
            ->putJson("/api/admin/categories/{$category->id}", ['name' => '  Desain Grafis  '])
            ->assertOk()
            ->assertJsonPath('data.id', $category->id)
            ->assertJsonPath('data.name', 'Desain Grafis')
            ->assertJsonPath('data.slug', 'desain-grafis')
            ->assertJsonPath('data.jobs_count', 3);

        $this->assertDatabaseHas('categories', [
            'id' => $category->id,
            'name' => 'Desain Grafis',
            'slug' => 'desain-grafis',
        ]);

        $this->actingAs($admin)
            ->putJson("/api/admin/categories/{$category->id}", ['name' => 'Desain Grafis'])
            ->assertOk()
            ->assertJsonPath('data.slug', 'desain-grafis')
            ->assertJsonPath('data.jobs_count', 3);

        $this->actingAs($admin)
            ->putJson("/api/admin/categories/{$category->id}", ['name' => 'Pemasaran'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Nama kategori sudah digunakan.']);

        $this->actingAs($admin)
            ->putJson("/api/admin/categories/{$category->id}", [])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['name' => 'Nama kategori wajib diisi.']);

        $this->actingAs($admin)
            ->putJson('/api/admin/categories/999999', ['name' => 'Tidak Ada'])
            ->assertNotFound()
            ->assertJsonPath('message', 'Data atau halaman tidak ditemukan.');
    }

    public function test_menghapus_kategori_tidak_terpakai_dan_menolak_kategori_terpakai(): void
    {
        $admin = User::factory()->admin()->create();
        $unused = Category::factory()->create(['name' => 'Arsip', 'slug' => 'arsip']);
        $used = Category::factory()->create(['name' => 'Keuangan', 'slug' => 'keuangan']);
        $job = Job::factory()->create(['category_id' => $used->id]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/categories/{$used->id}")
            ->assertStatus(409)
            ->assertJsonPath('message', 'Kategori yang masih dipakai lowongan tidak dapat dihapus.');

        $this->assertDatabaseHas('categories', ['id' => $used->id]);
        $this->assertDatabaseHas('jobs', ['id' => $job->id]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/categories/{$unused->id}")
            ->assertNoContent();

        $this->assertDatabaseMissing('categories', ['id' => $unused->id]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/categories/{$unused->id}")
            ->assertNotFound();

        $this->actingAs($admin)
            ->deleteJson('/api/admin/categories/999999')
            ->assertNotFound();
    }
}
