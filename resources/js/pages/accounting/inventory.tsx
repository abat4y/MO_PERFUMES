import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import {
    AlertTriangle,
    ArrowRightLeft,
    Package,
    Settings2,
    Search,
} from 'lucide-react';
import { dashboard } from '@/routes';
import { inventory as inventoryRoute } from '@/routes/accounting';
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
import InventoryAdjustDialog from '@/components/accounting/inventory-adjust-dialog';
import InventoryTransferDialog from '@/components/accounting/inventory-transfer-dialog';

type Category = { id: number; name: string };
type Branch = { id: number; name: string };
type Product = { id: number; name: string; sku: string | null; category: Category | null };

type InventoryItem = {
    id: number;
    product_id: number;
    branch_id: number;
    quantity_on_hand: string;
    min_stock_alert: string;
    avg_cost: string;
    last_updated: string | null;
    product: Product;
    branch: Branch;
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
    inventory: Paginated<InventoryItem>;
    branches: Branch[];
    products: { id: number; name: string; sku: string | null }[];
    filters: {
        search: string;
        branch_id: number | null;
        product_id: number | null;
        low_stock: boolean;
    };
    stats: { total_items: number; low_stock: number };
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

export default function InventoryPage({
    inventory,
    branches,
    products,
    filters,
    stats,
}: PageProps) {
    const [search, setSearch] = useState(filters.search);
    const [adjustOpen, setAdjustOpen] = useState(false);
    const [transferOpen, setTransferOpen] = useState(false);

    function applyFilters(
        overrides: Partial<{
            search: string;
            branch_id: number | null;
            product_id: number | null;
            low_stock: boolean;
        }> = {},
    ) {
        const nextSearch = overrides.search ?? search;
        const branchId =
            overrides.branch_id !== undefined
                ? overrides.branch_id
                : filters.branch_id;
        const productId =
            overrides.product_id !== undefined
                ? overrides.product_id
                : filters.product_id;
        const lowStock =
            overrides.low_stock !== undefined
                ? overrides.low_stock
                : filters.low_stock;

        router.get(
            inventoryRoute.url(),
            {
                search: nextSearch || undefined,
                branch_id: branchId ?? undefined,
                product_id: productId ?? undefined,
                low_stock: lowStock ? '1' : undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function onSearchSubmit(e: FormEvent) {
        e.preventDefault();
        applyFilters({ search });
    }

    const hasFilters =
        filters.search || filters.branch_id || filters.product_id || filters.low_stock;

    return (
        <>
            <Head title="المخزون" />
            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            المخزون
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            إدارة أرصدة المنتجات في الفروع المختلفة.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="gap-1 px-3 py-1">
                            <Package className="size-3.5" />
                            {fmtInt(stats.total_items)} سجل مخزون
                        </Badge>
                        {stats.low_stock > 0 && (
                            <Badge
                                variant="outline"
                                className="cursor-pointer gap-1 border-amber-500/50 px-3 py-1 text-amber-700 transition hover:bg-amber-50 dark:text-amber-400 dark:hover:bg-amber-950/50"
                                onClick={() => applyFilters({ low_stock: true })}
                            >
                                <AlertTriangle className="size-3.5" />
                                مخزون منخفض: {fmtInt(stats.low_stock)}
                            </Badge>
                        )}
                        <Button
                            variant="outline"
                            className="gap-1"
                            onClick={() => setAdjustOpen(true)}
                        >
                            <Settings2 className="size-4" />
                            تسوية جردية
                        </Button>
                        <Button
                            className="gap-1"
                            onClick={() => setTransferOpen(true)}
                        >
                            <ArrowRightLeft className="size-4" />
                            تحويل بين الفروع
                        </Button>
                    </div>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg">بحث وتصفية</CardTitle>
                        <CardDescription>
                            بالاسم، التصنيف، أو الفرع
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
                                        onChange={(e) => setSearch(e.target.value)}
                                        placeholder="بحث..."
                                        className="pr-10"
                                    />
                                </div>
                            </div>
                            <Select
                                value={
                                    filters.branch_id
                                        ? String(filters.branch_id)
                                        : 'all'
                                }
                                onValueChange={(v) =>
                                    applyFilters({
                                        branch_id: v === 'all' ? null : Number(v),
                                    })
                                }
                            >
                                <SelectTrigger className="w-[160px]">
                                    <SelectValue placeholder="الفرع" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">كل الفروع</SelectItem>
                                    {branches.map((b) => (
                                        <SelectItem key={b.id} value={String(b.id)}>
                                            {b.name}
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
                                        router.get(inventoryRoute.url(), {}, {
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
                                            الفرع
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            الرصيد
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
                                    {inventory.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="text-muted-foreground px-4 py-12 text-center"
                                            >
                                                لا توجد بيانات مخزون
                                            </td>
                                        </tr>
                                    ) : (
                                        inventory.data.map((item) => {
                                            const isLow =
                                                parseFloat(item.quantity_on_hand) <=
                                                    parseFloat(item.min_stock_alert) &&
                                                parseFloat(item.min_stock_alert) > 0;
                                            return (
                                                <tr
                                                    key={item.id}
                                                    className="border-b last:border-0 hover:bg-muted/30"
                                                >
                                                    <td className="px-4 py-3">
                                                        <Link
                                                            href={`/accounting/products/${item.product_id}`}
                                                            className="font-medium hover:underline"
                                                        >
                                                            {item.product.name}
                                                        </Link>
                                                        {item.product.sku && (
                                                            <p className="text-muted-foreground font-mono text-xs">
                                                                {item.product.sku}
                                                            </p>
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {item.branch.name}
                                                    </td>
                                                    <td className="px-4 py-3 tabular-nums">
                                                        <span
                                                            className={
                                                                isLow
                                                                    ? 'font-bold text-amber-600 dark:text-amber-500'
                                                                    : ''
                                                            }
                                                        >
                                                            {fmtQty(
                                                                item.quantity_on_hand,
                                                            )}
                                                        </span>
                                                    </td>
                                                    <td className="px-4 py-3 tabular-nums">
                                                        {fmtQty(
                                                            item.min_stock_alert,
                                                        )}
                                                    </td>
                                                    <td className="px-4 py-3 tabular-nums">
                                                        {fmtCurrency(item.avg_cost)}
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {inventory.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                                <p className="text-muted-foreground text-xs">
                                    عرض {inventory.from ?? 0}–{inventory.to ?? 0}{' '}
                                    من {fmtInt(inventory.total)}
                                </p>
                                <nav className="flex flex-wrap gap-1">
                                    {inventory.links.map((link, i) => {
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

            <InventoryAdjustDialog
                open={adjustOpen}
                onOpenChange={setAdjustOpen}
                branches={branches}
                products={products}
            />

            <InventoryTransferDialog
                open={transferOpen}
                onOpenChange={setTransferOpen}
                branches={branches}
                products={products}
            />
        </>
    );
}

InventoryPage.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
        { title: 'المخزون', href: inventoryRoute() },
    ],
};
