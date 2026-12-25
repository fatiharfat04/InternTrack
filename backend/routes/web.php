<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Symfony\Component\Mime\MimeTypes;

Route::get('/assets/{path}', function (string $path) {
    $assetsDir = realpath(base_path('../frontend/dist/assets'));
    $file = realpath(base_path('../frontend/dist/assets/'.$path));

    abort_unless(
        $assetsDir !== false
            && $file !== false
            && str_starts_with($file, $assetsDir.DIRECTORY_SEPARATOR)
            && is_file($file),
        404
    );

    $extension = strtolower(pathinfo($file, PATHINFO_EXTENSION));
    $mimeType = MimeTypes::getDefault()->getMimeTypes($extension)[0] ?? 'application/octet-stream';

    if (str_starts_with($mimeType, 'text/') || $mimeType === 'application/javascript') {
        $mimeType .= '; charset=utf-8';
    }

    return response()->file($file, ['Content-Type' => $mimeType]);
})->where('path', '.*');

// Sajikan build SPA (frontend/dist) untuk semua route non-API agar aplikasi
// dapat diakses langsung melalui server Laravel pada localhost:8000.
Route::get('/{any?}', function (Request $request) {
    if ($request->is('api', 'api/*', 'sanctum', 'sanctum/*', 'up')) {
        abort(404);
    }

    $index = base_path('../frontend/dist/index.html');

    abort_unless(
        is_file($index),
        503,
        'Frontend belum dibangun. Jalankan npm run build pada direktori frontend.'
    );

    return response()->file($index, ['Cache-Control' => 'no-cache']);
})->where('any', '^(?!api(?:/|$)|sanctum(?:/|$)|up$).*$');
