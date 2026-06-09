<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\StockTransfer;
use App\Models\StockTransferItem;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class InventoryController extends Controller
{
    /**
     * عرض المخزون الكامل مع إمكانية الفلترة بالفرع أو المنتج
     */
    public function index(Request $request): JsonResponse
    {
        $inventory = Inventory::query()
            ->with(['product.category', 'branch'])
            ->when($request->branch_id, fn($q, $b) => $q->where('branch_id', $b))
            ->when($request->product_id, fn($q, $p) => $q->where('product_id', $p))
            ->when($request->search, fn($q, $s) =>
                $q->whereHas('product', fn($pq) =>
                    $pq->where('name', 'like', "%{$s}%")
                       ->orWhere('sku', 'like', "%{$s}%")
                       ->orWhere('barcode', 'like', "%{$s}%")
                )
            )
            ->when($request->boolean('has_stock'), fn($q) => $q->where('quantity_on_hand', '>', 0))
            ->orderByDesc('updated_at')
            ->paginate($request->integer('per_page', 50));

        return response()->json($inventory);
    }

    /**
     * المنتجات التي وصلت لحد التنبيه (low stock)
     */
    public function lowStock(Request $request): JsonResponse
    {
        $lowStock = Inventory::query()
            ->with(['product.category', 'branch'])
            ->whereColumn('quantity_on_hand', '<=', 'min_stock_alert')
            ->where('min_stock_alert', '>', 0)
            ->when($request->branch_id, fn($q, $b) => $q->where('branch_id', $b))
            ->orderBy('quantity_on_hand')
            ->get()
            ->map(fn($inv) => [
                'product_id'       => $inv->product_id,
                'product_name'     => $inv->product->name,
                'sku'              => $inv->product->sku,
                'barcode'          => $inv->product->barcode,
                'branch_id'        => $inv->branch_id,
                'branch_name'      => $inv->branch->name,
                'quantity_on_hand' => $inv->quantity_on_hand,
                'min_stock_alert'  => $inv->min_stock_alert,
                'shortage'         => $inv->min_stock_alert - $inv->quantity_on_hand,
            ]);

        return response()->json([
            'count' => $lowStock->count(),
            'items' => $lowStock,
        ]);
    }

    /**
     * تعديل يدوي في المخزون (جرد أو تصحيح)
     */
    public function adjust(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id'   => 'required|exists:products,id',
            'branch_id'    => 'required|exists:branches,id',
            'quantity'     => 'required|numeric',           // + إضافة / - خصم
            'reason'       => 'required|string|max:255',
            'unit_cost'    => 'nullable|numeric|min:0',
        ]);

        DB::transaction(function () use ($data) {
            $inv = Inventory::firstOrCreate(
                ['product_id' => $data['product_id'], 'branch_id' => $data['branch_id']],
                ['quantity_on_hand' => 0, 'avg_cost' => $data['unit_cost'] ?? 0]
            );

            $qtyBefore = $inv->quantity_on_hand;
            $inv->increment('quantity_on_hand', $data['quantity']);

            InventoryMovement::create([
                'product_id'      => $data['product_id'],
                'branch_id'       => $data['branch_id'],
                'type'            => 'adjustment',
                'quantity'        => $data['quantity'],
                'unit_cost'       => $data['unit_cost'] ?? $inv->avg_cost,
                'quantity_before' => $qtyBefore,
                'quantity_after'  => $qtyBefore + $data['quantity'],
                'reference_type'  => 'manual',
                'reference_id'    => null,
                'notes'           => $data['reason'],
                'user_id'         => auth()->id(),
                'moved_at'        => now(),
            ]);
        });

        return response()->json(['message' => 'تم تعديل المخزون بنجاح']);
    }

    /**
     * تحويل بضاعة من فرع إلى آخر
     */
    public function transfer(Request $request): JsonResponse
    {
        $data = $request->validate([
            'from_branch_id'  => 'required|exists:branches,id',
            'to_branch_id'    => 'required|exists:branches,id|different:from_branch_id',
            'notes'           => 'nullable|string',
            'items'           => 'required|array|min:1',
            'items.*.product_id' => 'required|exists:products,id',
            'items.*.quantity'   => 'required|numeric|min:0.001',
        ]);

        $transfer = DB::transaction(function () use ($data) {
            // إنشاء سند التحويل
            $transfer = StockTransfer::create([
                'from_branch_id' => $data['from_branch_id'],
                'to_branch_id'   => $data['to_branch_id'],
                'status'         => 'completed',
                'notes'          => $data['notes'] ?? null,
                'transferred_by' => auth()->id(),
                'transferred_at' => now(),
            ]);

            foreach ($data['items'] as $item) {
                $product = Product::findOrFail($item['product_id']);

                // خصم من الفرع المصدر
                $fromInv = Inventory::firstOrCreate(
                    ['product_id' => $item['product_id'], 'branch_id' => $data['from_branch_id']],
                    ['quantity_on_hand' => 0]
                );

                if ($fromInv->quantity_on_hand < $item['quantity']) {
                    throw new \Illuminate\Validation\ValidationException(
                        validator([], []),
                        response()->json([
                            'message' => "الكمية المطلوبة من ({$product->name}) تتجاوز الرصيد في الفرع المصدر ({$fromInv->quantity_on_hand})"
                        ], 422)
                    );
                }

                $fromBefore = $fromInv->quantity_on_hand;
                $fromInv->decrement('quantity_on_hand', $item['quantity']);

                // إضافة للفرع المستقبل
                $toInv = Inventory::firstOrCreate(
                    ['product_id' => $item['product_id'], 'branch_id' => $data['to_branch_id']],
                    ['quantity_on_hand' => 0, 'avg_cost' => $fromInv->avg_cost]
                );
                $toBefore = $toInv->quantity_on_hand;
                $toInv->increment('quantity_on_hand', $item['quantity']);

                // تسجيل الحركتين
                InventoryMovement::create([
                    'product_id'      => $item['product_id'],
                    'branch_id'       => $data['from_branch_id'],
                    'type'            => 'transfer_out',
                    'quantity'        => -$item['quantity'],
                    'unit_cost'       => $fromInv->avg_cost,
                    'quantity_before' => $fromBefore,
                    'quantity_after'  => $fromBefore - $item['quantity'],
                    'reference_type'  => 'stock_transfer',
                    'reference_id'    => $transfer->id,
                    'user_id'         => auth()->id(),
                    'moved_at'        => now(),
                ]);

                InventoryMovement::create([
                    'product_id'      => $item['product_id'],
                    'branch_id'       => $data['to_branch_id'],
                    'type'            => 'transfer_in',
                    'quantity'        => $item['quantity'],
                    'unit_cost'       => $fromInv->avg_cost,
                    'quantity_before' => $toBefore,
                    'quantity_after'  => $toBefore + $item['quantity'],
                    'reference_type'  => 'stock_transfer',
                    'reference_id'    => $transfer->id,
                    'user_id'         => auth()->id(),
                    'moved_at'        => now(),
                ]);

                StockTransferItem::create([
                    'stock_transfer_id' => $transfer->id,
                    'product_id'        => $item['product_id'],
                    'quantity'          => $item['quantity'],
                    'unit_cost'         => $fromInv->avg_cost,
                ]);
            }

            return $transfer;
        });

        return response()->json([
            'message'     => 'تم التحويل بنجاح',
            'transfer_id' => $transfer->id,
        ], 201);
    }
}
