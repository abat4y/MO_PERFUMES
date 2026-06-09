<?php

use App\Http\Controllers\Api\AuthTokenController;
use App\Http\Controllers\Api\BarcodeController;
use App\Http\Controllers\Api\CustomerController;
use App\Http\Controllers\Api\InventoryController;
use App\Http\Controllers\Api\ProductController;
use App\Http\Controllers\Api\PurchaseController;
use App\Http\Controllers\Api\ReportController;
use App\Http\Controllers\Api\SaleController;
use App\Http\Controllers\Api\SupplierController;
use App\Http\Controllers\POS\POSController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| API Routes - نظام محاسبة محل العطور
|--------------------------------------------------------------------------
*/

Route::post('auth/token', [AuthTokenController::class, 'store'])->middleware('throttle:login');

Route::middleware(['auth:sanctum'])->group(function () {
    Route::delete('auth/token', [AuthTokenController::class, 'destroy']);

    // ── كاشير / POS ─────────────────────────────────────────────────────
    Route::prefix('pos')->group(function () {
        Route::get('search',        [POSController::class, 'searchProduct']); // بحث بالباركود أو الاسم
        Route::post('checkout',     [POSController::class, 'checkout']);      // إتمام البيع
        Route::get('receipt/{sale}',[POSController::class, 'receipt']);       // إيصال فاتورة
    });

    // ── المنتجات والباركود ──────────────────────────────────────────────
    Route::apiResource('products', ProductController::class);
    Route::prefix('products')->group(function () {
        Route::get('{product}/barcodes',          [BarcodeController::class, 'index']);
        Route::post('{product}/barcodes/generate',[BarcodeController::class, 'generate']); // توليد باركود
        Route::get('{product}/label',             [BarcodeController::class, 'printLabel']); // طباعة ملصق
    });

    // ── المبيعات ────────────────────────────────────────────────────────
    Route::apiResource('sales', SaleController::class)->only(['index', 'show', 'destroy']);
    Route::post('sales/{sale}/return', [SaleController::class, 'returnSale']);

    // ── المشتريات ───────────────────────────────────────────────────────
    Route::apiResource('purchases', PurchaseController::class);
    Route::post('supplier-payments', [PurchaseController::class, 'storePayment']);

    // ── العملاء والموردون ───────────────────────────────────────────────
    Route::apiResource('customers', CustomerController::class);
    Route::get('customers/{customer}/statement', [CustomerController::class, 'statement']);

    Route::apiResource('suppliers', SupplierController::class);
    Route::get('suppliers/{supplier}/ledger',    [SupplierController::class, 'ledger']);

    // ── المخزون ─────────────────────────────────────────────────────────
    Route::get('inventory',                     [InventoryController::class, 'index']);
    Route::get('inventory/low-stock',           [InventoryController::class, 'lowStock']);
    Route::post('inventory/adjust',             [InventoryController::class, 'adjust']);
    Route::post('inventory/transfer',           [InventoryController::class, 'transfer']);

    // ── التقارير ────────────────────────────────────────────────────────
    Route::prefix('reports')->group(function () {
        Route::get('summary',         [ReportController::class, 'summary']);          // ملخص مالي
        Route::get('daily-cashier',   [ReportController::class, 'dailyCashier']);     // تقرير الكاشير اليومي
        Route::get('stock',           [ReportController::class, 'stock']);            // تقرير المخزون
        Route::get('profit-loss',     [ReportController::class, 'profitLoss']);       // أرباح وخسائر
        Route::get('customer/{id}',   [ReportController::class, 'customerStatement']); // كشف حساب عميل
        Route::get('supplier/{id}',   [ReportController::class, 'supplierStatement']); // كشف حساب مورد
    });

});
