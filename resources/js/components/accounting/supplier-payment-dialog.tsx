import { useForm } from '@inertiajs/react';
import { FormEvent, useEffect } from 'react';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from '@/components/ui/select';

type Supplier = { id: number; name: string; balance: string | number };
type Branch = { id: number; name: string };
type Currency = { id: number; code: string; name: string };

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    suppliers: Supplier[];
    branches: Branch[];
    currencies: Currency[];
    defaultSupplierId?: number | null;
};

export default function SupplierPaymentDialog({
    open,
    onOpenChange,
    suppliers,
    branches,
    currencies,
    defaultSupplierId = null,
}: Props) {
    const form = useForm({
        supplier_id: defaultSupplierId ? String(defaultSupplierId) : '',
        branch_id: '',
        amount: '',
        method: 'cash',
        currency_id: '',
        exchange_rate: '1',
        reference: '',
        notes: '',
        payment_date: new Date().toISOString().split('T')[0],
    });

    useEffect(() => {
        if (open) {
            form.clearErrors();
            form.reset();
            if (defaultSupplierId) {
                form.setData('supplier_id', String(defaultSupplierId));
            }
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, defaultSupplierId]);

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post('/accounting/purchases/payment', {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md" dir="rtl">
                <DialogHeader className="text-right">
                    <DialogTitle>تسجيل دفعة مورد</DialogTitle>
                    <DialogDescription>
                        سداد مبلغ لمورد لتخفيض المديونية.
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label>المورد *</Label>
                        <Select
                            value={form.data.supplier_id}
                            onValueChange={(v) => form.setData('supplier_id', v)}
                            required
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="اختر المورد" />
                            </SelectTrigger>
                            <SelectContent>
                                {suppliers.map((s) => (
                                    <SelectItem key={s.id} value={String(s.id)}>
                                        {s.name} - رصيد: {s.balance}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.supplier_id} />
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label>الفرع (الخزينة) *</Label>
                            <Select
                                value={form.data.branch_id}
                                onValueChange={(v) => form.setData('branch_id', v)}
                                required
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="الفرع" />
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
                            <Label>طريقة الدفع *</Label>
                            <Select
                                value={form.data.method}
                                onValueChange={(v) => form.setData('method', v)}
                                required
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="طريقة الدفع" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="cash">كاش</SelectItem>
                                    <SelectItem value="instapay">انستاباي</SelectItem>
                                    <SelectItem value="wallet">محفظة الكترونية</SelectItem>
                                    <SelectItem value="transfer">تحويل بنكي</SelectItem>
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.method} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="amount">المبلغ *</Label>
                            <Input
                                id="amount"
                                type="number"
                                min="0.01"
                                step="0.01"
                                value={form.data.amount}
                                onChange={(e) => form.setData('amount', e.target.value)}
                                required
                                dir="ltr"
                                className="text-right"
                            />
                            <InputError message={form.errors.amount} />
                        </div>
                        <div className="grid gap-2">
                            <Label>العملة (اختياري)</Label>
                            <Select
                                value={form.data.currency_id}
                                onValueChange={(v) => form.setData('currency_id', v)}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="العملة" />
                                </SelectTrigger>
                                <SelectContent>
                                    {currencies.map((c) => (
                                        <SelectItem key={c.id} value={String(c.id)}>
                                            {c.code}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.currency_id} />
                        </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="payment_date">تاريخ الدفعة *</Label>
                            <Input
                                id="payment_date"
                                type="date"
                                value={form.data.payment_date}
                                onChange={(e) => form.setData('payment_date', e.target.value)}
                                required
                                dir="ltr"
                            />
                            <InputError message={form.errors.payment_date} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="reference">المرجع (اختياري)</Label>
                            <Input
                                id="reference"
                                value={form.data.reference}
                                onChange={(e) => form.setData('reference', e.target.value)}
                                placeholder="مثال: رقم الحوالة"
                            />
                            <InputError message={form.errors.reference} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="notes">ملاحظات (اختياري)</Label>
                        <Input
                            id="notes"
                            value={form.data.notes}
                            onChange={(e) => form.setData('notes', e.target.value)}
                        />
                        <InputError message={form.errors.notes} />
                    </div>

                    <DialogFooter className="gap-2 sm:justify-start">
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'جاري التسجيل...' : 'تسجيل الدفعة'}
                        </Button>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                        >
                            إلغاء
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
}
