<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('sales', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_no')->unique();
            $table->foreignId('branch_id')->constrained();
            $table->foreignId('customer_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('user_id')->constrained(); // الكاشير
            $table->enum('type', ['pos', 'wholesale', 'return'])->default('pos');
            $table->enum('status', ['completed', 'pending', 'cancelled'])->default('completed');
            $table->decimal('subtotal', 14, 2)->default(0);
            $table->decimal('discount_amount', 14, 2)->default(0);
            $table->decimal('total', 14, 2)->default(0);
            $table->decimal('paid', 14, 2)->default(0);
            $table->decimal('change_returned', 14, 2)->default(0); // الباقي للعميل
            $table->decimal('remaining', 14, 2)->default(0);       // المتبقي (آجل)
            $table->text('notes')->nullable();
            $table->timestamp('sale_date')->useCurrent();
            $table->timestamps();
        });

        Schema::create('sale_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sale_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained();
            $table->decimal('quantity', 12, 3);
            $table->string('unit', 20)->default('piece');
            $table->decimal('unit_price', 12, 2);
            $table->decimal('discount_pct', 5, 2)->default(0); // خصم %
            $table->decimal('total_line', 12, 2);
            $table->decimal('cost_at_sale', 12, 2)->default(0); // تكلفة وقت البيع للأرباح
        });

        // طرق الدفع لكل فاتورة (قد تكون متعددة: نقدي + انستاباي)
        Schema::create('sale_payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('sale_id')->constrained()->cascadeOnDelete();
            $table->enum('method', ['cash', 'instapay', 'wallet', 'card', 'credit'])->default('cash');
            $table->decimal('amount', 14, 2);
            $table->foreignId('currency_id')->nullable()->constrained()->nullOnDelete();
            $table->decimal('exchange_rate', 10, 4)->default(1); // سعر الصرف وقت الدفع
            $table->string('reference')->nullable(); // رقم العملية
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('sale_payments');
        Schema::dropIfExists('sale_items');
        Schema::dropIfExists('sales');
    }
};
