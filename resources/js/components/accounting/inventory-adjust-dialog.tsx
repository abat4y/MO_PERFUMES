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

type Branch = { id: number; name: string };
type Product = { id: number; name: string; sku: string | null };

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    branches: Branch[];
    products: Product[];
};

export default function InventoryAdjustDialog({
    open,
    onOpenChange,
    branches,
    products,
}: Props) {
    const form = useForm({
        product_id: '',
        branch_id: '',
        quantity: '',
        reason: '',
        unit_cost: '',
    });

    useEffect(() => {
        if (open) {
            form.clearErrors();
            form.reset();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open]);

    function submit(e: FormEvent) {
        e.preventDefault();
        form.post('/accounting/inventory/adjust', {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md" dir="rtl">
                <DialogHeader className="text-right">
                    <DialogTitle>تسوية المخزون</DialogTitle>
                    <DialogDescription>
                        تعديل كمية منتج في فرع معين (بالزيادة أو النقصان).
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label>المنتج *</Label>
                        <Select
                            value={form.data.product_id}
                            onValueChange={(v) => form.setData('product_id', v)}
                            required
                        >
                            <SelectTrigger className="w-full">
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
                        <InputError message={form.errors.product_id} />
                    </div>

                    <div className="grid gap-2">
                        <Label>الفرع *</Label>
                        <Select
                            value={form.data.branch_id}
                            onValueChange={(v) => form.setData('branch_id', v)}
                            required
                        >
                            <SelectTrigger className="w-full">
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

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="quantity">الكمية (+/-) *</Label>
                            <Input
                                id="quantity"
                                type="number"
                                step="0.001"
                                value={form.data.quantity}
                                onChange={(e) => form.setData('quantity', e.target.value)}
                                required
                                dir="ltr"
                                className="text-right"
                            />
                            <InputError message={form.errors.quantity} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="unit_cost">تكلفة الوحدة (اختياري)</Label>
                            <Input
                                id="unit_cost"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.data.unit_cost}
                                onChange={(e) => form.setData('unit_cost', e.target.value)}
                                dir="ltr"
                                className="text-right"
                            />
                            <InputError message={form.errors.unit_cost} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="reason">السبب *</Label>
                        <Input
                            id="reason"
                            value={form.data.reason}
                            onChange={(e) => form.setData('reason', e.target.value)}
                            required
                            placeholder="مثال: جرد دوري، تلفيات..."
                        />
                        <InputError message={form.errors.reason} />
                    </div>

                    <DialogFooter className="gap-2 sm:justify-start">
                        <Button type="submit" disabled={form.processing}>
                            {form.processing ? 'جاري الحفظ...' : 'تسوية'}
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
