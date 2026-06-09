import { Head, Link, router } from '@inertiajs/react';
import { FileText, Pencil, Plus, Search, Users } from 'lucide-react';
import { FormEvent, useState } from 'react';
import CustomerFormDialog, {
    type CustomerFormData,
} from '@/components/accounting/customer-form-dialog';
import { dashboard } from '@/routes';
import { customers as customersRoute } from '@/routes/accounting';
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

type Branch = {
    id: number;
    name: string;
};

type CustomerRow = {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    region: string | null;
    route: string | null;
    balance: string;
    notes: string | null;
    is_active: boolean;
    branch: Branch | null;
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
    customers: Paginated<CustomerRow>;
    branches: Branch[];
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

function statementUrl(customerId: number): string {
    return `/accounting/customers/${customerId}/statement`;
}

function rowToForm(customer: CustomerRow): CustomerFormData {
    return {
        id: customer.id,
        name: customer.name,
        phone: customer.phone ?? '',
        address: customer.address ?? '',
        region: customer.region ?? '',
        route: customer.route ?? '',
        branch_id: customer.branch?.id ? String(customer.branch.id) : '',
        notes: customer.notes ?? '',
    };
}

export default function CustomersPage({
    customers,
    branches,
    filters,
    stats,
}: PageProps) {
    const [search, setSearch] = useState(filters.search);
    const [createOpen, setCreateOpen] = useState(false);
    const [editCustomer, setEditCustomer] = useState<CustomerRow | null>(null);

    function applyFilters(overrides: Partial<typeof filters> = {}) {
        const nextSearch = overrides.search ?? search;
        const nextHasBalance =
            overrides.has_balance ?? filters.has_balance;

        router.get(
            customersRoute.url(),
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
            <Head title="العملاء" />
            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            العملاء
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            إدارة العملاء، الذمم، وكشوف الحساب
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="gap-1 px-3 py-1">
                            <Users className="size-3.5" />
                            {fmtInt(stats.total)} عميل
                        </Badge>
                        <Badge variant="outline" className="px-3 py-1">
                            ذمم: {fmtInt(stats.with_balance)}
                        </Badge>
                        <Badge variant="outline" className="px-3 py-1">
                            إجمالي المديونية:{' '}
                            {fmtCurrency(stats.total_balance)}
                        </Badge>
                        <Button
                            className="gap-1"
                            onClick={() => setCreateOpen(true)}
                        >
                            <Plus className="size-4" />
                            عميل جديد
                        </Button>
                    </div>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg">بحث وتصفية</CardTitle>
                        <CardDescription>
                            ابحث بالاسم أو الهاتف أو المنطقة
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
                                        placeholder="اسم، هاتف، منطقة..."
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
                                    مديونية فقط
                                </Label>
                            </div>
                            <Button type="submit">بحث</Button>
                            {(filters.search || filters.has_balance) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        setSearch('');
                                        router.get(customersRoute.url(), {}, {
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
                                            المنطقة
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            الخط
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            الفرع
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
                                    {customers.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={7}
                                                className="text-muted-foreground px-4 py-12 text-center"
                                            >
                                                لا يوجد عملاء مطابقون للبحث
                                            </td>
                                        </tr>
                                    ) : (
                                        customers.data.map((customer) => {
                                            const balance = parseFloat(
                                                customer.balance,
                                            );
                                            return (
                                                <tr
                                                    key={customer.id}
                                                    className="border-b last:border-0 hover:bg-muted/30"
                                                >
                                                    <td className="px-4 py-3 font-medium">
                                                        <Link
                                                            href={statementUrl(
                                                                customer.id,
                                                            )}
                                                            className="hover:underline"
                                                        >
                                                            {customer.name}
                                                        </Link>
                                                    </td>
                                                    <td className="text-muted-foreground px-4 py-3">
                                                        {customer.phone ?? '—'}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {customer.region ?? '—'}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {customer.route ?? '—'}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        {customer.branch
                                                            ?.name ?? '—'}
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
                                                                    href={statementUrl(
                                                                        customer.id,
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
                                                                    setEditCustomer(
                                                                        customer,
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

                        {customers.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                                <p className="text-muted-foreground text-xs">
                                    عرض {customers.from ?? 0}–
                                    {customers.to ?? 0} من{' '}
                                    {fmtInt(customers.total)}
                                </p>
                                <nav
                                    className="flex flex-wrap gap-1"
                                    aria-label="ترقيم الصفحات"
                                >
                                    {customers.links.map((link, i) => {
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

            <CustomerFormDialog
                open={createOpen}
                onOpenChange={setCreateOpen}
                mode="create"
                branches={branches}
                storeUrl="/accounting/customers"
            />

            <CustomerFormDialog
                open={editCustomer !== null}
                onOpenChange={(open) => {
                    if (!open) {
                        setEditCustomer(null);
                    }
                }}
                mode="edit"
                customer={
                    editCustomer ? rowToForm(editCustomer) : null
                }
                branches={branches}
                storeUrl="/accounting/customers"
                updateUrl={
                    editCustomer
                        ? `/accounting/customers/${editCustomer.id}`
                        : undefined
                }
            />
        </>
    );
}

CustomersPage.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
        { title: 'العملاء', href: customersRoute() },
    ],
};
