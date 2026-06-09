import { Head, Link, router } from '@inertiajs/react';
import { ArrowRight, FileText, Pencil } from 'lucide-react';
import { FormEvent, useState } from 'react';
import SupplierFormDialog, {
    type SupplierFormData,
} from '@/components/accounting/supplier-form-dialog';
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
import { dashboard } from '@/routes';
import { suppliers as suppliersRoute } from '@/routes/accounting';

type Currency = {
    id: number;
    code: string;
    name: string;
};

type Supplier = {
    id: number;
    name: string;
    phone: string | null;
    address: string | null;
    balance: string;
    notes: string | null;
    currency: Currency | null;
};

type LedgerEntry = {
    id: number;
    debit: string;
    credit: string;
    balance: string;
    description: string | null;
    reference_type: string | null;
    entry_date: string;
};

type PageProps = {
    supplier: Supplier;
    entries: LedgerEntry[];
    filters: { from: string; to: string };
    currencies: Currency[];
};

function fmtCurrency(n: number | string): string {
    const value = typeof n === 'string' ? parseFloat(n) : n;
    return new Intl.NumberFormat('ar-EG', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(Number.isFinite(value) ? value : 0);
}

function fmtDate(iso: string): string {
    return new Intl.DateTimeFormat('ar-EG', {
        dateStyle: 'medium',
        timeStyle: 'short',
    }).format(new Date(iso));
}

function ledgerUrl(supplierId: number, query?: Record<string, string>) {
    const base = `/accounting/suppliers/${supplierId}/ledger`;
    if (!query || Object.keys(query).length === 0) {
        return base;
    }
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
        if (v) {
            params.set(k, v);
        }
    }
    const qs = params.toString();
    return qs ? `${base}?${qs}` : base;
}

export default function SupplierLedger({
    supplier,
    entries,
    filters,
    currencies,
}: PageProps) {
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    const [editOpen, setEditOpen] = useState(false);

    const balance = parseFloat(supplier.balance);

    const formSupplier: SupplierFormData = {
        id: supplier.id,
        name: supplier.name,
        phone: supplier.phone ?? '',
        address: supplier.address ?? '',
        currency_id: supplier.currency?.id
            ? String(supplier.currency.id)
            : '',
        notes: supplier.notes ?? '',
    };

    function onFilterSubmit(e: FormEvent) {
        e.preventDefault();
        router.get(
            ledgerUrl(supplier.id, { from, to }),
            {},
            { preserveState: true, replace: true },
        );
    }

    return (
        <>
            <Head title={`كشف حساب — ${supplier.name}`} />
            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <div className="text-muted-foreground mb-2 flex items-center gap-2 text-sm">
                            <Link
                                href={suppliersRoute.url()}
                                className="hover:text-foreground inline-flex items-center gap-1"
                            >
                                الموردون
                                <ArrowRight className="size-4 rtl:rotate-180" />
                            </Link>
                            <span>كشف حساب</span>
                        </div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {supplier.name}
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            {[
                                supplier.phone,
                                supplier.address,
                                supplier.currency
                                    ? `${supplier.currency.name} (${supplier.currency.code})`
                                    : null,
                            ]
                                .filter(Boolean)
                                .join(' · ') || '—'}
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge
                            variant={balance > 0 ? 'default' : 'secondary'}
                            className="px-3 py-1 text-base"
                        >
                            الرصيد: {fmtCurrency(balance)}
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

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg">تصفية بالتاريخ</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={onFilterSubmit}
                            className="flex flex-wrap items-end gap-4"
                        >
                            <div className="grid gap-2">
                                <Label htmlFor="from">من</Label>
                                <Input
                                    id="from"
                                    type="date"
                                    value={from}
                                    onChange={(e) => setFrom(e.target.value)}
                                    className="w-40"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label htmlFor="to">إلى</Label>
                                <Input
                                    id="to"
                                    type="date"
                                    value={to}
                                    onChange={(e) => setTo(e.target.value)}
                                    className="w-40"
                                />
                            </div>
                            <Button type="submit">تطبيق</Button>
                            {(filters.from || filters.to) && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        setFrom('');
                                        setTo('');
                                        router.get(
                                            ledgerUrl(supplier.id),
                                            {},
                                            { replace: true },
                                        );
                                    }}
                                >
                                    مسح
                                </Button>
                            )}
                        </form>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2 text-lg">
                            <FileText className="size-5" />
                            حركات الحساب
                        </CardTitle>
                        <CardDescription>
                            {entries.length === 0
                                ? 'لا توجد حركات مسجّلة لهذا المورد في الفترة المحددة.'
                                : `${entries.length} حركة`}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="p-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead>
                                    <tr className="border-b bg-muted/40 text-right">
                                        <th className="px-4 py-3 font-medium">
                                            التاريخ
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            البيان
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            مدين
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            دائن
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            الرصيد
                                        </th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {entries.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={5}
                                                className="text-muted-foreground px-4 py-12 text-center"
                                            >
                                                لا توجد حركات
                                            </td>
                                        </tr>
                                    ) : (
                                        entries.map((entry) => (
                                            <tr
                                                key={entry.id}
                                                className="border-b last:border-0"
                                            >
                                                <td className="text-muted-foreground whitespace-nowrap px-4 py-3">
                                                    {fmtDate(entry.entry_date)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {entry.description ??
                                                        entry.reference_type ??
                                                        '—'}
                                                </td>
                                                <td className="px-4 py-3 tabular-nums">
                                                    {parseFloat(entry.debit) > 0
                                                        ? fmtCurrency(
                                                              entry.debit,
                                                          )
                                                        : '—'}
                                                </td>
                                                <td className="px-4 py-3 tabular-nums">
                                                    {parseFloat(entry.credit) >
                                                    0
                                                        ? fmtCurrency(
                                                              entry.credit,
                                                          )
                                                        : '—'}
                                                </td>
                                                <td className="px-4 py-3 font-medium tabular-nums">
                                                    {fmtCurrency(entry.balance)}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </CardContent>
                </Card>
            </div>

            <SupplierFormDialog
                open={editOpen}
                onOpenChange={setEditOpen}
                mode="edit"
                supplier={formSupplier}
                currencies={currencies}
                storeUrl="/accounting/suppliers"
                updateUrl={`/accounting/suppliers/${supplier.id}`}
            />
        </>
    );
}

SupplierLedger.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
        { title: 'الموردون', href: suppliersRoute() },
        { title: 'كشف حساب', href: '#' },
    ],
};
