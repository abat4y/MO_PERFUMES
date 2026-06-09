<?php

namespace App\Http\Controllers\Accounting;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductCategory;
use App\Models\Supplier;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class ProductsController extends Controller
{
    public function index(Request $request): Response
    {
        $search = $request->string('search')->trim()->toString();
        $categoryId = $request->integer('category_id') ?: null;
        $supplierId = $request->integer('supplier_id') ?: null;

        $products = Product::query()
            ->with(['category:id,name', 'supplier:id,name'])
            ->withSum('inventory as total_stock', 'quantity_on_hand')
            ->where('is_active', true)
            ->when($search !== '', function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->where('name', 'like', "%{$search}%")
                        ->orWhere('name_ar', 'like', "%{$search}%")
                        ->orWhere('sku', 'like', "%{$search}%")
                        ->orWhere('barcode', 'like', "%{$search}%");
                });
            })
            ->when($categoryId, fn ($q) => $q->where('category_id', $categoryId))
            ->when($supplierId, fn ($q) => $q->where('supplier_id', $supplierId))
            ->orderBy('name')
            ->paginate($request->integer('per_page', 25))
            ->withQueryString();

        return Inertia::render('accounting/products', [
            'products' => $products,
            'categories' => $this->categories(),
            'suppliers' => $this->suppliers(),
            'filters' => [
                'search' => $search,
                'category_id' => $categoryId,
                'supplier_id' => $supplierId,
            ],
            'stats' => $this->productStats(),
        ]);
    }

    public function show(Product $product): Response
    {
        $product->load([
            'category:id,name',
            'supplier:id,name',
            'inventory.branch:id,name',
            'barcodes',
        ]);

        return Inertia::render('accounting/products/show', [
            'product' => $product,
            'categories' => $this->categories(),
            'suppliers' => $this->suppliers(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $product = Product::create($this->validated($request));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => "تم إضافة المنتج «{$product->name}» بنجاح.",
        ]);

        return redirect()->route('accounting.products');
    }

    public function update(Request $request, Product $product): RedirectResponse
    {
        $product->update($this->validated($request, $product, updating: true));

        Inertia::flash('toast', [
            'type' => 'success',
            'message' => 'تم تحديث بيانات المنتج.',
        ]);

        return redirect()->back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request, ?Product $product = null, bool $updating = false): array
    {
        $skuRule = 'nullable|string|max:50';
        if ($product) {
            $skuRule .= "|unique:products,sku,{$product->id}";
        } else {
            $skuRule .= '|unique:products,sku';
        }

        $rules = [
            'name' => ($updating ? 'sometimes|' : '').'required|string|max:255',
            'name_ar' => 'nullable|string|max:255',
            'sku' => $skuRule,
            'barcode' => 'nullable|string|max:100',
            'category_id' => 'nullable|exists:product_categories,id',
            'supplier_id' => 'nullable|exists:suppliers,id',
            'unit' => 'in:piece,ml,gram,box,kg',
            'cost_price' => ($updating ? 'sometimes|' : '').'required|numeric|min:0',
            'selling_price' => ($updating ? 'sometimes|' : '').'required|numeric|min:0',
            'wholesale_price' => 'nullable|numeric|min:0',
            'notes' => 'nullable|string|max:2000',
        ];

        $data = $request->validate($rules);

        foreach (['category_id', 'supplier_id'] as $key) {
            if (array_key_exists($key, $data) && $data[$key] === '') {
                $data[$key] = null;
            }
        }

        if (! $updating && empty($data['sku'])) {
            $data['sku'] = Product::generateSku();
        }

        if (empty($data['wholesale_price'])) {
            $data['wholesale_price'] = 0;
        }

        return $data;
    }

    /**
     * @return \Illuminate\Support\Collection<int, \App\Models\ProductCategory>
     */
    private function categories()
    {
        return ProductCategory::query()
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    /**
     * @return \Illuminate\Support\Collection<int, \App\Models\Supplier>
     */
    private function suppliers()
    {
        return Supplier::query()
            ->where('is_active', true)
            ->orderBy('name')
            ->get(['id', 'name']);
    }

    /**
     * @return array{total: int, low_stock: int}
     */
    private function productStats(): array
    {
        return [
            'total' => Product::query()->where('is_active', true)->count(),
            'low_stock' => Product::query()
                ->where('is_active', true)
                ->whereHas('inventory', function ($q) {
                    $q->whereColumn('quantity_on_hand', '<=', 'min_stock_alert')
                        ->where('min_stock_alert', '>', 0);
                })
                ->count(),
        ];
    }
}
