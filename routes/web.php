<?php

use App\Http\Controllers\Accounting\CustomersController;
use App\Http\Controllers\Accounting\InventoryController;
use App\Http\Controllers\Accounting\ProductsController;
use App\Http\Controllers\Accounting\PurchaseController;
use App\Http\Controllers\Accounting\SuppliersController;
use App\Http\Controllers\DashboardController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    if (auth()->check()) {
        return redirect()->route('dashboard');
    }

    return redirect()->route('login');
})->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    Route::inertia('pos', 'modules/coming-soon', [
        'title' => 'نقطة البيع (POS)',
        'description' => 'البحث عن المنتجات وإتمام البيع عبر واجهات الـ API المحمية.',
        'endpoints' => ['GET /api/pos/search', 'POST /api/pos/checkout', 'GET /api/pos/receipt/{sale}'],
    ])->name('pos.index');

    Route::get('accounting/products', [ProductsController::class, 'index'])
        ->name('accounting.products');
    Route::post('accounting/products', [ProductsController::class, 'store'])
        ->name('accounting.products.store');
    Route::get('accounting/products/{product}', [ProductsController::class, 'show'])
        ->name('accounting.products.show');
    Route::put('accounting/products/{product}', [ProductsController::class, 'update'])
        ->name('accounting.products.update');

    Route::inertia('accounting/sales', 'modules/coming-soon', [
        'title' => 'المبيعات',
        'description' => 'عرض الفواتير والمرتجعات.',
        'endpoints' => ['GET /api/sales', 'POST /api/sales/{sale}/return'],
    ])->name('accounting.sales');

    Route::get('accounting/purchases', [PurchaseController::class, 'index'])->name('accounting.purchases');
    Route::get('accounting/purchases/create', [PurchaseController::class, 'create'])->name('accounting.purchases.create');
    Route::post('accounting/purchases', [PurchaseController::class, 'store'])->name('accounting.purchases.store');
    Route::post('accounting/purchases/payment', [PurchaseController::class, 'storePayment'])->name('accounting.purchases.payment');

    Route::get('accounting/customers', [CustomersController::class, 'index'])
        ->name('accounting.customers');
    Route::post('accounting/customers', [CustomersController::class, 'store'])
        ->name('accounting.customers.store');
    Route::put('accounting/customers/{customer}', [CustomersController::class, 'update'])
        ->name('accounting.customers.update');
    Route::get('accounting/customers/{customer}/statement', [CustomersController::class, 'statement'])
        ->name('accounting.customers.statement');

    Route::get('accounting/suppliers', [SuppliersController::class, 'index'])
        ->name('accounting.suppliers');
    Route::post('accounting/suppliers', [SuppliersController::class, 'store'])
        ->name('accounting.suppliers.store');
    Route::put('accounting/suppliers/{supplier}', [SuppliersController::class, 'update'])
        ->name('accounting.suppliers.update');
    Route::get('accounting/suppliers/{supplier}/ledger', [SuppliersController::class, 'ledger'])
        ->name('accounting.suppliers.ledger');

    Route::get('accounting/inventory', [InventoryController::class, 'index'])
        ->name('accounting.inventory');
    Route::post('accounting/inventory/adjust', [InventoryController::class, 'adjust'])
        ->name('accounting.inventory.adjust');
    Route::post('accounting/inventory/transfer', [InventoryController::class, 'transfer'])
        ->name('accounting.inventory.transfer');

    Route::inertia('accounting/reports', 'modules/coming-soon', [
        'title' => 'التقارير',
        'description' => 'ملخصات مالية وتقارير المخزون والأرباح.',
        'endpoints' => ['GET /api/reports/summary', 'GET /api/reports/daily-cashier', '…'],
    ])->name('accounting.reports');
});

require __DIR__.'/settings.php';
