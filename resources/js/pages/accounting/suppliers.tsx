import { Head, Link, router } from '@inertiajs/react';
import { FileText, Pencil, Plus, Search, Truck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import SupplierFormDialog, {
    type SupplierFormData,
} from '@/components/accounting/supplier-form-dialog';
import { dashboard } from '@/routes';
import { suppliers as suppliersRoute } from '@/routes/accounting';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

type Currency = {
    id: number;
    code: string;
    name: string;
};

type SupplierRow = {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    balance: string;
    notes: string | null;
    is_active: boolean;
    currency: Currency | null;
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
    suppliers: Paginated<SupplierRow>;
    currencies: Currency[];
    filters: {
        search: string;
        has_balance: boolean;
    };
    stats: {
        total: number;
        with_balance: number;
        total_balance: number;
    };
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

function ledgerUrl(supplierId: number): string {
    return `/accounting/suppliers/${supplierId}/ledger`;
}

function rowToForm(supplier: SupplierRow): SupplierFormData {
    return {
        id: supplier.id,
        name: supplier.name,
        phone: supplier.phone ?? '',
        address: supplier.address ?? '',
        currency_id: supplier.currency?.id
            ? String(supplier.currency.id)
            : '',
        notes: supplier.notes ?? '',
    };
}

export default function SuppliersPage({
    suppliers,
    currencies,
    filters,
    stats,
}: PageProps) {
    const [search, setSearch] = useState(filters.search);
    const [createOpen, setCreateOpen] = useState(false);
    const [editSupplier, setEditSupplier] = useState<SupplierRow | null>(null);

    function applyFilters(overrides: Partial<typeof filters> = {}) {
        const nextSearch = overrides.search ?? search;
        const nextHasBalance =
            overrides.has_balance ?? filters.has_balance;

        router.get(
            suppliersRoute.url(),
            {
                search: nextSearch || undefined,
                has_balance: nextHasBalance ? 1 : undefined,
            },
            { preserveState: true, replace: true },
        );
    }

    function onSearchSubmit(e: FormEvent) {
        e.preventDefault();
        applyFilters({ search });
    }

    return (
        <>
            <Head title="الموردون" />
            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            الموردون
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            إدارة الموردين وذممهم وكشوف الحساب
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="gap-1 px-3 py-1">
                            <Truck className="size-3.5" />
                            {fmtInt(stats.total)} مورد
                        </Badge>
                        <Badge variant="outline" className="px-3 py-1">
                            ذمم: {fmtInt(stats.with_balance)}
                        </Badge>
                        <Badge variant="outline" className="px-3 py-1">
                            إجمالي الذمم: {fmtCurrency(stats.total_balance)}
                        </Badge>
                        <Button
                            className="gap-1"
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />
                            مورد جديد
                        </Button>
                    </div>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg">بحث وتصفية</CardTitle>
                        <CardDescription>
                            ابحث بالاسم أو الهاتف
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={onSearchSubmit}
                            className="flex flex-wrap items-end gap-4"
                        >
                            <div className="min-w-[220px] flex-1">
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
                                        placeholder="اسم أو هاتف..."
                                        className="pr-10"
                                    />
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                <Checkbox
                                    id="has_balance"
                                    checked={filters.has_balance}
                                    onCheckedChange={(checked) =>
                                        applyFilters({
                                            has_balance: checked === true,
                                        })
                                    }
                                />
                                <Label
                                    htmlFor="has_balance"
                                    className="cursor-pointer text-sm font-normal"
                                >
                                    ذمم فقط
                                </Label>
                            </div>
                            <Button type="submit">بحث</Button>
                            {(filters.search || filters.has_balance) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        setSearch('');
                                        router.get(suppliersRoute.url(), {}, {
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
                                            الاسم
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            الهاتف
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            العملة
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            الرصيد
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            إجراءات
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {suppliers.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="text-muted-foreground px-4 py-12 text-center"
                                            >
                                                لا يوجد موردون مطابقون للبحث
                                            </td>
                                        </tr>
                                    ) : (
                                        suppliers.data.map((supplier) => {
                                            const balance = parseFloat(
                                                supplier.balance,
                                            );
                                            return (
                                                <tr
                                                    key={supplier.id}
                                                    className="border-b last:border-0 hover:bg-muted/30"
                                                >
                                                    <td className="px-4 py-3 font-medium">
                                                        <Link
                                                            href={ledgerUrl(
                                                                supplier.id,
                                                            )}
                                                            className="hover:underline"
                                                        >
                                                            {supplier.name}
                                                        </Link>
                                                    </td>
                                                    <td className="text-muted-foreground px-4 py-3">
                                                        {supplier.phone ?? '—'}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {supplier.currency
                                                            ? `${supplier.currency.name} (${supplier.currency.code})`
                                                            : '—'}
                                                    </td>
                                                    <td className="px-4 py-3 tabular-nums">
                                                        <span
                                                            className={
                                                                balance > 0
                                                                    ? 'font-medium text-amber-700 dark:text-amber-400'
                                                                    : ''
                                                            }
                                                        >
                                                            {fmtCurrency(
                                                                balance,
                                                            )}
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
                                                                    href={ledgerUrl(
                                                                        supplier.id,
                                                                    )}
                                                                >
                                                                    <FileText className="size-3.5" />
                                                                    كشف
                                                                </Link>
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                className="h-8 gap-1 px-2"
                                                                onClick={() =>
                                                                    setEditSupplier(
                                                                        supplier,
                                                                    )
                                                                }
                                                            >
                                                                <Pencil className="size-3.5" />
                                                                تعديل
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {suppliers.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                                <p className="text-muted-foreground text-xs">
                                    عرض {suppliers.from ?? 0}–
                                    {suppliers.to ?? 0} من{' '}
                                    {fmtInt(suppliers.total)}
                                </p>
                                <nav
                                    className="flex flex-wrap gap-1"
                                    aria-label="ترقيم الصفحات"
                                >
                                    {suppliers.links.map((link, i) => {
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

            <SupplierFormDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                mode="create"
                currencies={currencies}
                storeUrl="/accounting/suppliers"
            />

            <SupplierFormDialog
                open={editSupplier !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditSupplier(null);
                    }
                }}
                mode="edit"
                supplier={
                    editSupplier ? rowToForm(editSupplier) : null
                }
                currencies={currencies}
                storeUrl="/accounting/suppliers"
                updateUrl={
                    editSupplier
                        ? `/accounting/suppliers/${editSupplier.id}`
                        : undefined
                }
            />
        </>
    );
}

SuppliersPage.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
        { title: 'الموردون', href: suppliersRoute() },
    ],
};
