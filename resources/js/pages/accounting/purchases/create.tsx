import { Head, Link, useForm } from '@inertiajs/react';
import { FormEvent } from 'react';
import { ArrowRight, Plus, Trash2 } from 'lucide-react';
import { dashboard } from '@/routes';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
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

type Supplier = { id: number; name: string };
type Branch = { id: number; name: string };
type Product = { id: number; name: string; sku: string | null; cost_price: string; unit: string | null };
type Currency = { id: number; code: string; name: string; is_base: boolean; exchange_rate: string };

type PageProps = {
    suppliers: Supplier[];
    branches: Branch[];
    products: Product[];
    currencies: Currency[];
};

export default function PurchaseCreatePage({
    suppliers,
    branches,
    products,
    currencies,
}: PageProps) {
    const baseCurrency = currencies.find(c => c.is_base) || currencies[0];

    const form = useForm({
        supplier_id: '',
        branch_id: '',
        invoice_no: '',
        currency_id: baseCurrency ? String(baseCurrency.id) : '',
        exchange_rate: baseCurrency ? baseCurrency.exchange_rate : '1',
        discount_amount: '0',
        notes: '',
        purchase_date: new Date().toISOString().split('T')[0],
        paid: '0',
        items: [
            { product_id: '', quantity: '1', unit_cost: '0', unit: 'piece' },
        ],
    });

    const subtotal = form.data.items.reduce((acc, item) => {
        return acc + (parseFloat(item.quantity) || 0) * (parseFloat(item.unit_cost) || 0);
    }, 0);

    const total = subtotal - (parseFloat(form.data.discount_amount) || 0);
    const remaining = total - (parseFloat(form.data.paid) || 0);

    function addItem() {
        form.setData('items', [
            ...form.data.items,
            { product_id: '', quantity: '1', unit_cost: '0', unit: 'piece' },
        ]);
    }

    function removeItem(index: number) {
        if (form.data.items.length > 1) {
            form.setData(
                'items',
                form.data.items.filter((_, i) => i !== index)
            );
        }
    }

    function updateItem(index: number, field: string, value: string) {
        const newItems = [...form.data.items];
        // @ts-ignore
        newItems[index][field] = value;
        
        // Auto-fill unit cost when product is selected
        if (field === 'product_id') {
            const product = products.find(p => p.id === parseInt(value));
            if (product) {
                newItems[index].unit_cost = product.cost_price;
                newItems[index].unit = product.unit || 'piece';
            }
        }
        
        form.setData('items', newItems);
    }

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post('/accounting/purchases');
    }

    return (
        <>
            <Head title="فاتورة شراء جديدة" />
            <div className="flex flex-col gap-6 p-4">
                <div className="flex items-center gap-4">
                    <Button variant="outline" size="icon" asChild className="shrink-0">
                        <Link href="/accounting/purchases">
                            <ArrowRight className="size-4" />
                            <span className="sr-only">عودة</span>
                        </Link>
                    </Button>
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            إنشاء فاتورة مشتريات
                        </h1>
                        <p className="text-muted-foreground mt-1 text-sm">
                            إضافة فواتير الموردين وتحديث المخزون تلقائياً.
                        </p>
                    </div>
                </div>

                <form onSubmit={submit} className="flex flex-col gap-6">
                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">البيانات الأساسية</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
                            <div className="grid gap-2">
                                <Label>المورد *</Label>
                                <Select
                                    value={form.data.supplier_id}
                                    onValueChange={(v) => form.setData('supplier_id', v)}
                                    required
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="اختر المورد" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {suppliers.map((s) => (
                                            <SelectItem key={s.id} value={String(s.id)}>
                                                {s.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.supplier_id} />
                            </div>
                            
                            <div className="grid gap-2">
                                <Label>الفرع الموجه له المخزون *</Label>
                                <Select
                                    value={form.data.branch_id}
                                    onValueChange={(v) => form.setData('branch_id', v)}
                                    required
                                >
                                    <SelectTrigger>
                                        <SelectValue placeholder="اختر الفرع" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        {branches.map((b) => (
                                            <SelectItem key={b.id} value={String(b.id)}>
                                                {b.name}
                                            </SelectItem>
                                        ))}
                                    </SelectContent>
                                </Select>
                                <InputError message={form.errors.branch_id} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="purchase_date">تاريخ الشراء *</Label>
                                <Input
                                    id="purchase_date"
                                    type="date"
                                    value={form.data.purchase_date}
                                    onChange={(e) => form.setData('purchase_date', e.target.value)}
                                    required
                                    dir="ltr"
                                />
                                <InputError message={form.errors.purchase_date} />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="invoice_no">رقم فاتورة المورد</Label>
                                <Input
                                    id="invoice_no"
                                    value={form.data.invoice_no}
                                    onChange={(e) => form.setData('invoice_no', e.target.value)}
                                    placeholder="اختياري"
                                />
                                <InputError message={form.errors.invoice_no} />
                            </div>
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader className="flex flex-row items-center justify-between">
                            <CardTitle className="text-lg">الأصناف</CardTitle>
                            <Button type="button" variant="outline" size="sm" onClick={addItem} className="gap-1">
                                <Plus className="size-4" />
                                صنف جديد
                            </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="hidden md:grid grid-cols-12 gap-4 text-sm font-medium text-muted-foreground mb-2">
                                <div className="col-span-4">المنتج</div>
                                <div className="col-span-2">الكمية</div>
                                <div className="col-span-2">الوحدة</div>
                                <div className="col-span-2">التكلفة (للوحدة)</div>
                                <div className="col-span-1">الإجمالي</div>
                                <div className="col-span-1"></div>
                            </div>
                            
                            {form.data.items.map((item, idx) => (
                                <div key={idx} className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end border-b pb-4 md:border-0 md:pb-0">
                                    <div className="col-span-1 md:col-span-4 grid gap-2">
                                        <Label className="md:hidden">المنتج</Label>
                                        <Select
                                            value={item.product_id}
                                            onValueChange={(v) => updateItem(idx, 'product_id', v)}
                                            required
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="اختر المنتج" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {products.map((p) => (
                                                    <SelectItem key={p.id} value={String(p.id)}>
                                                        {p.name} {p.sku ? `(${p.sku})` : ''}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        <InputError message={(form.errors as any)[`items.${idx}.product_id`]} />
                                    </div>
                                    <div className="col-span-1 md:col-span-2 grid gap-2">
                                        <Label className="md:hidden">الكمية</Label>
                                        <Input
                                            type="number"
                                            min="0.001"
                                            step="0.001"
                                            value={item.quantity}
                                            onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                                            required
                                            dir="ltr"
                                        />
                                        <InputError message={(form.errors as any)[`items.${idx}.quantity`]} />
                                    </div>
                                    <div className="col-span-1 md:col-span-2 grid gap-2">
                                        <Label className="md:hidden">الوحدة</Label>
                                        <Input
                                            value={item.unit}
                                            onChange={(e) => updateItem(idx, 'unit', e.target.value)}
                                            required
                                        />
                                    </div>
                                    <div className="col-span-1 md:col-span-2 grid gap-2">
                                        <Label className="md:hidden">التكلفة</Label>
                                        <Input
                                            type="number"
                                            min="0"
                                            step="0.01"
                                            value={item.unit_cost}
                                            onChange={(e) => updateItem(idx, 'unit_cost', e.target.value)}
                                            required
                                            dir="ltr"
                                        />
                                        <InputError message={(form.errors as any)[`items.${idx}.unit_cost`]} />
                                    </div>
                                    <div className="col-span-1 grid gap-2 text-left md:pt-3 font-semibold tabular-nums">
                                        <Label className="md:hidden">الإجمالي</Label>
                                        {((parseFloat(item.quantity) || 0) * (parseFloat(item.unit_cost) || 0)).toFixed(2)}
                                    </div>
                                    <div className="col-span-1 flex justify-end md:justify-center">
                                        <Button
                                            type="button"
                                            variant="ghost"
                                            size="icon"
                                            className="text-red-500 hover:text-red-700 hover:bg-red-50"
                                            onClick={() => removeItem(idx)}
                                            disabled={form.data.items.length === 1}
                                        >
                                            <Trash2 className="size-4" />
                                        </Button>
                                    </div>
                                </div>
                            ))}
                            {typeof form.errors.items === 'string' && (
                                <InputError message={form.errors.items} />
                            )}
                        </CardContent>
                    </Card>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">الحساب الإجمالي والسداد</CardTitle>
                        </CardHeader>
                        <CardContent className="grid gap-6 md:grid-cols-2">
                            <div className="space-y-4">
                                <div className="grid gap-2">
                                    <Label htmlFor="notes">ملاحظات الفاتورة</Label>
                                    <Input
                                        id="notes"
                                        value={form.data.notes}
                                        onChange={(e) => form.setData('notes', e.target.value)}
                                        placeholder="أي تفاصيل إضافية..."
                                    />
                                </div>
                                <div className="grid gap-2 sm:grid-cols-2">
                                    <div className="grid gap-2">
                                        <Label>العملة</Label>
                                        <Select
                                            value={form.data.currency_id}
                                            onValueChange={(v) => form.setData('currency_id', v)}
                                        >
                                            <SelectTrigger>
                                                <SelectValue placeholder="العملة" />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {currencies.map((c) => (
                                                    <SelectItem key={c.id} value={String(c.id)}>
                                                        {c.name}
                                                    </SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="grid gap-2">
                                        <Label>سعر الصرف</Label>
                                        <Input
                                            type="number"
                                            min="0.0001"
                                            step="0.0001"
                                            value={form.data.exchange_rate}
                                            onChange={(e) => form.setData('exchange_rate', e.target.value)}
                                            dir="ltr"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="border rounded-md p-4 space-y-4 bg-muted/20">
                                <div className="flex justify-between items-center text-sm">
                                    <span className="text-muted-foreground">الإجمالي الفرعي:</span>
                                    <span className="tabular-nums font-medium">{subtotal.toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm gap-4">
                                    <Label className="text-muted-foreground shrink-0">الخصم:</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={form.data.discount_amount}
                                        onChange={(e) => form.setData('discount_amount', e.target.value)}
                                        className="h-8 w-32 text-right"
                                        dir="ltr"
                                    />
                                </div>
                                <div className="flex justify-between items-center font-bold text-lg border-t pt-2">
                                    <span>الصافي:</span>
                                    <span className="tabular-nums">{Math.max(0, total).toFixed(2)}</span>
                                </div>
                                <div className="flex justify-between items-center text-sm gap-4 border-t pt-2">
                                    <Label className="text-muted-foreground shrink-0">المدفوع نقداً/الآن:</Label>
                                    <Input
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={form.data.paid}
                                        onChange={(e) => form.setData('paid', e.target.value)}
                                        className="h-8 w-32 text-right text-green-600 font-bold"
                                        dir="ltr"
                                    />
                                </div>
                                <div className="flex justify-between items-center font-bold text-sm text-rose-600 pt-1">
                                    <span>المتبقي (آجل):</span>
                                    <span className="tabular-nums">{Math.max(0, remaining).toFixed(2)}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>

                    <div className="flex gap-4 justify-end">
                        <Button type="submit" size="lg" disabled={form.processing}>
                            {form.processing ? 'جاري الحفظ...' : 'حفظ الفاتورة'}
                        </Button>
                        <Button variant="outline" size="lg" type="button" asChild>
                            <Link href="/accounting/purchases">إلغاء</Link>
                        </Button>
                    </div>
                </form>
            </div>
        </>
    );
}

PurchaseCreatePage.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
        { title: 'المشتريات', href: '/accounting/purchases' },
        { title: 'فاتورة جديدة', href: '/accounting/purchases/create' },
    ],
};
