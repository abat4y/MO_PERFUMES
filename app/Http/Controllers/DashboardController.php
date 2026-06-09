<?php

namespace App\Http\Controllers;

use App\Models\Branch;
use App\Models\Customer;
use App\Models\Inventory;
use App\Models\Product;
use App\Models\Supplier;
use App\Services\ReportService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request, ReportService $report): Response
    {
        $user = $request->user();
        $branchId = $user->branch_id;

        $today = now()->toDateString();
        $monthStart = now()->startOfMonth()->toDateString();
        $monthEnd = now()->toDateString();

        $todaySummary = $report->summary($today, $today, $branchId);
        $monthSummary = $report->summary($monthStart, $monthEnd, $branchId);

        $lowStockQuery = Inventory::query()
            ->whereColumn('quantity_on_hand', '<=', 'min_stock_alert')
            ->where('min_stock_alert', '>', 0);

        if ($branchId) {
            $lowStockQuery->where('branch_id', $branchId);
        }

        $branches = Branch::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name', 'type']);

        return Inertia::render('dashboard', [
            'stats' => [
                'today' => $todaySummary,
                'month' => $monthSummary,
                'counts' => [
                    'products' => Product::query()->where('is_active', true)->count(),
                    'customers' => Customer::query()->where('is_active', true)->count(),
                    'suppliers' => Supplier::query()->where('is_active', true)->count(),
                    'low_stock_skus' => (clone $lowStockQuery)->count(),
                ],
            ],
            'branches' => $branches,
            'filterBranchId' => $branchId,
        ]);
    }
}
