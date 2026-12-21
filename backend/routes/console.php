<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// D-04: penutupan otomatis lowongan yang melewati deadline. Kueri publik tetap
// menyaring lowongan kedaluwarsa sehingga daftar benar walau scheduler mati.
Schedule::command('jobs:close-expired')->daily();
