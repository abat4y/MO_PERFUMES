<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // حركات الخزنة اليومية
        Schema::create('cash_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained();
            $table->enum('direction', ['in', 'out']);
            $table->enum('method', ['cash', 'instapay', 'wallet', 'card', 'transfer'])->default('cash');
            $table->decimal('amount', 14, 2);
            $table->foreignId('currency_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('exchange_rate', 10, 4)->default(1);
            $table->decimal('amount_in_egp', 14, 2); // المبلغ بالجنيه دائمًا
            // مصدر العملية
            $table->string('reference_type')->nullable(); // sale, purchase, expense, supplier_payment
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->string('description')->nullable();
            $table->foreignId('user_id')->constrained();
            $table->timestamp('transaction_date');
            $table->timestamps();

            $table->index(['reference_type', 'reference_id']);
        });

        // دفتر الأستاذ العام (يتتبع رصيد كل عميل / مورد)
        Schema::create('account_ledger', function (Blueprint $table) {
            $table->id();
            $table->morphs('entity'); // customer أو supplier
            $table->decimal('debit', 14, 2)->default(0);   // مدين
            $table->decimal('credit', 14, 2)->default(0);  // دائن
            $table->decimal('balance', 14, 2)->default(0); // رصيد بعد العملية
            $table->string('reference_type')->nullable();
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->string('description')->nullable();
            $table->foreignId('user_id')->constrained();
            $table->timestamp('entry_date');
            $table->timestamps();

            $table->index(['reference_type', 'reference_id']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('account_ledger');
        Schema::dropIfExists('cash_transactions');
    }
};
