<?php

namespace Database\Seeders;

use App\Models\Category;
use Illuminate\Database\Seeder;

class CategorySeeder extends Seeder
{
    /**
     * Kategori awal (NFR-28). Admin dapat menambah/mengubah lewat UI-16.
     */
    public function run(): void
    {
        $categories = [
            ['name' => 'Teknologi Informasi', 'slug' => 'teknologi-informasi'],
            ['name' => 'Administrasi', 'slug' => 'administrasi'],
            ['name' => 'Pemasaran', 'slug' => 'pemasaran'],
            ['name' => 'Keuangan', 'slug' => 'keuangan'],
            ['name' => 'Desain', 'slug' => 'desain'],
            ['name' => 'Sumber Daya Manusia', 'slug' => 'sumber-daya-manusia'],
        ];

        foreach ($categories as $category) {
            Category::updateOrCreate(['slug' => $category['slug']], $category);
        }
    }
}
