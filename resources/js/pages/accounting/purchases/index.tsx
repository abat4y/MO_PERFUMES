import { Head, Link, router } from '@inertiajs/react';
import { FormEvent, useState } from 'react';
import {
    ArrowDownToLine,
    CreditCard,
    FileText,
    Plus,
    Search,
} from 'lucide-react';
import { dashboard } from '@/routes';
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
import SupplierPaymentDialog from '@/components/accounting/supplier-payment-dialog';

type Supplier = { id: number; name: string; balance: string | number };
type Branch = { id: number; name: string };
type Currency = { id: number; code: string; name: string };

type Purchase = {
    id: number;
    invoice_no: string | null;
    supplier_id: number;
    branch_id: number;
    status: 'received' | 'partial' | 'pending' | 'cancelled';
    total: string;
    paid: string;
    remaining: string;
    purchase_date: string;
    supplier: Supplier;
    branch: Branch;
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
    purchases: Paginated<Purchase>;
    suppliers: Supplier[];
    branches: Branch[];
    currencies: Currency[];
    filters: {
        supplier_id: number | null;
        branch_id: number | null;
        from: string;
        to: string;
    };
    stats: { total_purchases_count: number; total_outstanding: number };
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

function getStatusBadge(status: string) {
    switch (status) {
        case 'received':
            return <Badge variant="outline" className="border-green-500 text-green-600">مكتملة</Badge>;
        case 'partial':
            return <Badge variant="outline" className="border-amber-500 text-amber-600">جزئي</Badge>;
        case 'pending':
            return <Badge variant="outline" className="border-blue-500 text-blue-600">معلقة</Badge>;
        case 'cancelled':
            return <Badge variant="outline" className="border-red-500 text-red-600">ملغاة</Badge>;
        default:
            return <Badge variant="outline">{status}</Badge>;
    }
}

export default function PurchasesPage({
    purchases,
    suppliers,
    branches,
    currencies,
    filters,
    stats,
}: PageProps) {
    const [supplierId, setSupplierId] = useState<string>(
        filters.supplier_id ? String(filters.supplier_id) : 'all'
    );
    const [branchId, setBranchId] = useState<string>(
        filters.branch_id ? String(filters.branch_id) : 'all'
    );
    const [from, setFrom] = useState(filters.from);
    const [to, setTo] = useState(filters.to);
    
    const [paymentOpen, setPaymentOpen] = useState(false);

    function applyFilters(e?: FormEvent) {
        if (e) e.preventDefault();
        router.get(
            '/accounting/purchases',
            {
                supplier_id: supplierId === 'all' ? undefined : supplierId,
                branch_id: branchId === 'all' ? undefined : branchId,
                from: from || undefined,
                to: to || undefined,
            },
            { preserveState: true, replace: true }
        );
    }

    const hasFilters =
        supplierId !== 'all' || branchId !== 'all' || from || to;

    return (
        <>
            <Head title="المشتريات" />
            <div className="flex flex-col gap-6 p-4">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            المشتريات
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            إدارة فواتير الشراء ومديونيات الموردين.
                        </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="secondary" className="gap-1 px-3 py-1">
                            <FileText className="size-3.5" />
                            {fmtInt(stats.total_purchases_count)} فاتورة
                        </Badge>
                        <Badge
                            variant="outline"
                            className="gap-1 border-rose-500/50 px-3 py-1 text-rose-700 dark:text-rose-400"
                        >
                            <ArrowDownToLine className="size-3.5" />
                            مستحقات للموردين: {fmtCurrency(stats.total_outstanding)}
                        </Badge>
                        <Button
                            variant="outline"
                            className="gap-1"
                            onClick={() => setPaymentOpen(true)}
                        >
                            <CreditCard className="size-4" />
                            سداد لمورد
                        </Button>
                        <Button className="gap-1" asChild>
                            <Link href="/accounting/purchases/create">
                                <Plus className="size-4" />
                                فاتورة شراء جديدة
                            </Link>
                        </Button>
                    </div>
                </div>

                <Card>
                    <CardHeader className="pb-3">
                        <CardTitle className="text-lg">تصفية الفواتير</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <form
                            onSubmit={applyFilters}
                            className="flex flex-wrap items-end gap-4"
                        >
                            <div className="grid gap-2">
                                <Label>المورد</Label>
                                <Select
                                    value={supplierId}
                                    onValueChange={setSupplierId}
                                >
                                    <SelectTrigger className="w-[200px]">
                                        <SelectValue placeholder="كل الموردين" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">كل الموردين</SelectItem>
                                        {suppliers.map((s) => (
                                            <SelectItem key={s.id} value={String(s.id)}>
                                                {s.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="grid gap-2">
                                <Label>الفرع</Label>
                                <Select
                                    value={branchId}
                                    onValueChange={setBranchId}
                                >
                                    <SelectTrigger className="w-[160px]">
                                        <SelectValue placeholder="كل الفروع" />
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
                            </div>
                            <div className="grid gap-2">
                                <Label>من تاريخ</Label>
                                <Input
                                    type="date"
                                    value={from}
                                    onChange={(e) => setFrom(e.target.value)}
                                    dir="ltr"
                                />
                            </div>
                            <div className="grid gap-2">
                                <Label>إلى تاريخ</Label>
                                <Input
                                    type="date"
                                    value={to}
                                    onChange={(e) => setTo(e.target.value)}
                                    dir="ltr"
                                />
                            </div>
                            
                            <Button type="submit">تصفية</Button>
                            {hasFilters && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        setSupplierId('all');
                                        setBranchId('all');
                                        setFrom('');
                                        setTo('');
                                        router.get('/accounting/purchases', {}, { replace: true });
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
                                        <th className="px-4 py-3 font-medium">رقم الفاتورة</th>
                                        <th className="px-4 py-3 font-medium">التاريخ</th>
                                        <th className="px-4 py-3 font-medium">المورد</th>
                                        <th className="px-4 py-3 font-medium">الفرع</th>
                                        <th className="px-4 py-3 font-medium">الإجمالي</th>
                                        <th className="px-4 py-3 font-medium">المدفوع</th>
                                        <th className="px-4 py-3 font-medium">المتبقي</th>
                                        <th className="px-4 py-3 font-medium">الحالة</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {purchases.data.length === 0 ? (
                                        <tr>
                                            <td
                                                colSpan={8}
                                                className="text-muted-foreground px-4 py-12 text-center"
                                            >
                                                لا توجد فواتير مشتريات
                                            </td>
                                        </tr>
                                    ) : (
                                        purchases.data.map((purchase) => (
                                            <tr
                                                key={purchase.id}
                                                className="border-b last:border-0 hover:bg-muted/30"
                                            >
                                                <td className="px-4 py-3 font-medium">
                                                    {purchase.invoice_no || `#${purchase.id}`}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {new Date(purchase.purchase_date).toLocaleDateString('ar-EG')}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {purchase.supplier.name}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {purchase.branch.name}
                                                </td>
                                                <td className="px-4 py-3 tabular-nums font-semibold">
                                                    {fmtCurrency(purchase.total)} {purchase.currency?.code}
                                                </td>
                                                <td className="px-4 py-3 tabular-nums text-green-600">
                                                    {fmtCurrency(purchase.paid)}
                                                </td>
                                                <td className="px-4 py-3 tabular-nums text-rose-600">
                                                    {fmtCurrency(purchase.remaining)}
                                                </td>
                                                <td className="px-4 py-3">
                                                    {getStatusBadge(purchase.status)}
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {purchases.last_page > 1 && (
                            <div className="flex flex-wrap items-center justify-between gap-3 border-t px-4 py-3">
                                <p className="text-muted-foreground text-xs">
                                    عرض {purchases.from ?? 0}–{purchases.to ?? 0} من {fmtInt(purchases.total)}
                                </p>
                                <nav className="flex flex-wrap gap-1">
                                    {purchases.links.map((link, i) => {
                                        if (!link.url) {
                                            return (
                                                <span
                                                    key={i}
                                                    className="text-muted-foreground inline-flex min-w-9 items-center justify-center rounded-md px-2 py-1 text-xs"
                                                    dangerouslySetInnerHTML={{ __html: link.label }}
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
                                                dangerouslySetInnerHTML={{ __html: link.label }}
                                            />
                                        );
                                    })}
                                </nav>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </div>

            <SupplierPaymentDialog
                open={paymentOpen}
                onOpenChange={setPaymentOpen}
                suppliers={suppliers}
                branches={branches}
                currencies={currencies}
            />
        </>
    );
}

PurchasesPage.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
        { title: 'المشتريات', href: '/accounting/purchases' },
    ],
};
