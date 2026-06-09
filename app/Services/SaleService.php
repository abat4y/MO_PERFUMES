<?php

namespace App\Services;

use App\Models\AccountLedger;
use App\Models\CashTransaction;
use App\Models\Inventory;
use App\Models\InventoryMovement;
use App\Models\Product;
use App\Models\Sale;
use App\Models\SaleItem;
use App\Models\SalePayment;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class SaleService
{
    /**
     * إنشاء فاتورة بيع كاملة (كاشير أو جملة)
     *
     * $data = [
     *   'branch_id'       => 1,
     *   'customer_id'     => null,       // اختياري
     *   'type'            => 'pos',       // pos | wholesale
     *   'discount_amount' => 0,
     *   'notes'           => '',
     *   'items' => [
     *       ['product_id' => 1, 'quantity' => 2, 'unit_price' => 50, 'discount_pct' => 0],
     *   ],
     *   'payments' => [
     *       ['method' => 'cash', 'amount' => 100, 'currency_id' => 1, 'exchange_rate' => 1],
     *   ],
     * ]
     */
    public function create(array $data, int $userId): Sale
    {
        return DB::transaction(function () use ($data, $userId) {

            // 1. حساب الإجماليات
            $subtotal = 0;
            foreach ($data['items'] as $item) {
                $lineTotal = $item['quantity'] * $item['unit_price'];
                $lineTotal -= $lineTotal * ($item['discount_pct'] ?? 0) / 100;
                $subtotal += $lineTotal;
            }

            $total    = $subtotal - ($data['discount_amount'] ?? 0);
            $paid     = collect($data['payments'])->sum(fn($p) => $p['amount'] * ($p['exchange_rate'] ?? 1));
            $change   = max(0, $paid - $total);
            $remaining = max(0, $total - $paid);

            // 2. إنشاء الفاتورة
            $sale = Sale::create([
                'invoice_no'      => Sale::generateInvoiceNo($data['branch_id']),
                'branch_id'       => $data['branch_id'],
                'customer_id'     => $data['customer_id'] ?? null,
                'user_id'         => $userId,
                'type'            => $data['type'] ?? 'pos',
                'status'          => 'completed',
                'subtotal'        => $subtotal,
                'discount_amount' => $data['discount_amount'] ?? 0,
                'total'           => $total,
                'paid'            => $paid,
                'change_returned' => $change,
                'remaining'       => $remaining,
                'notes'           => $data['notes'] ?? null,
                'sale_date'       => now(),
            ]);

            // 3. تفاصيل الأصناف + خصم المخزون
            foreach ($data['items'] as $item) {
                $product  = Product::findOrFail($item['product_id']);
                $lineTotal = $item['quantity'] * $item['unit_price'];
                $lineTotal -= $lineTotal * ($item['discount_pct'] ?? 0) / 100;

                // التحقق من المخزون
                $inv = Inventory::firstOrCreate(
                    ['product_id' => $item['product_id'], 'branch_id' => $data['branch_id']],
                    ['quantity_on_hand' => 0]
                );

                if ($inv->quantity_on_hand < $item['quantity']) {
                    throw ValidationException::withMessages([
                        'items' => "الكمية المطلوبة من ({$product->name}) تتجاوز الرصيد المتاح ({$inv->quantity_on_hand})"
                    ]);
                }

                SaleItem::create([
                    'sale_id'      => $sale->id,
                    'product_id'   => $item['product_id'],
                    'quantity'     => $item['quantity'],
                    'unit'         => $item['unit'] ?? $product->unit,
                    'unit_price'   => $item['unit_price'],
                    'discount_pct' => $item['discount_pct'] ?? 0,
                    'total_line'   => $lineTotal,
                    'cost_at_sale' => $inv->avg_cost,
                ]);

                // تحديث المخزون
                $qtyBefore = $inv->quantity_on_hand;
                $inv->decrement('quantity_on_hand', $item['quantity']);

                InventoryMovement::create([
                    'product_id'      => $item['product_id'],
                    'branch_id'       => $data['branch_id'],
                    'type'            => 'sale_out',
                    'quantity'        => -$item['quantity'],
                    'unit_cost'       => $inv->avg_cost,
                    'quantity_before' => $qtyBefore,
                    'quantity_after'  => $qtyBefore - $item['quantity'],
                    'reference_type'  => 'sale',
                    'reference_id'    => $sale->id,
                    'user_id'         => $userId,
                    'moved_at'        => now(),
                ]);
            }

            // 4. تسجيل طرق الدفع
            foreach ($data['payments'] as $payment) {
                SalePayment::create([
                    'sale_id'       => $sale->id,
                    'method'        => $payment['method'],
                    'amount'        => $payment['amount'],
                    'currency_id'   => $payment['currency_id'] ?? null,
                    'exchange_rate' => $payment['exchange_rate'] ?? 1,
                    'reference'     => $payment['reference'] ?? null,
                ]);

                // تسجيل في الخزنة
                CashTransaction::create([
                    'branch_id'        => $data['branch_id'],
                    'direction'        => 'in',
                    'method'           => $payment['method'],
                    'amount'           => $payment['amount'],
                    'currency_id'      => $payment['currency_id'] ?? null,
                    'exchange_rate'    => $payment['exchange_rate'] ?? 1,
                    'amount_in_egp'    => $payment['amount'] * ($payment['exchange_rate'] ?? 1),
                    'reference_type'   => 'sale',
                    'reference_id'     => $sale->id,
                    'description'      => "بيع فاتورة #{$sale->invoice_no}",
                    'user_id'          => $userId,
                    'transaction_date' => now(),
                ]);
            }

            // 5. تحديث رصيد العميل إن كان هناك آجل
            if ($remaining > 0 && $sale->customer_id) {
                $sale->customer->increment('balance', $remaining);

                AccountLedger::create([
                    'entity_type'    => 'customer',
                    'entity_id'      => $sale->customer_id,
                    'debit'          => $remaining,
                    'credit'         => 0,
                    'balance'        => $sale->customer->fresh()->balance,
                    'reference_type' => 'sale',
                    'reference_id'   => $sale->id,
                    'description'    => "فاتورة بيع آجل #{$sale->invoice_no}",
                    'user_id'        => $userId,
                    'entry_date'     => now(),
                ]);
            }

            return $sale->load('items.product', 'payments');
        });
    }

    /** استرجاع فاتورة (مرتجع كامل للفاتورة الأصلية) */
    public function returnSale(Sale $original, int $userId): Sale
    {
        if ($original->status === 'cancelled') {
            throw ValidationException::withMessages([
                'sale' => 'لا يمكن إجراء مرتجع لفاتورة ملغاة.',
            ]);
        }

        if ($original->type === 'return') {
            throw ValidationException::withMessages([
                'sale' => 'لا يمكن إجراء مرتجع لملف مرتجع.',
            ]);
        }

        return DB::transaction(function () use ($original, $userId) {
            $original->load(['items', 'payments', 'customer']);

            $return = Sale::create([
                'invoice_no'      => Sale::generateInvoiceNo($original->branch_id),
                'branch_id'       => $original->branch_id,
                'customer_id'     => $original->customer_id,
                'user_id'         => $userId,
                'type'            => 'return',
                'status'          => 'completed',
                'subtotal'        => $original->subtotal,
                'discount_amount' => $original->discount_amount,
                'total'           => $original->total,
                'paid'            => $original->paid,
                'change_returned' => 0,
                'remaining'       => $original->remaining,
                'notes'           => 'مرتجع لفاتورة '.$original->invoice_no,
                'sale_date'       => now(),
            ]);

            foreach ($original->items as $item) {
                $inv = Inventory::firstOrCreate(
                    ['product_id' => $item->product_id, 'branch_id' => $original->branch_id],
                    ['quantity_on_hand' => 0]
                );

                $qtyBefore = (float) $inv->quantity_on_hand;
                $qtyLine   = (float) $item->quantity;
                $inv->increment('quantity_on_hand', $item->quantity);

                SaleItem::create([
                    'sale_id'      => $return->id,
                    'product_id'   => $item->product_id,
                    'quantity'     => $item->quantity,
                    'unit'         => $item->unit,
                    'unit_price'   => $item->unit_price,
                    'discount_pct' => $item->discount_pct,
                    'total_line'   => $item->total_line,
                    'cost_at_sale' => $item->cost_at_sale,
                ]);

                InventoryMovement::create([
                    'product_id'      => $item->product_id,
                    'branch_id'       => $original->branch_id,
                    'type'            => 'return_in',
                    'quantity'        => $qtyLine,
                    'unit_cost'       => $item->cost_at_sale,
                    'quantity_before' => $qtyBefore,
                    'quantity_after'  => $qtyBefore + $qtyLine,
                    'reference_type'  => 'sale',
                    'reference_id'    => $return->id,
                    'user_id'         => $userId,
                    'moved_at'        => now(),
                ]);
            }

            foreach ($original->payments as $payment) {
                SalePayment::create([
                    'sale_id'       => $return->id,
                    'method'        => $payment->method,
                    'amount'        => $payment->amount,
                    'currency_id'   => $payment->currency_id,
                    'exchange_rate' => $payment->exchange_rate,
                    'reference'     => $payment->reference,
                ]);

                if ($payment->method === 'credit') {
                    continue;
                }

                CashTransaction::create([
                    'branch_id'        => $original->branch_id,
                    'direction'        => 'out',
                    'method'           => $payment->method,
                    'amount'           => $payment->amount,
                    'currency_id'      => $payment->currency_id,
                    'exchange_rate'    => $payment->exchange_rate ?? 1,
                    'amount_in_egp'    => $payment->amount * ($payment->exchange_rate ?? 1),
                    'reference_type'   => 'sale',
                    'reference_id'     => $return->id,
                    'description'      => "مرتجع فاتورة #{$original->invoice_no}",
                    'user_id'          => $userId,
                    'transaction_date' => now(),
                ]);
            }

            if ($original->remaining > 0 && $original->customer_id) {
                $customer = $original->customer;
                $customer->decrement('balance', $original->remaining);

                AccountLedger::create([
                    'entity_type'    => 'customer',
                    'entity_id'      => $original->customer_id,
                    'debit'          => 0,
                    'credit'         => $original->remaining,
                    'balance'        => $customer->fresh()->balance,
                    'reference_type' => 'sale_return',
                    'reference_id'   => $return->id,
                    'description'    => "مرتجع فاتورة #{$original->invoice_no}",
                    'user_id'        => $userId,
                    'entry_date'     => now(),
                ]);
            }

            $original->update(['status' => 'cancelled']);

            return $return->load('items.product', 'payments');
        });
    }
}
