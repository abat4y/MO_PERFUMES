<?php

namespace App\Http\Controllers\Accounting;

use App\Http\Controllers\Controller;
use App\Models\AccountLedger;
use App\Models\Branch;
use App\Models\CashTransaction;
use App\Models\Currency;
use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\Purchase;
use App\Models\PurchaseItem;
use App\Models\Supplier;
use App\Models\SupplierPayment;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;
use Inertia\Response;

class PurchaseController extends Controller
{
    public function index(Request $request): Response
    {
        $supplierId = $request->integer('supplier_id') ?: null;
        $branchId = $request->integer('branch_id') ?: null;
        $from = $request->string('from')->toString();
        $to = $request->string('to')->toString();

        $purchases = Purchase::query()
            ->with(['supplier', 'branch', 'user', 'currency'])
            ->when($supplierId, fn($q, $s) => $q->where('supplier_id', $s))
            ->when($branchId,   fn($q, $b) => $q->where('branch_id', $b))
            ->when($from, fn($q, $d) => $q->whereDate('purchase_date', '>=', $d))
            ->when($to,   fn($q, $d) => $q->whereDate('purchase_date', '<=', $d))
            ->latest('purchase_date')
            ->paginate($request->integer('per_page', 25))
            ->withQueryString();

        return Inertia::render('accounting/purchases/index', [
            'purchases' => $purchases,
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'balance']),
            'branches' => Branch::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'currencies' => Currency::query()->orderByDesc('is_base')->get(['id', 'code', 'name']),
            'filters' => [
                'supplier_id' => $supplierId,
                'branch_id' => $branchId,
                'from' => $from,
                'to' => $to,
            ],
            'stats' => $this->stats(),
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('accounting/purchases/create', [
            'suppliers' => Supplier::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'branches' => Branch::query()->where('is_active', true)->orderBy('name')->get(['id', 'name']),
            'products' => Product::query()->where('is_active', true)->orderBy('name')->get(['id', 'name', 'sku', 'cost_price', 'unit']),
            'currencies' => Currency::query()->orderByDesc('is_base')->get(['id', 'code', 'name', 'is_base', 'exchange_rate']),
        ]);
    }

    public function store(Request $request): RedirectResponse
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
            'items.*.unit'         => 'required|string',
        ]);

        DB::transaction(function () use ($data) {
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

                // Update inventory (average cost)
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

            // Update supplier balance if remaining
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
        });

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'تم تسجيل فاتورة المشتريات بنجاح.',
        ]);

        return redirect()->route('accounting.purchases');
    }

    public function storePayment(Request $request): RedirectResponse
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

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'تم تسجيل الدفعة بنجاح.',
        ]);

        return redirect()->back();
    }

    private function stats(): array
    {
        return [
            'total_purchases_count' => Purchase::count(),
            'total_outstanding' => Supplier::sum('balance'),
        ];
    }
}
