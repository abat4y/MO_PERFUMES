import { Head, Link } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowUpRight,
    Banknote,
    Package,
    ShoppingCart,
    TrendingUp,
    Truck,
    Users,
} from 'lucide-react';
import { dashboard } from '@/routes';
import { index as posIndex } from '@/routes/pos';
import {
    customers,
    inventory,
    products,
    purchases,
    reports,
    sales,
    suppliers,
} from '@/routes/accounting';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

type SummaryBlock = {
    period: { from: string; to: string };
    branch_id: number | null;
    sales: {
        total: number;
        paid: number;
        remaining: number;
        count: number;
    };
    cost_of_goods: number;
    gross_profit: number;
    expenses: number;
    purchases: number;
    net_profit: number;
};

type Branch = {
    id: number;
    name: string;
    type: string;
};

type PageProps = {
    stats: {
        today: SummaryBlock;
        month: SummaryBlock;
        counts: {
            products: number;
            customers: number;
            suppliers: number;
            low_stock_skus: number;
        };
    };
    branches: Branch[];
    filterBranchId: number | null;
};

function fmtCurrency(n: number): string {
    return new Intl.NumberFormat('ar-EG', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
    }).format(n);
}

function fmtInt(n: number): string {
    return new Intl.NumberFormat('ar-EG').format(n);
}

export default function Dashboard({
    stats,
    branches,
    filterBranchId,
}: PageProps) {
    const scopeLabel =
        filterBranchId === null
            ? 'جميع الفروع'
            : branches.find((b) => b.id === filterBranchId)?.name ?? 'فرعك';

    const quickLinks = [
        {
            title: 'نقطة البيع',
            href: posIndex(),
            icon: ShoppingCart,
            description: 'الكاشير والبحث بالباركود',
        },
        {
            title: 'المنتجات',
            href: products(),
            icon: Package,
            description: 'الأصناف والباركود',
        },
        {
            title: 'المبيعات',
            href: sales(),
            icon: TrendingUp,
            description: 'الفواتير والمرتجعات',
        },
        {
            title: 'المشتريات',
            href: purchases(),
            icon: Truck,
            description: 'الموردون والمخزون الوارد',
        },
        {
            title: 'العملاء',
            href: customers(),
            icon: Users,
            description: 'الذمم وكشوف الحساب',
        },
        {
            title: 'الموردون',
            href: suppliers(),
            icon: Truck,
            description: 'ذمم الموردين',
        },
        {
            title: 'المخزون',
            href: inventory(),
            icon: Package,
            description: 'الأرصدة والتنبيهات',
        },
        {
            title: 'التقارير',
            href: reports(),
            icon: Banknote,
            description: 'ملخصات وأرباح',
        },
    ];

    return (
        <>
            <Head title="لوحة التحكم" />
            <div className="flex flex-1 flex-col gap-6 p-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            لوحة التحكم
                        </h1>
                        <p className="text-muted-foreground text-sm">
                            نظرة على المبيعات والمصروفات — النطاق:{' '}
                            <span className="font-medium text-foreground">
                                {scopeLabel}
                            </span>
                        </p>
                    </div>
                    <Button variant="outline" size="sm" asChild>
                        <Link href={posIndex()} className="gap-2">
                            فتح الكاشير
                            <ArrowUpRight className="size-4 rtl:rotate-180" />
                        </Link>
                    </Button>
                </div>

                {stats.counts.low_stock_skus > 0 && (
                    <Card className="border-amber-500/40 bg-amber-500/5">
                        <CardHeader className="flex flex-row items-center gap-2 space-y-0 pb-2">
                            <AlertTriangle className="size-5 text-amber-600 dark:text-amber-400" />
                            <CardTitle className="text-base">
                                تنبيه مخزون
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm text-muted-foreground">
                            يوجد{' '}
                            <span className="font-semibold text-foreground">
                                {fmtInt(stats.counts.low_stock_skus)}
                            </span>{' '}
                            صنفاً عند أو تحت حد التنبيه. راجع شاشة المخزون.
                        </CardContent>
                    </Card>
                )}

                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>مبيعات اليوم</CardDescription>
                            <CardTitle className="text-2xl tabular-nums">
                                {fmtCurrency(stats.today.sales.total)}{' '}
                                <span className="text-muted-foreground text-base font-normal">
                                    ج.م
                                </span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-muted-foreground text-xs">
                            {fmtInt(stats.today.sales.count)} فاتورة مكتملة
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>صافي الربح اليوم</CardDescription>
                            <CardTitle className="text-2xl tabular-nums">
                                {fmtCurrency(stats.today.net_profit)}{' '}
                                <span className="text-muted-foreground text-base font-normal">
                                    ج.م
                                </span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-muted-foreground text-xs">
                            بعد خصم تكلفة البضاعة والمصروفات
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>مبيعات الشهر</CardDescription>
                            <CardTitle className="text-2xl tabular-nums">
                                {fmtCurrency(stats.month.sales.total)}{' '}
                                <span className="text-muted-foreground text-base font-normal">
                                    ج.م
                                </span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-muted-foreground text-xs">
                            من أول الشهر حتى اليوم
                        </CardContent>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>صافي ربح الشهر</CardDescription>
                            <CardTitle className="text-2xl tabular-nums">
                                {fmtCurrency(stats.month.net_profit)}{' '}
                                <span className="text-muted-foreground text-base font-normal">
                                    ج.م
                                </span>
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="text-muted-foreground text-xs">
                            مشتريات الشهر:{' '}
                            {fmtCurrency(stats.month.purchases)} ج.م
                        </CardContent>
                    </Card>
                </div>

                <div className="grid gap-4 md:grid-cols-3">
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>المنتجات النشطة</CardDescription>
                            <CardTitle className="text-xl tabular-nums">
                                {fmtInt(stats.counts.products)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>العملاء</CardDescription>
                            <CardTitle className="text-xl tabular-nums">
                                {fmtInt(stats.counts.customers)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                    <Card>
                        <CardHeader className="pb-2">
                            <CardDescription>الموردون</CardDescription>
                            <CardTitle className="text-xl tabular-nums">
                                {fmtInt(stats.counts.suppliers)}
                            </CardTitle>
                        </CardHeader>
                    </Card>
                </div>

                <div>
                    <h2 className="mb-3 text-lg font-medium">اختصارات المحاسبة</h2>
                    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {quickLinks.map((item) => (
                            <Link
                                key={item.title}
                                href={item.href}
                                className="group rounded-xl border border-sidebar-border/70 bg-card p-4 transition hover:border-primary/30 hover:bg-accent/40 dark:border-sidebar-border"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <item.icon className="text-muted-foreground size-5 shrink-0" />
                                    <ArrowUpRight className="text-muted-foreground size-4 opacity-0 transition group-hover:opacity-100 rtl:rotate-180" />
                                </div>
                                <p className="mt-3 font-medium">{item.title}</p>
                                <p className="text-muted-foreground mt-1 text-xs leading-snug">
                                    {item.description}
                                </p>
                            </Link>
                        ))}
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'لوحة التحكم',
            href: dashboard(),
        },
    ],
};
