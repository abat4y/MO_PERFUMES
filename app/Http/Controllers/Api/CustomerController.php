<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Customer;
use App\Models\AccountLedger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class CustomerController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $customers = Customer::query()
            ->when($request->search, fn($q, $s) =>
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('phone', 'like', "%{$s}%")
            )
            ->when($request->region, fn($q, $r) => $q->where('region', $r))
            ->when($request->branch_id, fn($q, $b) => $q->where('branch_id', $b))
            ->when($request->has_balance, fn($q) => $q->where('balance', '>', 0))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 30));

        return response()->json($customers);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'      => 'required|string|max:255',
            'phone'     => 'nullable|string|max:20',
            'address'   => 'nullable|string',
            'region'    => 'nullable|string',
            'route'     => 'nullable|string',
            'branch_id' => 'nullable|exists:branches,id',
            'notes'     => 'nullable|string',
        ]);
        $customer = Customer::create($data);
        return response()->json($customer, 201);
    }

    public function show(Customer $customer): JsonResponse
    {
        return response()->json($customer->load('branch'));
    }

    public function update(Request $request, Customer $customer): JsonResponse
    {
        $data = $request->validate([
            'name'      => 'sometimes|required|string|max:255',
            'phone'     => 'nullable|string|max:20',
            'address'   => 'nullable|string',
            'region'    => 'nullable|string',
            'route'     => 'nullable|string',
            'branch_id' => 'nullable|exists:branches,id',
            'notes'     => 'nullable|string',
            'is_active' => 'boolean',
        ]);
        $customer->update($data);
        return response()->json($customer);
    }

    public function destroy(Customer $customer): JsonResponse
    {
        $customer->update(['is_active' => false]);
        return response()->json(['message' => 'تم إلغاء تفعيل العميل']);
    }

    public function statement(Request $request, Customer $customer): JsonResponse
    {
        $entries = AccountLedger::query()
            ->where('entity_type', 'customer')
            ->where('entity_id', $customer->id)
            ->when($request->from, fn($q, $d) => $q->whereDate('entry_date', '>=', $d))
            ->when($request->to,   fn($q, $d) => $q->whereDate('entry_date', '<=', $d))
            ->orderBy('entry_date')
            ->get();

        return response()->json([
            'customer'       => $customer,
            'current_balance'=> $customer->balance,
            'entries'        => $entries,
        ]);
    }
}
