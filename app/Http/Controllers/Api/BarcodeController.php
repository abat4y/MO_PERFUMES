<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\ProductBarcode;
use App\Services\BarcodeService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class BarcodeController extends Controller
{
    public function __construct(private BarcodeService $barcodeService) {}

    /**
     * عرض كل باركودات منتج معين
     * GET /api/products/{product}/barcodes
     */
    public function index(Product $product): JsonResponse
    {
        return response()->json(
            $product->barcodes()->orderByDesc('is_primary')->get()
        );
    }

    /**
     * توليد باركود جديد للمنتج وحفظه
     * POST /api/products/{product}/barcodes/generate
     * body: { "barcode": "optional-custom", "type": "EAN13|CODE128|QR" }
     */
    public function generate(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'barcode' => 'nullable|string|max:60|unique:product_barcodes,barcode',
            'type'    => 'nullable|in:EAN13,CODE128,QR',
        ]);

        try {
            $pb = $this->barcodeService->assignToProduct(
                $product,
                $data['barcode'] ?? null,
                $data['type'] ?? 'EAN13'
            );

            return response()->json([
                'message' => 'تم توليد الباركود بنجاح',
                'barcode' => $pb,
                'svg'     => $this->barcodeService->toSVG($pb->barcode, $pb->barcode_type),
            ], 201);
        } catch (\RuntimeException $e) {
            return response()->json(['message' => $e->getMessage()], 422);
        }
    }

    /**
     * طباعة ملصق الباركود (HTML جاهز للطابعة الحرارية)
     * GET /api/products/{product}/label?copies=2
     */
    public function printLabel(Request $request, Product $product): Response
    {
        $copies = $request->integer('copies', 1);
        $copies = max(1, min($copies, 50)); // بين 1 و 50 نسخة

        $html = $this->barcodeService->printLabel($product, $copies);

        return response($html, 200)->header('Content-Type', 'text/html; charset=UTF-8');
    }
}
