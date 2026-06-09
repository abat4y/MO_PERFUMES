<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('product_categories', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->foreignId('parent_id')->nullable()->constrained('product_categories')->nullOnDelete();
            $table->timestamps();
        });

        Schema::create('products', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('name_ar')->nullable();
            $table->string('sku')->unique()->nullable();          // كود المنتج
            $table->string('barcode')->nullable()->index();       // باركود رئيسي
            $table->foreignId('category_id')->nullable()->constrained('product_categories')->nullOnDelete();
            $table->foreignId('supplier_id')->nullable()->constrained('suppliers')->nullOnDelete();
            $table->enum('unit', ['piece', 'ml', 'gram', 'box', 'kg'])->default('piece');
            $table->decimal('cost_price', 12, 2)->default(0);    // سعر التكلفة
            $table->decimal('selling_price', 12, 2)->default(0); // سعر البيع الافتراضي
            $table->decimal('wholesale_price', 12, 2)->default(0); // سعر الجملة
            $table->string('image')->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        // باركودات إضافية لنفس المنتج (منتج قد يكون له أكثر من باركود)
        Schema::create('product_barcodes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('product_id')->constrained()->cascadeOnDelete();
            $table->string('barcode')->unique();
            $table->enum('barcode_type', ['EAN13', 'EAN8', 'CODE128', 'QR'])->default('EAN13');
            $table->boolean('is_primary')->default(false);
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('product_barcodes');
        Schema::dropIfExists('products');
        Schema::dropIfExists('product_categories');
    }
};
