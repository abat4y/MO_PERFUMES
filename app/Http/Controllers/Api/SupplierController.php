<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AccountLedger;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class SupplierController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $suppliers = Supplier::query()
            ->when($request->search, fn($q, $s) =>
                $q->where('name', 'like', "%{$s}%")->orWhere('phone', 'like', "%{$s}%")
            )
            ->when($request->has_balance, fn($q) => $q->where('balance', '>', 0))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 30));

        return response()->json($suppliers);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'        => 'required|string|max:255',
            'phone'       => 'nullable|string|max:20',
            'address'     => 'nullable|string',
            'currency_id' => 'nullable|exists:currencies,id',
            'notes'       => 'nullable|string',
        ]);

        return response()->json(Supplier::create($data), 201);
    }

    public function show(Supplier $supplier): JsonResponse
    {
        return response()->json($supplier->load('currency'));
    }

    public function update(Request $request, Supplier $supplier): JsonResponse
    {
        $data = $request->validate([
            'name'        => 'sometimes|required|string|max:255',
            'phone'       => 'nullable|string|max:20',
            'address'     => 'nullable|string',
            'currency_id' => 'nullable|exists:currencies,id',
            'notes'       => 'nullable|string',
            'is_active'   => 'boolean',
        ]);
        $supplier->update($data);

        return response()->json($supplier);
    }

    public function destroy(Supplier $supplier): JsonResponse
    {
        $supplier->update(['is_active' => false]);

        return response()->json(['message' => 'تم إلغاء تفعيل المورد']);
    }

    public function ledger(Request $request, Supplier $supplier): JsonResponse
    {
        $entries = AccountLedger::query()
            ->where('entity_type', 'supplier')
            ->where('entity_id', $supplier->id)
            ->when($request->from, fn($q, $d) => $q->whereDate('entry_date', '>=', $d))
            ->when($request->to,   fn($q, $d) => $q->whereDate('entry_date', '<=', $d))
            ->orderBy('entry_date')
            ->get();

        return response()->json([
            'supplier'        => $supplier->load('currency'),
            'current_balance' => $supplier->balance,
            'entries'         => $entries,
        ]);
    }
}
