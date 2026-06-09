<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // الجدول الأساسي أُنشئ بالفعل في 0001_01_01_000000
        // نضيف الحقول الخاصة بالمحل فقط
        Schema::table('users', function (Blueprint $table) {
            $table->string('username')->unique()->after('name');
            $table->enum('role', ['admin', 'cashier', 'accountant', 'warehouse'])->default('cashier')->after('username');
            $table->foreignId('branch_id')->nullable()->constrained()->nullOnDelete()->after('role');
            $table->boolean('is_active')->default(true)->after('branch_id');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['branch_id']);
            $table->dropColumn(['username', 'role', 'branch_id', 'is_active']);
        });
    }
};
