<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AccountLedger;
use App\Models\Customer;
use App\Models\Expense;
use App\Models\Purchase;
use App\Models\Sale;
use App\Models\Supplier;
use App\Services\ReportService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function __construct(private ReportService $reportService) {}

    /**
     * ملخص مالي (مبيعات / مشتريات / مصاريف / أرباح)
     * GET /api/reports/summary?from=2024-01-01&to=2024-01-31&branch_id=1
     */
    public function summary(Request $request): JsonResponse
    {
        $request->validate([
            'from'      => 'required|date',
            'to'        => 'required|date|after_or_equal:from',
            'branch_id' => 'nullable|exists:branches,id',
        ]);

        $data = $this->reportService->summary(
            $request->from,
            $request->to,
            $request->integer('branch_id') ?: null
        );

        return response()->json($data);
    }

    /**
     * تقرير الكاشير اليومي
     * GET /api/reports/daily-cashier?branch_id=1&date=2024-01-15
     */
    public function dailyCashier(Request $request): JsonResponse
    {
        $request->validate([
            'branch_id' => 'required|exists:branches,id',
            'date'      => 'required|date',
        ]);

        $data = $this->reportService->dailyCashierReport(
            $request->integer('branch_id'),
            $request->date
        );

        return response()->json($data);
    }

    /**
     * تقرير المخزون الحالي
     * GET /api/reports/stock?branch_id=1
     */
    public function stock(Request $request): JsonResponse
    {
        $data = $this->reportService->stockReport(
            $request->integer('branch_id') ?: null
        );

        $totalValue = $data->sum('total_value');

        return response()->json([
            'branch_id'   => $request->branch_id,
            'total_items' => $data->count(),
            'total_value' => round($totalValue, 2),
            'items'       => $data,
        ]);
    }

    /**
     * تقرير الأرباح والخسائر
     * GET /api/reports/profit-loss?from=2024-01-01&to=2024-12-31&branch_id=1
     */
    public function profitLoss(Request $request): JsonResponse
    {
        $request->validate([
            'from'      => 'required|date',
            'to'        => 'required|date|after_or_equal:from',
            'branch_id' => 'nullable|exists:branches,id',
        ]);

        $branchId = $request->integer('branch_id') ?: null;
        $from     = $request->from;
        $to       = $request->to;

        // مبيعات
        $salesQ = Sale::query()
            ->whereBetween('sale_date', ["{$from} 00:00:00", "{$to} 23:59:59"])
            ->where('status', 'completed')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        $totalSales  = (float) $salesQ->sum('total');
        $costOfGoods = (float) $salesQ->with('items')->get()
            ->flatMap->items
            ->sum(fn($i) => $i->quantity * $i->cost_at_sale);

        // مشتريات
        $totalPurchases = (float) Purchase::query()
            ->whereBetween('purchase_date', [$from, $to])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->sum('total');

        // مصاريف
        $expensesBreakdown = Expense::query()
            ->whereBetween('expense_date', [$from, $to])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->selectRaw('category, SUM(amount) as total')
            ->groupBy('category')
            ->orderByDesc('total')
            ->get();

        $totalExpenses = $expensesBreakdown->sum('total');

        $grossProfit = $totalSales - $costOfGoods;
        $netProfit   = $grossProfit - $totalExpenses;

        return response()->json([
            'period'     => ['from' => $from, 'to' => $to],
            'branch_id'  => $branchId,
            'revenue' => [
                'sales'      => $totalSales,
                'cost'       => $costOfGoods,
                'gross'      => $grossProfit,
                'margin_pct' => $totalSales > 0
                    ? round($grossProfit / $totalSales * 100, 2)
                    : 0,
            ],
            'expenses' => [
                'total'     => $totalExpenses,
                'breakdown' => $expensesBreakdown,
            ],
            'purchases'  => $totalPurchases,
            'net_profit' => $netProfit,
        ]);
    }

    /**
     * كشف حساب عميل
     * GET /api/reports/customer/{id}?from=2024-01-01&to=2024-12-31
     */
    public function customerStatement(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'from' => 'required|date',
            'to'   => 'required|date|after_or_equal:from',
        ]);

        $customer = Customer::findOrFail($id);

        // حركات دفتر الأستاذ
        $ledger = AccountLedger::query()
            ->where('entity_type', 'customer')
            ->where('entity_id', $id)
            ->whereBetween('entry_date', ["{$request->from} 00:00:00", "{$request->to} 23:59:59"])
            ->orderBy('entry_date')
            ->get();

        // المبيعات في الفترة
        $sales = Sale::with('items.product', 'payments')
            ->where('customer_id', $id)
            ->whereBetween('sale_date', ["{$request->from} 00:00:00", "{$request->to} 23:59:59"])
            ->orderBy('sale_date')
            ->get();

        return response()->json([
            'customer'      => $customer,
            'period'        => ['from' => $request->from, 'to' => $request->to],
            'current_balance' => $customer->balance,
            'ledger'        => $ledger,
            'sales'         => $sales,
            'total_sales'   => $sales->sum('total'),
            'total_paid'    => $sales->sum('paid'),
            'total_due'     => $sales->sum('remaining'),
        ]);
    }

    /**
     * كشف حساب مورد
     * GET /api/reports/supplier/{id}?from=2024-01-01&to=2024-12-31
     */
    public function supplierStatement(Request $request, int $id): JsonResponse
    {
        $request->validate([
            'from' => 'required|date',
            'to'   => 'required|date|after_or_equal:from',
        ]);

        $supplier = Supplier::findOrFail($id);

        // حركات دفتر الأستاذ للمورد
        $ledger = AccountLedger::query()
            ->where('entity_type', 'supplier')
            ->where('entity_id', $id)
            ->whereBetween('entry_date', ["{$request->from} 00:00:00", "{$request->to} 23:59:59"])
            ->orderBy('entry_date')
            ->get();

        // المشتريات في الفترة
        $purchases = Purchase::with('items.product')
            ->where('supplier_id', $id)
            ->whereBetween('purchase_date', [$request->from, $request->to])
            ->orderBy('purchase_date')
            ->get();

        return response()->json([
            'supplier'        => $supplier,
            'period'          => ['from' => $request->from, 'to' => $request->to],
            'current_balance' => $supplier->balance,
            'ledger'          => $ledger,
            'purchases'       => $purchases,
            'total_purchases' => $purchases->sum('total'),
            'total_paid'      => $purchases->sum('paid'),
            'total_due'       => $purchases->sum('remaining'),
        ]);
    }
}
