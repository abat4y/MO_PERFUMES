import { Head, Link } from '@inertiajs/react';
import { ArrowRight, Package, Pencil } from 'lucide-react';
import { useState } from 'react';
import ProductFormDialog, {
    type ProductFormData,
} from '@/components/accounting/product-form-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { dashboard } from '@/routes';
import { products as productsRoute } from '@/routes/accounting';

type Category = { id: number; name: string };
type Supplier = { id: number; name: string };

type InventoryRow = {
    id: number;
    quantity_on_hand: string;
    min_stock_alert: string;
    avg_cost: string;
    branch: { id: number; name: string };
};

type BarcodeRow = {
    id: number;
    barcode: string;
    barcode_type: string;
    is_primary: boolean;
};

type Product = {
    id: number;
    name: string;
    name_ar: string | null;
    sku: string | null;
    barcode: string | null;
    unit: string;
    cost_price: string;
    selling_price: string;
    wholesale_price: string;
    notes: string | null;
    category: Category | null;
    supplier: Supplier | null;
    inventory: InventoryRow[];
    barcodes: BarcodeRow[];
};

type PageProps = {
    product: Product;
    categories: Category[];
    suppliers: Supplier[];
};

const UNIT_LABELS: Record<string, string> = {
    piece: 'قطعة',
    ml: 'مل',
    gram: 'جرام',
    box: 'علبة',
    kg: 'كيلو',
};

function fmtCurrency(n: number | string): string {
    const value = typeof n === 'string' ? parseFloat(n) : n;
    return new Intl.NumberFormat('ar-EG', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);
}

function fmtQty(n: number | string): string {
    const value = typeof n === 'string' ? parseFloat(n) : n;
    return new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 3 }).format(
        Number.isFinite(value) ? value : 0,
    );
}

function toForm(product: Product): ProductFormData {
    return {
        id: product.id,
        name: product.name,
        name_ar: product.name_ar ?? '',
        sku: product.sku ?? '',
        barcode: product.barcode ?? '',
        category_id: product.category?.id ? String(product.category.id) : '',
        supplier_id: product.supplier?.id ? String(product.supplier.id) : '',
        unit: product.unit,
        cost_price: product.cost_price,
        selling_price: product.selling_price,
        wholesale_price: product.wholesale_price,
        notes: product.notes ?? '',
    };
}

