<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('currencies', function (Blueprint $table) {
            $table->id();
            $table->string('code', 10)->unique(); // EGP, USD, EUR
            $table->string('name');
            $table->decimal('rate_to_egp', 10, 4)->default(1); // سعر الصرف للجنيه
            $table->boolean('is_base')->default(false);         // الجنيه المصري هو الأساس
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('currencies');
    }
};
