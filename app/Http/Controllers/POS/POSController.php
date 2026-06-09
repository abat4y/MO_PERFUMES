<?php

namespace App\Http\Controllers\POS;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\Sale;
use App\Services\SaleService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class POSController extends Controller
{
    public function __construct(private SaleService $saleService) {}

    /**
     * البحث بالباركود أو الاسم (لشاشة الكاشير)
     * GET /pos/search?q=barcode_or_name&branch_id=1
     */
    public function searchProduct(Request $request): JsonResponse
    {
        $q        = trim($request->input('q', ''));
        $branchId = $request->integer('branch_id');

        if (strlen($q) < 1) {
            return response()->json(['results' => []]);
        }

        // البحث بالباركود أولاً (بحث دقيق)
        $product = Product::findByBarcode($q);

        if ($product) {
            return response()->json([
                'results' => [$this->formatProduct($product, $branchId)],
            ]);
        }

        // البحث بالاسم أو الكود
        $products = Product::query()
            ->where('is_active', true)
            ->where(function ($q2) use ($q) {
                $q2->where('name', 'like', "%{$q}%")
                   ->orWhere('name_ar', 'like', "%{$q}%")
                   ->orWhere('sku', 'like', "%{$q}%");
            })
            ->with('inventory')
            ->limit(15)
            ->get();

        return response()->json([
            'results' => $products->map(fn($p) => $this->formatProduct($p, $branchId)),
        ]);
    }

    /**
     * إتمام عملية البيع
     * POST /pos/checkout
     */
    public function checkout(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'branch_id'            => 'required|exists:branches,id',
            'customer_id'          => 'nullable|exists:customers,id',
            'type'                 => 'in:pos,wholesale',
            'discount_amount'      => 'numeric|min:0',
            'notes'                => 'nullable|string',
            'items'                => 'required|array|min:1',
            'items.*.product_id'   => 'required|exists:products,id',
            'items.*.quantity'     => 'required|numeric|min:0.001',
            'items.*.unit_price'   => 'required|numeric|min:0',
            'items.*.discount_pct' => 'numeric|min:0|max:100',
            'payments'             => 'required|array|min:1',
            'payments.*.method'    => 'required|in:cash,instapay,wallet,card,credit',
            'payments.*.amount'    => 'required|numeric|min:0',
        ]);

        try {
            $sale = $this->saleService->create($validated, auth()->id());

            return response()->json([
                'success'    => true,
                'invoice_no' => $sale->invoice_no,
                'total'      => $sale->total,
                'paid'       => $sale->paid,
                'change'     => $sale->change_returned,
                'remaining'  => $sale->remaining,
                'sale_id'    => $sale->id,
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json(['success' => false, 'errors' => $e->errors()], 422);
        }
    }

    /**
     * طباعة إيصال الفاتورة
     * GET /pos/receipt/{sale}
     */
    public function receipt(Sale $sale): JsonResponse
    {
        $sale->load('items.product', 'payments', 'customer', 'branch', 'user');

        return response()->json([
            'invoice_no'  => $sale->invoice_no,
            'branch'      => $sale->branch->name,
            'cashier'     => $sale->user->name,
            'customer'    => $sale->customer?->name ?? 'عميل نقدي',
            'date'        => $sale->sale_date->format('Y-m-d H:i'),
            'items'       => $sale->items->map(fn($i) => [
                'name'       => $i->product->name,
                'qty'        => $i->quantity,
                'unit_price' => $i->unit_price,
                'total'      => $i->total_line,
            ]),
            'subtotal'    => $sale->subtotal,
            'discount'    => $sale->discount_amount,
            'total'       => $sale->total,
            'paid'        => $sale->paid,
            'change'      => $sale->change_returned,
            'remaining'   => $sale->remaining,
            'payments'    => $sale->payments->map(fn($p) => [
                'method' => $p->method,
                'amount' => $p->amount,
            ]),
        ]);
    }

    // ─── Private helpers ──────────────────────────────────
    private function formatProduct(Product $p, int $branchId): array
    {
        return [
            'id'             => $p->id,
            'name'           => $p->name,
            'barcode'        => $p->barcode,
            'sku'            => $p->sku,
            'selling_price'  => $p->selling_price,
            'wholesale_price'=> $p->wholesale_price,
            'unit'           => $p->unit,
            'stock'          => $p->stockAt($branchId),
        ];
    }
}
