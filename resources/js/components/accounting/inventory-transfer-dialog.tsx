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

export default function InventoryTransferDialog({
    open,
    onOpenChange,
    branches,
    products,
}: Props) {
    const form = useForm({
        from_branch_id: '',
        to_branch_id: '',
        product_id: '',
        quantity: '',
        notes: '',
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
        form.post('/accounting/inventory/transfer', {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        });
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="sm:max-w-md" dir="rtl">
                <DialogHeader className="text-right">
                    <DialogTitle>تحويل مخزون</DialogTitle>
                    <DialogDescription>
                        نقل كمية منتج من فرع إلى فرع آخر.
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

                    <div className="grid grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label>من فرع *</Label>
                            <Select
                                value={form.data.from_branch_id}
                                onValueChange={(v) => form.setData('from_branch_id', v)}
                                required
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="الفرع المصدر" />
                                </SelectTrigger>
                                <SelectContent>
                                    {branches.map((b) => (
                                        <SelectItem key={b.id} value={String(b.id)}>
                                            {b.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.from_branch_id} />
                        </div>
                        <div className="grid gap-2">
                            <Label>إلى فرع *</Label>
                            <Select
                                value={form.data.to_branch_id}
                                onValueChange={(v) => form.setData('to_branch_id', v)}
                                required
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="الفرع المستقبل" />
                                </SelectTrigger>
                                <SelectContent>
                                    {branches.map((b) => (
                                        <SelectItem key={b.id} value={String(b.id)}>
                                            {b.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.to_branch_id} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="quantity">الكمية *</Label>
                        <Input
                            id="quantity"
                            type="number"
                            min="0.001"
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
                            {form.processing ? 'جاري التحويل...' : 'تحويل'}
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
