<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // المصاريف التشغيلية
        Schema::create('expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('branch_id')->constrained();
            $table->enum('category', [
                'salary', 'rent', 'utilities', 'transport',
                'commission', 'insurance', 'maintenance', 'other'
            ])->default('other');
            $table->string('description');
            $table->decimal('amount', 14, 2);
            $table->foreignId('user_id')->constrained();
            $table->date('expense_date');
            $table->timestamps();
        });

        // المسحوبات الشخصية
        Schema::create('withdrawals', function (Blueprint $table) {
            $table->id();
            $table->string('person_name');
            $table->decimal('amount', 14, 2);
            $table->enum('type', ['personal', 'loan', 'return'])->default('personal');
            $table->string('description')->nullable();
            $table->foreignId('branch_id')->constrained();
            $table->foreignId('user_id')->constrained();
            $table->date('withdrawal_date');
            $table->timestamps();
        });

        // الموظفون
        Schema::create('employees', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('phone', 20)->nullable();
            $table->string('position')->nullable();
            $table->foreignId('branch_id')->constrained();
            $table->decimal('salary', 10, 2)->default(0);
            $table->decimal('advance_balance', 12, 2)->default(0); // رصيد السلف
            $table->date('hire_date')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // سلف ومستحقات الموظفين
        Schema::create('employee_transactions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('employee_id')->constrained()->cascadeOnDelete();
            $table->enum('type', ['advance', 'deduction', 'salary_paid', 'bonus'])->default('advance');
            $table->decimal('amount', 12, 2);
            $table->string('description')->nullable();
            $table->foreignId('user_id')->constrained();
            $table->date('transaction_date');
            $table->timestamps();
        });

        // الجمعية / أقساط
        Schema::create('rotating_savings', function (Blueprint $table) {
            $table->id();
            $table->string('name'); // اسم الجمعية
            $table->string('member_name');
            $table->decimal('amount', 12, 2);
            $table->enum('type', ['payment', 'receipt'])->default('payment');
            $table->date('transaction_date');
            $table->text('notes')->nullable();
            $table->foreignId('user_id')->constrained();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rotating_savings');
        Schema::dropIfExists('employee_transactions');
        Schema::dropIfExists('employees');
        Schema::dropIfExists('withdrawals');
        Schema::dropIfExists('expenses');
    }
};
