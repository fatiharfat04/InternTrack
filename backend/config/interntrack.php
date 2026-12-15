<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Akun Admin Awal
    |--------------------------------------------------------------------------
    |
    | Admin tidak dapat mendaftar melalui registrasi publik (BR-01/K-11).
    | Akun dibuat oleh AdminSeeder dari nilai di bawah ini.
    |
    */

    'admin' => [
        'name' => env('ADMIN_NAME', 'Administrator InternTrack'),
        'email' => env('ADMIN_EMAIL', 'admin@interntrack.local'),
        'password' => env('ADMIN_PASSWORD', 'Admin#12345'),
    ],

];
