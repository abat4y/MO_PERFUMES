<?php

namespace App\Http\Controllers\Accounting;

use App\Http\Controllers\Controller;
use App\Models\Branch;
use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\StockTransfer;
use App\Models\StockTransferItem;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class InventoryController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $branchId = $request->integer('branch_id') ?: null;
        $productId = $request->integer('product_id') ?: null;
        $lowStockOnly = $request->boolean('low_stock');

        $inventoryQuery = Inventory::query()
            ->with(['product.category', 'branch'])
            ->when($branchId, fn($q) => $q->where('branch_id', $branchId))
            ->when($productId, fn($q) => $q->where('product_id', $productId))
            ->when($search !== '', fn($q) =>
                $q->whereHas('product', fn($pq) =>
                    $pq->where('name', 'like', "%{$search}%")
                       ->orWhere('sku', 'like', "%{$search}%")
                       ->orWhere('barcode', 'like', "%{$search}%")
                )
            )
            ->when($lowStockOnly, fn($q) => 
                $q->whereColumn('quantity_on_hand', '<=', 'min_stock_alert')
                  ->where('min_stock_alert', '>', 0)
            );

        $inventory = $inventoryQuery
            ->orderByDesc('updated_at')
            ->paginate($request->integer('per_page', 25))
            ->withQueryString();

        return Inertia::render('accounting/inventory', [
            'inventory' => $inventory,
            'branches' => Branch::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'products' => Product::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'sku']),
            'filters' => [
                'search' => $search,
                'branch_id' => $branchId,
                'product_id' => $productId,
                'low_stock' => $lowStockOnly,
            ],
            'stats' => $this->stats(),
        ]);
    }

    public function adjust(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'product_id'   => 'required|exists:products,id',
            'branch_id'    => 'required|exists:branches,id',
            'quantity'     => 'required|numeric',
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

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'تم تسوية المخزون بنجاح.',
        ]);

        return redirect()->back();
    }

    public function transfer(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'from_branch_id'  => 'required|exists:branches,id',
            'to_branch_id'    => 'required|exists:branches,id|different:from_branch_id',
            'product_id'      => 'required|exists:products,id',
            'quantity'        => 'required|numeric|min:0.001',
            'notes'           => 'nullable|string',
        ]);

        DB::transaction(function () use ($data) {
            $transfer = StockTransfer::create([
                'from_branch_id' => $data['from_branch_id'],
                'to_branch_id'   => $data['to_branch_id'],
                'status'         => 'completed',
                'notes'          => $data['notes'] ?? null,
                'transferred_by' => auth()->id(),
                'transferred_at' => now(),
            ]);

            $product = Product::findOrFail($data['product_id']);

            $fromInv = Inventory::firstOrCreate(
                ['product_id' => $data['product_id'], 'branch_id' => $data['from_branch_id']],
                ['quantity_on_hand' => 0]
            );

            if ($fromInv->quantity_on_hand < $data['quantity']) {
                throw \Illuminate\Validation\ValidationException::withMessages([
                    'quantity' => "الكمية المطلوبة من ({$product->name}) تتجاوز الرصيد في الفرع المصدر ({$fromInv->quantity_on_hand})"
                ]);
            }

            $fromBefore = $fromInv->quantity_on_hand;
            $fromInv->decrement('quantity_on_hand', $data['quantity']);

            $toInv = Inventory::firstOrCreate(
                ['product_id' => $data['product_id'], 'branch_id' => $data['to_branch_id']],
                ['quantity_on_hand' => 0, 'avg_cost' => $fromInv->avg_cost]
            );
            $toBefore = $toInv->quantity_on_hand;
            $toInv->increment('quantity_on_hand', $data['quantity']);

            InventoryMovement::create([
                'product_id'      => $data['product_id'],
                'branch_id'       => $data['from_branch_id'],
                'type'            => 'transfer_out',
                'quantity'        => -$data['quantity'],
                'unit_cost'       => $fromInv->avg_cost,
                'quantity_before' => $fromBefore,
                'quantity_after'  => $fromBefore - $data['quantity'],
                'reference_type'  => 'stock_transfer',
                'reference_id'    => $transfer->id,
                'user_id'         => auth()->id(),
                'moved_at'        => now(),
            ]);

            InventoryMovement::create([
                'product_id'      => $data['product_id'],
                'branch_id'       => $data['to_branch_id'],
                'type'            => 'transfer_in',
                'quantity'        => $data['quantity'],
                'unit_cost'       => $fromInv->avg_cost,
                'quantity_before' => $toBefore,
                'quantity_after'  => $toBefore + $data['quantity'],
                'reference_type'  => 'stock_transfer',
                'reference_id'    => $transfer->id,
                'user_id'         => auth()->id(),
                'moved_at'        => now(),
            ]);

            StockTransferItem::create([
                'stock_transfer_id' => $transfer->id,
                'product_id'        => $data['product_id'],
                'quantity'          => $data['quantity'],
                'unit_cost'         => $fromInv->avg_cost,
            ]);
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'تم تحويل المخزون بنجاح.',
        ]);

        return redirect()->back();
    }

    private function stats(): array
    {
        return [
            'total_items' => Inventory::count(),
            'low_stock' => Inventory::query()
                ->whereColumn('quantity_on_hand', '<=', 'min_stock_alert')
                ->where('min_stock_alert', '>', 0)
                ->count(),
        ];
    }
}
