import { Head, Link, router } from '@inertiajs/react';
import { AlertTriangle, Eye, Package, Pencil, Plus, Search } from 'lucide-react';
import { FormEvent, useState } from 'react';
import ProductFormDialog, {
    type ProductFormData,
} from '@/components/accounting/product-form-dialog';
import { dashboard } from '@/routes';
import { products as productsRoute } from '@/routes/accounting';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

type Category = { id: number; name: string };
type Supplier = { id: number; name: string };

type ProductRow = {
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
    total_stock: string | number | null;
};

type Paginated<T> = {
    data: T[];
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
    from: number | null;
    to: number | null;
    links: { url: string | null; label: string; active: boolean }[];
};

type PageProps = {
    products: Paginated<ProductRow>;
    categories: Category[];
    suppliers: Supplier[];
    filters: {
        search: string;
        category_id: number | null;
        supplier_id: number | null;
    };
    stats: { total: number; low_stock: number };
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

function fmtInt(n: number): string {
    return new Intl.NumberFormat('ar-EG').format(n);
}

function fmtQty(n: number | string | null | undefined): string {
    const value =
        n === null || n === undefined ? 0 : typeof n === 'string' ? parseFloat(n) : n;
    return new Intl.NumberFormat('ar-EG', {
        maximumFractionDigits: 3,
    }).format(Number.isFinite(value) ? value : 0);
}

function showUrl(productId: number): string {
    return `/accounting/products/${productId}`;
}

function rowToForm(product: ProductRow): ProductFormData {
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

export default function ProductsPage({
    products,
    categories,
    suppliers,
    filters,
    stats,
}: PageProps) {
    const [search, setSearch] = useState(filters.search);
    const [createOpen, setCreateOpen] = useState(false);
    const [editProduct, setEditProduct] = useState<ProductRow | null>(null);

    function applyFilters(
        overrides: Partial<{
            search: string;
            category_id: number | null;
            supplier_id: number | null;
        }> = {},
    ) {
        const nextSearch = overrides.search ?? search;
        const categoryId =
            overrides.category_id !== undefined
                ? overrides.category_id
                : filters.category_id;
        const supplierId =
            overrides.supplier_id !== undefined
                ? overrides.supplier_id
                : filters.supplier_id;

        router.get(
            productsRoute.url(),
            {
                search: nextSearch || undefined,
                category_id: categoryId ?? undefined,
                supplier_id: supplierId ?? undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function onSearchSubmit(e: FormEvent) {
        e.preventDefault();
        applyFilters({ search });
    }

    const hasFilters =
        filters.search || filters.category_id || filters.supplier_id;

    return (
        <>
            <Head title="المنتجات" />
            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            المنتجات
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            إدارة الأصناف والأسعار والباركود
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="gap-1 px-3 py-1">
                            <Package className="size-3.5" />
                            {fmtInt(stats.total)} منتج
                        </Badge>
                        {stats.low_stock > 0 && (
                            <Badge
                                variant="outline"
                                className="gap-1 border-amber-500/50 px-3 py-1 text-amber-700 dark:text-amber-400"
                            >
                                <AlertTriangle className="size-3.5" />
                                مخزون منخفض: {fmtInt(stats.low_stock)}
                            </Badge>
                        )}
                        <Button
                            className="gap-1"
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />
                            منتج جديد
                        </Button>
                    </div>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg">بحث وتصفية</CardTitle>
                        <CardDescription>
                            بالاسم، الاسم العربي، SKU، أو الباركود
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={onSearchSubmit}
                            className="flex flex-wrap items-end gap-4"
                        >
                            <div className="min-w-[200px] flex-1">
                                <Label htmlFor="search" className="sr-only">
                                    بحث
                                </Label>
                                <div className="relative">
                                    <Search className="text-muted-foreground pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2" />
                                    <Input
                                        id="search"
                                        value={search}
                                        onChange={(e) =>
                                            setSearch(e.target.value)
                                        }
                                        placeholder="بحث..."
                                        className="pr-10"
                                    />
                                </div>
                            </div>
                            <Select
                                value={
                                    filters.category_id
                                        ? String(filters.category_id)
                                        : 'all'
                                }
                                onValueChange={(v) =>
                                    applyFilters({
                                        category_id:
                                            v === 'all' ? null : Number(v),
                                    })
                                }
                            >
                                <SelectTrigger className="w-[160px]">
                                    <SelectValue placeholder="التصنيف" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        كل التصنيفات
                                    </SelectItem>
                                    {categories.map((c) => (
                                        <SelectItem
                                            key={c.id}
                                            value={String(c.id)}
                                        >
                                            {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Select
                                value={
                                    filters.supplier_id
                                        ? String(filters.supplier_id)
                                        : 'all'
                                }
                                onValueChange={(v) =>
                                    applyFilters({
                                        supplier_id:
                                            v === 'all' ? null : Number(v),
                                    })
                                }
                            >
                                <SelectTrigger className="w-[160px]">
                                    <SelectValue placeholder="المورد" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        كل الموردين
                                    </SelectItem>
                                    {suppliers.map((s) => (
                                        <SelectItem
                                            key={s.id}
                                            value={String(s.id)}
                                        >
                                            {s.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <Button type="submit">بحث</Button>
                            {hasFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        setSearch('');
                                        router.get(productsRoute.url(), {}, {
                                            replace: true,
                                        });
                                    }}
                                >
                                    مسح
                                </Button>
                            )}
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/40 text-right">
                                        <th className="px-4 py-3 font-medium">
                                            المنتج
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            SKU
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            التصنيف
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            البيع
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            المخزون
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            إجراءات
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {products.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={6}
                                                className="text-muted-foreground px-4 py-12 text-center"
                                            >
                                                لا توجد منتجات مطابقة
                                            </td>
                                        </tr>
                                    ) : (
                                        products.data.map((product) => (
                                            <tr
                                                key={product.id}
                                                className="border-b last:border-0 hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3">
                                                    <Link
                                                        href={showUrl(
                                                            product.id,
                                                        )}
                                                        className="font-medium hover:underline"
                                                    >
                                                        {product.name_ar ||
                                                            product.name}
                                                    </Link>
                                                    {product.name_ar &&
                                                        product.name !==
                                                            product.name_ar && (
                                                            <p className="text-muted-foreground text-xs">
                                                                {product.name}
                                                            </p>
                                                        )}
                                                </td>
                                                <td className="text-muted-foreground px-4 py-3 font-mono text-xs">
                                                    {product.sku ?? '—'}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {product.category?.name ??
                                                        '—'}
                                                </td>
                                                <td className="px-4 py-3 tabular-nums">
                                                    {fmtCurrency(
                                                        product.selling_price,
                                                    )}
                                                </td>
                                                <td className="px-4 py-3 tabular-nums">
                                                    {fmtQty(product.total_stock)}{' '}
                                                    <span className="text-muted-foreground text-xs">
                                                        {UNIT_LABELS[
                                                            product.unit
                                                        ] ?? product.unit}
                                                    </span>
                                                </td>
                                                <td className="px-4 py-3">
                                                    <div className="flex flex-wrap gap-1">
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 gap-1 px-2"
                                                            asChild
                                                        >
                                                            <Link
                                                                href={showUrl(
                                                                    product.id,
                                                                )}
                                                            >
                                                                <Eye className="size-3.5" />
                                                                عرض
                                                            </Link>
                                                        </Button>
                                                        <Button
                                                            variant="ghost"
                                                            size="sm"
                                                            className="h-8 gap-1 px-2"
                                                            onClick={() =>
                                                                setEditProduct(
                                                                    product,
                                                                )
                                                            }
                                                        >
                                                            <Pencil className="size-3.5" />
                                                            تعديل
                                                        </Button>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {products.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                                <p className="text-muted-foreground text-xs">
                                    عرض {products.from ?? 0}–{products.to ?? 0}{' '}
                                    من {fmtInt(products.total)}
                                </p>
                                <nav className="flex flex-wrap gap-1">
                                    {products.links.map((link, i) => {
                                        if (!link.url) {
                                            return (
                                                <span
                                                    key={i}
                                                    className="text-muted-foreground inline-flex min-w-9 items-center justify-center rounded-md px-2 py-1 text-xs"
                                                    dangerouslySetInnerHTML={{
                                                        __html: link.label,
                                                    }}
                                                />
                                            );
                                        }
                                        return (
                                            <Link
                                                key={i}
                                                href={link.url}
                                                className={`inline-flex min-w-9 items-center justify-center rounded-md px-2 py-1 text-xs transition ${
                                                    link.active
                                                        ? 'bg-primary text-primary-foreground'
                                                        : 'hover:bg-muted'
                                                }`}
                                                preserveScroll
                                                dangerouslySetInnerHTML={{
                                                    __html: link.label,
                                                }}
                                            />
                                        );
                                    })}
                                </nav>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <ProductFormDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                mode="create"
                categories={categories}
                suppliers={suppliers}
                storeUrl="/accounting/products"
            />

            <ProductFormDialog
                open={editProduct !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditProduct(null);
                    }
                }}
                mode="edit"
                product={editProduct ? rowToForm(editProduct) : null}
                categories={categories}
                suppliers={suppliers}
                storeUrl="/accounting/products"
                updateUrl={
                    editProduct
                        ? `/accounting/products/${editProduct.id}`
                        : undefined
                }
            />
        </>
    );
}

ProductsPage.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
        { title: 'المنتجات', href: productsRoute() },
    ],
};
