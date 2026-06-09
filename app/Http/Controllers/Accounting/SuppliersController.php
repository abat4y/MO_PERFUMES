<?php

namespace App\Http\Controllers\Accounting;

use App\Http\Controllers\Controller;
use App\Models\AccountLedger;
use App\Models\Currency;
use App\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class SuppliersController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $hasBalance = $request->boolean('has_balance');

        $suppliers = Supplier::query()
            ->with('currency:id,code,name')
            ->where('is_active', true)
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%");
                });
            })
            ->when($hasBalance, fn ($q) => $q->where('balance', '>', 0))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 25))
            ->withQueryString();

        return Inertia::render('accounting/suppliers', [
            'suppliers' => $suppliers,
            'currencies' => $this->currencies(),
            'filters' => [
                'search' => $search,
                'has_balance' => $hasBalance,
            ],
            'stats' => $this->supplierStats(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $supplier = Supplier::create($this->validated($request));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "تم إضافة المورد «{$supplier->name}» بنجاح.",
        ]);

        return redirect()->route('accounting.suppliers');
    }

    public function update(Request $request, Supplier $supplier): RedirectResponse
    {
        $supplier->update($this->validated($request, updating: true));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'تم تحديث بيانات المورد.',
        ]);

        return redirect()->route('accounting.suppliers');
    }

    public function ledger(Request $request, Supplier $supplier): Response
    {
        $from = $request->string('from')->toString();
        $to = $request->string('to')->toString();

        $entries = AccountLedger::query()
            ->where('entity_type', 'supplier')
            ->where('entity_id', $supplier->id)
            ->when($from !== '', fn ($q) => $q->whereDate('entry_date', '>=', $from))
            ->when($to !== '', fn ($q) => $q->whereDate('entry_date', '<=', $to))
            ->orderBy('entry_date')
            ->orderBy('id')
            ->get();

        $supplier->load('currency:id,code,name');

        return Inertia::render('accounting/suppliers/ledger', [
            'supplier' => $supplier,
            'entries' => $entries,
            'filters' => [
                'from' => $from,
                'to' => $to,
            ],
            'currencies' => $this->currencies(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, bool $updating = false): array
    {
        $rules = [
            'name' => ($updating ? 'sometimes|' : '').'required|string|max:255',
            'phone' => 'nullable|string|max:20',
            'address' => 'nullable|string|max:500',
            'currency_id' => 'nullable|exists:currencies,id',
            'notes' => 'nullable|string|max:2000',
        ];

        $data = $request->validate($rules);

        if (array_key_exists('currency_id', $data) && $data['currency_id'] === '') {
            $data['currency_id'] = null;
        }

        return $data;
    }

    /**
     * @return \Illuminate\Support\Collection<int, \App\Models\Currency>
     */
    private function currencies()
    {
        return Currency::query()
            ->orderByDesc('is_base')
            ->orderBy('code')
            ->get(['id', 'code', 'name']);
    }

    /**
     * @return array{total: int, with_balance: int, total_balance: float}
     */
    private function supplierStats(): array
    {
        return [
            'total' => Supplier::query()->where('is_active', true)->count(),
            'with_balance' => Supplier::query()
                ->where('is_active', true)
                ->where('balance', '>', 0)
                ->count(),
            'total_balance' => (float) Supplier::query()
                ->where('is_active', true)
                ->sum('balance'),
        ];
    }
}
