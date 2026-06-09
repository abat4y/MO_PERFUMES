<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AccountLedger;
use App\Models\CashTransaction;
use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\Supplier;
use App\Models\SupplierPayment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class PurchaseController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $purchases = Purchase::query()
            ->with(['supplier', 'branch', 'user'])
            ->when($request->supplier_id, fn($q, $s) => $q->where('supplier_id', $s))
            ->when($request->branch_id,   fn($q, $b) => $q->where('branch_id', $b))
            ->when($request->from, fn($q, $d) => $q->whereDate('purchase_date', '>=', $d))
            ->when($request->to,   fn($q, $d) => $q->whereDate('purchase_date', '<=', $d))
            ->latest('purchase_date')
            ->paginate($request->integer('per_page', 20));

        return response()->json($purchases);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'supplier_id'          => 'required|exists:suppliers,id',
            'branch_id'            => 'required|exists:branches,id',
            'invoice_no'           => 'nullable|string',
            'currency_id'          => 'nullable|exists:currencies,id',
            'exchange_rate'        => 'numeric|min:0',
            'discount_amount'      => 'numeric|min:0',
            'notes'                => 'nullable|string',
            'purchase_date'        => 'required|date',
            'paid'                 => 'numeric|min:0',
            'items'                => 'required|array|min:1',
            'items.*.product_id'   => 'required|exists:products,id',
            'items.*.quantity'     => 'required|numeric|min:0.001',
            'items.*.unit_cost'    => 'required|numeric|min:0',
        ]);

        $purchase = DB::transaction(function () use ($data) {
            $subtotal = collect($data['items'])->sum(fn($i) => $i['quantity'] * $i['unit_cost']);
            $total    = $subtotal - ($data['discount_amount'] ?? 0);
            $paid     = $data['paid'] ?? 0;
            $remaining = max(0, $total - $paid);

            $purchase = Purchase::create([
                'invoice_no'      => $data['invoice_no'] ?? null,
                'supplier_id'     => $data['supplier_id'],
                'branch_id'       => $data['branch_id'],
                'user_id'         => auth()->id(),
                'status'          => $remaining > 0 ? 'partial' : 'received',
                'subtotal'        => $subtotal,
                'discount_amount' => $data['discount_amount'] ?? 0,
                'total'           => $total,
                'paid'            => $paid,
                'remaining'       => $remaining,
                'currency_id'     => $data['currency_id'] ?? null,
                'exchange_rate'   => $data['exchange_rate'] ?? 1,
                'notes'           => $data['notes'] ?? null,
                'purchase_date'   => $data['purchase_date'],
            ]);

            foreach ($data['items'] as $item) {
                $lineTotal = $item['quantity'] * $item['unit_cost'];

                PurchaseItem::create([
                    'purchase_id' => $purchase->id,
                    'product_id'  => $item['product_id'],
                    'quantity'    => $item['quantity'],
                    'unit'        => $item['unit'] ?? 'piece',
                    'unit_cost'   => $item['unit_cost'],
                    'total_line'  => $lineTotal,
                ]);

                // تحديث المخزون (متوسط التكلفة)
                $inv = Inventory::firstOrCreate(
                    ['product_id' => $item['product_id'], 'branch_id' => $data['branch_id']],
                    ['quantity_on_hand' => 0, 'avg_cost' => 0]
                );

                $oldQty  = (float) $inv->quantity_on_hand;
                $newQty  = $oldQty + (float) $item['quantity'];
                $newCost = $newQty > 0
                    ? (($oldQty * (float) $inv->avg_cost) + ((float) $item['quantity'] * (float) $item['unit_cost'])) / $newQty
                    : $item['unit_cost'];

                $qtyBefore = $inv->quantity_on_hand;
                $inv->update(['quantity_on_hand' => $newQty, 'avg_cost' => $newCost, 'last_updated' => now()]);

                InventoryMovement::create([
                    'product_id'      => $item['product_id'],
                    'branch_id'       => $data['branch_id'],
                    'type'            => 'purchase_in',
                    'quantity'        => $item['quantity'],
                    'unit_cost'       => $item['unit_cost'],
                    'quantity_before' => $qtyBefore,
                    'quantity_after'  => $newQty,
                    'reference_type'  => 'purchase',
                    'reference_id'    => $purchase->id,
                    'user_id'         => auth()->id(),
                    'moved_at'        => now(),
                ]);
            }

            // تحديث مديونية المورد
            if ($remaining > 0) {
                $supplier = Supplier::find($data['supplier_id']);
                $supplier->increment('balance', $remaining);

                AccountLedger::create([
                    'entity_type'    => 'supplier',
                    'entity_id'      => $supplier->id,
                    'debit'          => 0,
                    'credit'         => $remaining,
                    'balance'        => $supplier->fresh()->balance,
                    'reference_type' => 'purchase',
                    'reference_id'   => $purchase->id,
                    'description'    => "فاتورة شراء #{$purchase->invoice_no}",
                    'user_id'        => auth()->id(),
                    'entry_date'     => now(),
                ]);
            }

            return $purchase;
        });

        return response()->json($purchase->load('items.product', 'supplier'), 201);
    }

    public function show(Purchase $purchase): JsonResponse
    {
        return response()->json(
            $purchase->load('items.product', 'supplier', 'branch', 'user', 'payments')
        );
    }

    public function update(Request $request, Purchase $purchase): JsonResponse
    {
        $data = $request->validate([
            'invoice_no'  => 'nullable|string',
            'notes'       => 'nullable|string',
            'status'      => 'in:received,partial,pending,cancelled',
        ]);
        $purchase->update($data);
        return response()->json($purchase);
    }

    public function destroy(Purchase $purchase): JsonResponse
    {
        $purchase->update(['status' => 'cancelled']);
        return response()->json(['message' => 'تم إلغاء الفاتورة']);
    }

    public function storePayment(Request $request): JsonResponse
    {
        $data = $request->validate([
            'supplier_id'  => 'required|exists:suppliers,id',
            'branch_id'    => 'required|exists:branches,id',
            'purchase_id'  => 'nullable|exists:purchases,id',
            'amount'       => 'required|numeric|min:0.01',
            'method'       => 'required|in:cash,instapay,wallet,transfer',
            'currency_id'  => 'nullable|exists:currencies,id',
            'exchange_rate'=> 'numeric|min:0',
            'reference'    => 'nullable|string',
            'notes'        => 'nullable|string',
            'payment_date' => 'required|date',
        ]);

        DB::transaction(function () use ($data) {
            SupplierPayment::create([...$data, 'user_id' => auth()->id()]);

            $supplier = Supplier::find($data['supplier_id']);
            $supplier->decrement('balance', $data['amount']);

            AccountLedger::create([
                'entity_type'    => 'supplier',
                'entity_id'      => $supplier->id,
                'debit'          => $data['amount'],
                'credit'         => 0,
                'balance'        => $supplier->fresh()->balance,
                'reference_type' => 'supplier_payment',
                'reference_id'   => null,
                'description'    => 'سداد للمورد',
                'user_id'        => auth()->id(),
                'entry_date'     => now(),
            ]);

            CashTransaction::create([
                'branch_id'        => $data['branch_id'],
                'direction'        => 'out',
                'method'           => $data['method'],
                'amount'           => $data['amount'],
                'currency_id'      => $data['currency_id'] ?? null,
                'exchange_rate'    => $data['exchange_rate'] ?? 1,
                'amount_in_egp'    => $data['amount'] * ($data['exchange_rate'] ?? 1),
                'reference_type'   => 'supplier_payment',
                'reference_id'     => $supplier->id,
                'description'      => "سداد للمورد: {$supplier->name}",
                'user_id'          => auth()->id(),
                'transaction_date' => now(),
            ]);
        });

        return response()->json(['message' => 'تم تسجيل الدفعة بنجاح'], 201);
    }
}
