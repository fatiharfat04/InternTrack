<?php

use App\Enums\EducationLevel;
use App\Enums\EducationStatus;
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('student_profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->enum('education_level', EducationLevel::values())->nullable();
            $table->enum('education_status', EducationStatus::values())->nullable();
            $table->string('institution')->nullable();
            $table->string('major')->nullable();
            $table->string('student_number', 50)->nullable();
            $table->unsignedTinyInteger('current_term')->nullable();
            $table->unsignedSmallInteger('graduation_year')->nullable();
            $table->decimal('grade_average', 5, 2)->nullable();
            $table->string('phone', 30)->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('student_profiles');
    }
};
