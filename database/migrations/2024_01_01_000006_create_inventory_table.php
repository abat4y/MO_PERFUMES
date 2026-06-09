<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // رصيد المخزون لكل منتج في كل فرع/مخزن
        Schema::create('inventory', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->foreignId('branch_id')->constrained()->cascadeOnDelete();
            $table->decimal('quantity_on_hand', 12, 3)->default(0);
            $table->decimal('min_stock_alert', 12, 3)->default(0); // حد التنبيه
            $table->decimal('avg_cost', 12, 2)->default(0);        // متوسط التكلفة (FIFO)
            $table->timestamp('last_updated')->nullable();
            $table->unique(['product_id', 'branch_id']);
            $table->timestamps();
        });

        // كل حركة مخزنية (شراء، بيع، تحويل، تعديل)
        Schema::create('inventory_movements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained();
            $table->foreignId('branch_id')->constrained();
            $table->enum('type', [
                'purchase_in',   // استلام مشتريات
                'sale_out',      // بيع
                'transfer_in',   // تحويل وارد
                'transfer_out',  // تحويل صادر
                'adjustment',    // تعديل جرد
                'return_in',     // مرتجع من عميل
                'return_out',    // مرتجع لمورد
            ]);
            $table->decimal('quantity', 12, 3);
            $table->decimal('unit_cost', 12, 2)->default(0);
            $table->decimal('quantity_before', 12, 3)->default(0);
            $table->decimal('quantity_after', 12, 3)->default(0);
            $table->string('reference_type')->nullable(); // sale, purchase, transfer
            $table->unsignedBigInteger('reference_id')->nullable();
            $table->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $table->text('notes')->nullable();
            $table->timestamp('moved_at')->useCurrent();
            $table->timestamps();

            $table->index(['reference_type', 'reference_id']);
        });

        // تحويلات بين الفروع والمخزن
        Schema::create('stock_transfers', function (Blueprint $table) {
            $table->id();
            $table->string('transfer_no')->unique();
            $table->foreignId('from_branch_id')->constrained('branches');
            $table->foreignId('to_branch_id')->constrained('branches');
            $table->enum('status', ['pending', 'approved', 'received', 'cancelled'])->default('pending');
            $table->foreignId('created_by')->constrained('users');
            $table->foreignId('approved_by')->nullable()->constrained('users');
            $table->text('notes')->nullable();
            $table->timestamps();
        });

        Schema::create('stock_transfer_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transfer_id')->constrained('stock_transfers')->cascadeOnDelete();
            $table->foreignId('product_id')->constrained();
            $table->decimal('quantity', 12, 3);
            $table->decimal('quantity_received', 12, 3)->default(0);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_transfer_items');
        Schema::dropIfExists('stock_transfers');
        Schema::dropIfExists('inventory_movements');
        Schema::dropIfExists('inventory');
    }
};
