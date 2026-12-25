<?php

namespace App\Http\Controllers\Api\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\AdminCategory\IndexAdminCategoryRequest;
use App\Http\Requests\AdminCategory\SaveCategoryRequest;
use App\Http\Resources\AdminCategoryResource;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;

/**
 * Manajemen kategori lowongan oleh Admin (FR-23; CAT-01…CAT-04).
 */
class CategoryController extends Controller
{
    /**
     * CAT-01: daftar kategori urut nama, 10 per halaman, beserta jumlah
     * lowongan yang memakai kategori tersebut.
     */
    public function index(IndexAdminCategoryRequest $request): AnonymousResourceCollection
    {
        $categories = Category::query()
            ->withCount('jobs')
            ->orderBy('name')
            ->orderBy('id')
            ->paginate(10)
            ->withQueryString();

        return AdminCategoryResource::collection($categories);
    }

    /**
     * CAT-02: buat kategori baru; slug dibentuk dari nama dan dijaga unik.
     */
    public function store(SaveCategoryRequest $request): JsonResponse
    {
        $name = $request->validated('name');

        $category = Category::create([
            'name' => $name,
            'slug' => $this->uniqueSlug($name),
        ]);

        $category->loadCount('jobs');

        return (new AdminCategoryResource($category))
            ->response()
            ->setStatusCode(201);
    }

    /**
     * CAT-03: ubah nama kategori; slug ikut diperbarui dari nama baru.
     */
    public function update(SaveCategoryRequest $request, Category $category): AdminCategoryResource
    {
        $name = $request->validated('name');

        $category->update([
            'name' => $name,
            'slug' => $this->uniqueSlug($name, $category->id),
        ]);

        $category->loadCount('jobs');

        return new AdminCategoryResource($category);
    }

    /**
     * CAT-04: hapus kategori hanya bila belum dipakai lowongan (K-09);
     * kategori terpakai ditolak 409.
     */
    public function destroy(Category $category): Response
    {
        abort_if(
            $category->jobs()->exists(),
            409,
            'Kategori yang masih dipakai lowongan tidak dapat dihapus.'
        );

        $category->delete();

        return response()->noContent();
    }

    /**
     * Slug unik dari nama kategori; nama tanpa huruf/angka memakai "kategori"
     * sebagai dasar dan bentrokan diberi akhiran -2, -3, dst.
     */
    private function uniqueSlug(string $name, ?int $ignoreId = null): string
    {
        $base = Str::limit(Str::slug($name), 110, '');
        if ($base === '') {
            $base = 'kategori';
        }

        $slug = $base;
        $suffix = 2;

        while (
            Category::query()
                ->where('slug', $slug)
                ->when($ignoreId !== null, fn ($query) => $query->whereKeyNot($ignoreId))
                ->exists()
        ) {
            $slug = $base.'-'.$suffix++;
        }

        return $slug;
    }
}
