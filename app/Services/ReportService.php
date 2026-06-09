<?php

namespace App\Services;

use App\Models\{Sale, Purchase, CashTransaction, Expense, Inventory};
use Illuminate\Support\Carbon;
use Illuminate\Support\Collection;

class ReportService
{
    /**
     * ملخص مالي يومي / شهري
     */
    public function summary(string $from, string $to, ?int $branchId = null): array
    {
        $salesQ = Sale::query()
            ->whereBetween('sale_date', [$from . ' 00:00:00', $to . ' 23:59:59'])
            ->where('status', 'completed')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        $purchasesQ = Purchase::query()
            ->whereBetween('purchase_date', [$from, $to])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        $expensesQ = Expense::query()
            ->whereBetween('expense_date', [$from, $to])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId));

        $totalSales     = (float) $salesQ->sum('total');
        $totalPaid      = (float) $salesQ->sum('paid');
        $totalRemaining = (float) $salesQ->sum('remaining');
        $costOfGoods    = (float) $salesQ->with('items')
            ->get()
            ->flatMap->items
            ->sum(fn($i) => $i->quantity * $i->cost_at_sale);

        $totalPurchases = (float) $purchasesQ->sum('total');
        $totalExpenses  = (float) $expensesQ->sum('amount');

        return [
            'period'          => ['from' => $from, 'to' => $to],
            'branch_id'       => $branchId,
            'sales' => [
                'total'     => $totalSales,
                'paid'      => $totalPaid,
                'remaining' => $totalRemaining,
                'count'     => $salesQ->count(),
            ],
            'cost_of_goods'   => $costOfGoods,
            'gross_profit'    => $totalSales - $costOfGoods,
            'expenses'        => $totalExpenses,
            'purchases'       => $totalPurchases,
            'net_profit'      => $totalSales - $costOfGoods - $totalExpenses,
        ];
    }

    /**
     * كشف حساب عميل
     */
    public function customerStatement(int $customerId, string $from, string $to): array
    {
        $sales = Sale::with('items.product', 'payments')
            ->where('customer_id', $customerId)
            ->whereBetween('sale_date', [$from . ' 00:00:00', $to . ' 23:59:59'])
            ->orderBy('sale_date')
            ->get();

        $balance = 0;
        $rows    = [];

        foreach ($sales as $sale) {
            $balance += $sale->remaining;
            $rows[] = [
                'date'        => $sale->sale_date->format('Y-m-d'),
                'invoice'     => $sale->invoice_no,
                'debit'       => $sale->remaining,
                'credit'      => $sale->paid,
                'balance'     => $balance,
                'description' => 'فاتورة بيع',
            ];
        }

        return [
            'customer_id' => $customerId,
            'period'      => ['from' => $from, 'to' => $to],
            'rows'        => $rows,
            'total_debit' => collect($rows)->sum('debit'),
            'total_credit'=> collect($rows)->sum('credit'),
            'final_balance' => $balance,
        ];
    }

    /**
     * تقرير المخزون الحالي
     */
    public function stockReport(?int $branchId = null): Collection
    {
        return Inventory::with('product.category', 'branch')
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->where('quantity_on_hand', '>', 0)
            ->orderBy('quantity_on_hand')
            ->get()
            ->map(fn($inv) => [
                'product'     => $inv->product->name,
                'sku'         => $inv->product->sku,
                'barcode'     => $inv->product->barcode,
                'branch'      => $inv->branch->name,
                'qty'         => $inv->quantity_on_hand,
                'unit'        => $inv->product->unit,
                'avg_cost'    => $inv->avg_cost,
                'total_value' => round($inv->quantity_on_hand * $inv->avg_cost, 2),
                'alert'       => $inv->quantity_on_hand <= $inv->min_stock_alert,
            ]);
    }

    /**
     * تقرير المبيعات اليومية للكاشير
     */
    public function dailyCashierReport(int $branchId, string $date): array
    {
        $sales = Sale::with('payments')
            ->where('branch_id', $branchId)
            ->whereDate('sale_date', $date)
            ->where('status', 'completed')
            ->get();

        $byMethod = $sales->flatMap->payments
            ->groupBy('method')
            ->map(fn($group) => round($group->sum('amount'), 2));

        return [
            'date'       => $date,
            'branch_id'  => $branchId,
            'invoices'   => $sales->count(),
            'total'      => round($sales->sum('total'), 2),
            'by_method'  => $byMethod,
            'cash'       => $byMethod['cash'] ?? 0,
            'instapay'   => $byMethod['instapay'] ?? 0,
            'wallet'     => $byMethod['wallet'] ?? 0,
            'credit'     => round($sales->sum('remaining'), 2),
        ];
    }
}
