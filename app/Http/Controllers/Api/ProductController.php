<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Supplier;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = Product::query()
            ->with(['category', 'supplier'])
            ->when($request->search, fn($q, $s) =>
                $q->where('name', 'like', "%{$s}%")
                  ->orWhere('name_ar', 'like', "%{$s}%")
                  ->orWhere('sku', 'like', "%{$s}%")
                  ->orWhere('barcode', 'like', "%{$s}%")
            )
            ->when($request->category_id, fn($q, $c) => $q->where('category_id', $c))
            ->when($request->supplier_id, fn($q, $s) => $q->where('supplier_id', $s))
            ->when($request->boolean('active_only', true), fn($q) => $q->where('is_active', true))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 20));

        return response()->json($products);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name'            => 'required|string|max:255',
            'name_ar'         => 'nullable|string|max:255',
            'sku'             => 'nullable|string|unique:products,sku',
            'barcode'         => 'nullable|string',
            'category_id'     => 'nullable|exists:product_categories,id',
            'supplier_id'     => 'nullable|exists:suppliers,id',
            'unit'            => 'in:piece,ml,gram,box,kg',
            'cost_price'      => 'required|numeric|min:0',
            'selling_price'   => 'required|numeric|min:0',
            'wholesale_price' => 'nullable|numeric|min:0',
            'notes'           => 'nullable|string',
            'is_active'       => 'boolean',
        ]);

        if (empty($data['sku'])) {
            $data['sku'] = Product::generateSku();
        }

        $product = Product::create($data);

        return response()->json($product->load('category', 'supplier'), 201);
    }

    public function show(Product $product): JsonResponse
    {
        return response()->json(
            $product->load('category', 'supplier', 'barcodes', 'inventory.branch')
        );
    }

    public function update(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'name'            => 'sometimes|required|string|max:255',
            'name_ar'         => 'nullable|string',
            'sku'             => "nullable|string|unique:products,sku,{$product->id}",
            'barcode'         => 'nullable|string',
            'category_id'     => 'nullable|exists:product_categories,id',
            'supplier_id'     => 'nullable|exists:suppliers,id',
            'unit'            => 'in:piece,ml,gram,box,kg',
            'cost_price'      => 'sometimes|numeric|min:0',
            'selling_price'   => 'sometimes|numeric|min:0',
            'wholesale_price' => 'nullable|numeric|min:0',
            'notes'           => 'nullable|string',
            'is_active'       => 'boolean',
        ]);

        $product->update($data);

        return response()->json($product->load('category', 'supplier'));
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->update(['is_active' => false]);
        return response()->json(['message' => 'تم إلغاء تفعيل المنتج']);
    }
}
