<?php

namespace App\Http\Controllers\Accounting;

use App\Http\Controllers\Controller;
use App\Models\AccountLedger;
use App\Models\Branch;
use App\Models\Customer;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class CustomersController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $hasBalance = $request->boolean('has_balance');

        $customers = Customer::query()
            ->with('branch:id,name')
            ->where('is_active', true)
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('phone', 'like', "%{$search}%")
                        ->orWhere('region', 'like', "%{$search}%");
                });
            })
            ->when($hasBalance, fn ($q) => $q->where('balance', '>', 0))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 25))
            ->withQueryString();

        return Inertia::render('accounting/customers', [
            'customers' => $customers,
            'branches' => $this->activeBranches(),
            'filters' => [
                'search' => $search,
                'has_balance' => $hasBalance,
            ],
            'stats' => $this->customerStats(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $customer = Customer::create($this->validated($request));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "تم إضافة العميل «{$customer->name}» بنجاح.",
        ]);

        return redirect()->route('accounting.customers');
    }

    public function update(Request $request, Customer $customer): RedirectResponse
    {
        $customer->update($this->validated($request, updating: true));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'تم تحديث بيانات العميل.',
        ]);

        return redirect()->route('accounting.customers');
    }

    public function statement(Request $request, Customer $customer): Response
    {
        $from = $request->string('from')->toString();
        $to = $request->string('to')->toString();

        $entries = AccountLedger::query()
            ->where('entity_type', 'customer')
            ->where('entity_id', $customer->id)
            ->when($from !== '', fn ($q) => $q->whereDate('entry_date', '>=', $from))
            ->when($to !== '', fn ($q) => $q->whereDate('entry_date', '<=', $to))
            ->orderBy('entry_date')
            ->orderBy('id')
            ->get();

        $customer->load('branch:id,name');

        return Inertia::render('accounting/customers/statement', [
            'customer' => $customer,
            'entries' => $entries,
            'filters' => [
                'from' => $from,
                'to' => $to,
            ],
            'branches' => $this->activeBranches(),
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
            'region' => 'nullable|string|max:255',
            'route' => 'nullable|string|max:255',
            'branch_id' => 'nullable|exists:branches,id',
            'notes' => 'nullable|string|max:2000',
        ];

        $data = $request->validate($rules);

        if (array_key_exists('branch_id', $data) && $data['branch_id'] === '') {
            $data['branch_id'] = null;
        }

        return $data;
    }

    /**
     * @return \Illuminate\Support\Collection<int, \App\Models\Branch>
     */
    private function activeBranches()
    {
        return Branch::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    /**
     * @return array{total: int, with_balance: int, total_balance: float}
     */
    private function customerStats(): array
    {
        return [
            'total' => Customer::query()->where('is_active', true)->count(),
            'with_balance' => Customer::query()
                ->where('is_active', true)
                ->where('balance', '>', 0)
                ->count(),
            'total_balance' => (float) Customer::query()
                ->where('is_active', true)
                ->sum('balance'),
        ];
    }
}
