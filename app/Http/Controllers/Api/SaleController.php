<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Sale;
use App\Services\SaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SaleController extends Controller
{
    public function __construct(private SaleService $saleService) {}

    public function index(Request $request): JsonResponse
    {
        $sales = Sale::query()
            ->with(['branch', 'customer', 'user'])
            ->when($request->branch_id, fn($q, $b) => $q->where('branch_id', $b))
            ->when($request->customer_id, fn($q, $c) => $q->where('customer_id', $c))
            ->when($request->type, fn($q, $t) => $q->where('type', $t))
            ->when($request->from, fn($q, $d) => $q->whereDate('sale_date', '>=', $d))
            ->when($request->to,   fn($q, $d) => $q->whereDate('sale_date', '<=', $d))
            ->latest('sale_date')
            ->paginate($request->integer('per_page', 20));

        return response()->json($sales);
    }

    public function show(Sale $sale): JsonResponse
    {
        return response()->json(
            $sale->load('items.product', 'payments.currency', 'customer', 'branch', 'user')
        );
    }

    public function destroy(Sale $sale): JsonResponse
    {
        if ($sale->status === 'cancelled') {
            return response()->json(['message' => 'الفاتورة ملغاة بالفعل'], 422);
        }
        $sale->update(['status' => 'cancelled']);
        return response()->json(['message' => 'تم إلغاء الفاتورة']);
    }

    public function returnSale(Sale $sale): JsonResponse
    {
        if ($sale->status === 'cancelled') {
            return response()->json(['message' => 'الفاتورة ملغاة بالفعل'], 422);
        }

        $returnSale = $this->saleService->returnSale($sale, auth()->id());

        return response()->json([
            'message'    => 'تم المرتجع بنجاح',
            'invoice_no' => $returnSale->invoice_no,
        ]);
    }
}