export default function ProductShow({
    product,
    categories,
    suppliers,
}: PageProps) {
    const [editOpen, setEditOpen] = useState(false);
    const totalStock = product.inventory.reduce(
        (sum, row) => sum + parseFloat(row.quantity_on_hand),
        0,
    );
    const displayName = product.name_ar || product.name;

    return (
        <>
            <Head title={displayName} />
            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="text-muted-foreground mb-2 flex items-center gap-2 text-sm">
                            <Link
                                href={productsRoute.url()}
                                className="hover:text-foreground inline-flex items-center gap-1"
                            >
                                المنتجات
                                <ArrowRight className="size-4 rtl:rotate-180" />
                            </Link>
                            <span>تفاصيل المنتج</span>
                        </div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {displayName}
                        </h1>
                        {product.name_ar && product.name !== product.name_ar && (
                            <p className="text-muted-foreground mt-1 text-sm">
                                {product.name}
                            </p>
                        )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="gap-1 px-3 py-1">
                            <Package className="size-3.5" />
                            المخزون: {fmtQty(totalStock)}{' '}
                            {UNIT_LABELS[product.unit] ?? product.unit}
                        </Badge>
                        <Button
                            variant="outline"
                            size="sm"
                            className="gap-1"
                            onClick={() => setEditOpen(true)}
                        >
                            <Pencil className="size-4" />
                            تعديل
                        </Button>
                    </div>
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">البيانات</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <Row label="SKU" value={product.sku} mono />
                            <Row label="باركود" value={product.barcode} mono />
                            <Row
                                label="التصنيف"
                                value={product.category?.name}
                            />
                            <Row label="المورد" value={product.supplier?.name} />
                            <Row
                                label="الوحدة"
                                value={
                                    UNIT_LABELS[product.unit] ?? product.unit
                                }
                            />
                            {product.notes && (
                                <Row label="ملاحظات" value={product.notes} />
                            )}
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">الأسعار</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-2 text-sm">
                            <Row
                                label="التكلفة"
                                value={fmtCurrency(product.cost_price)}
                            />
                            <Row
                                label="البيع"
                                value={fmtCurrency(product.selling_price)}
                            />
                            <Row
                                label="الجملة"
                                value={fmtCurrency(product.wholesale_price)}
                            />
                        </CardContent>
                    </Card>
                </div>

                <Card>
                    <CardHeader>
                        <CardTitle className="text-lg">
                            المخزون حسب الفرع
                        </CardTitle>
                        <CardDescription>
                            أرصدة المخازن المسجّلة لهذا المنتج
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/40 text-right">
                                        <th className="px-4 py-3 font-medium">
                                            الفرع
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            الكمية
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            حد التنبيه
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            متوسط التكلفة
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {product.inventory.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={4}
                                                className="text-muted-foreground px-4 py-8 text-center"
                                            >
                                                لا يوجد مخزون مسجّل — يُحدَّث
                                                عبر المشتريات أو تعديل المخزون
                                            </td>
                                        </tr>
                                    ) : (
                                        product.inventory.map((row) => {
                                            const qty = parseFloat(
                                                row.quantity_on_hand,
                                            );
                                            const min = parseFloat(
                                                row.min_stock_alert,
                                            );
                                            const low =
                                                min > 0 && qty <= min;
                                            return (
                                                <tr
                                                    key={row.id}
                                                    className="border-b last:border-0"
                                                >
                                                    <td className="px-4 py-3 font-medium">
                                                        {row.branch.name}
                                                    </td>
                                                    <td
                                                        className={`px-4 py-3 tabular-nums ${low ? 'font-medium text-amber-700 dark:text-amber-400' : ''}`}
                                                    >
                                                        {fmtQty(qty)}
                                                    </td>
                                                    <td className="text-muted-foreground px-4 py-3 tabular-nums">
                                                        {min > 0
                                                            ? fmtQty(min)
                                                            : '—'}
                                                    </td>
                                                    <td className="px-4 py-3 tabular-nums">
                                                        {fmtCurrency(
                                                            row.avg_cost,
                                                        )}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>

                {product.barcodes.length > 0 && (
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">
                                باركودات إضافية
                            </CardTitle>
                        </CardHeader>
                        <CardContent>
                            <ul className="space-y-1 font-mono text-sm">
                                {product.barcodes.map((b) => (
                                    <li key={b.id}>
                                        {b.barcode}
                                        {b.is_primary && (
                                            <span className="text-muted-foreground mr-2 text-xs">
                                                (رئيسي)
                                            </span>
                                        )}
                                    </li>
                                ))}
                            </ul>
                        </CardContent>
                    </Card>
                )}
            </div>

            <ProductFormDialog
                open={editOpen}
                onOpenChange={setEditOpen}
                mode="edit"
                product={toForm(product)}
                categories={categories}
                suppliers={suppliers}
                storeUrl="/accounting/products"
                updateUrl={`/accounting/products/${product.id}`}
            />
        </>
    );
}

function Row({
    label,
    value,
    mono,
}: {
    label: string;
    value?: string | null;
    mono?: boolean;
}) {
    return (
        <div className="flex justify-between gap-4 border-b border-dashed py-2 last:border-0">
            <span className="text-muted-foreground">{label}</span>
            <span
                className={
                    mono ? 'font-mono text-xs' : 'font-medium text-left'
                }
            >
                {value ?? '—'}
            </span>
        </div>
    );
}

ProductShow.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
        { title: 'المنتجات', href: productsRoute() },
        { title: 'تفاصيل', href: '#' },
    ],
};
