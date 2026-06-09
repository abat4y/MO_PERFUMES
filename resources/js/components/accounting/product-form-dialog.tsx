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

export type ProductFormData = {
    id?: number;
    name: string;
    name_ar: string;
    sku: string;
    barcode: string;
    category_id: string;
    supplier_id: string;
    unit: string;
    cost_price: string;
    selling_price: string;
    wholesale_price: string;
    notes: string;
};

type Category = { id: number; name: string };
type Supplier = { id: number; name: string };

const UNITS = [
    { value: 'piece', label: 'قطعة' },
    { value: 'ml', label: 'مل' },
    { value: 'gram', label: 'جرام' },
    { value: 'box', label: 'علبة' },
    { value: 'kg', label: 'كيلو' },
] as const;

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: 'create' | 'edit';
    product?: ProductFormData | null;
    categories: Category[];
    suppliers: Supplier[];
    storeUrl: string;
    updateUrl?: string;
};

const emptyForm: ProductFormData = {
    name: '',
    name_ar: '',
    sku: '',
    barcode: '',
    category_id: '',
    supplier_id: '',
    unit: 'piece',
    cost_price: '0',
    selling_price: '0',
    wholesale_price: '0',
    notes: '',
};

function toFormData(product?: ProductFormData | null): ProductFormData {
    if (!product) {
        return { ...emptyForm };
    }

    return {
        name: product.name ?? '',
        name_ar: product.name_ar ?? '',
        sku: product.sku ?? '',
        barcode: product.barcode ?? '',
        category_id: product.category_id ? String(product.category_id) : '',
        supplier_id: product.supplier_id ? String(product.supplier_id) : '',
        unit: product.unit || 'piece',
        cost_price: String(product.cost_price ?? '0'),
        selling_price: String(product.selling_price ?? '0'),
        wholesale_price: String(product.wholesale_price ?? '0'),
        notes: product.notes ?? '',
    };
}

export default function ProductFormDialog({
    open,
    onOpenChange,
    mode,
    product,
    categories,
    suppliers,
    storeUrl,
    updateUrl,
}: Props) {
    const form = useForm(toFormData(product));

    useEffect(() => {
        if (open) {
            form.clearErrors();
            form.setData(toFormData(product));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [open, product, mode]);

    function submit(e: FormEvent) {
        e.preventDefault();

        const options = {
            preserveScroll: true,
            onSuccess: () => onOpenChange(false),
        };

        if (mode === 'edit' && updateUrl) {
            form.put(updateUrl, options);
        } else {
            form.post(storeUrl, options);
        }
    }

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent
                className="max-h-[90vh] overflow-y-auto sm:max-w-2xl"
                dir="rtl"
            >
                <DialogHeader className="text-right">
                    <DialogTitle>
                        {mode === 'create' ? 'إضافة منتج' : 'تعديل منتج'}
                    </DialogTitle>
                    <DialogDescription>
                        {mode === 'create'
                            ? 'اترك كود SKU فارغاً لتوليده تلقائياً.'
                            : 'عدّل بيانات المنتج والأسعار.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="grid gap-2 sm:col-span-2">
                            <Label htmlFor="product-name">الاسم (إنجليزي) *</Label>
                            <Input
                                id="product-name"
                                value={form.data.name}
                                onChange={(e) =>
                                    form.setData('name', e.target.value)
                                }
                                required
                                autoFocus
                            />
                            <InputError message={form.errors.name} />
                        </div>
                        <div className="grid gap-2 sm:col-span-2">
                            <Label htmlFor="product-name-ar">الاسم (عربي)</Label>
                            <Input
                                id="product-name-ar"
                                value={form.data.name_ar}
                                onChange={(e) =>
                                    form.setData('name_ar', e.target.value)
                                }
                            />
                            <InputError message={form.errors.name_ar} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="product-sku">كود SKU</Label>
                            <Input
                                id="product-sku"
                                value={form.data.sku}
                                onChange={(e) =>
                                    form.setData('sku', e.target.value)
                                }
                                placeholder="تلقائي إن تُرك فارغاً"
                                dir="ltr"
                                className="text-right"
                            />
                            <InputError message={form.errors.sku} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="product-barcode">باركود</Label>
                            <Input
                                id="product-barcode"
                                value={form.data.barcode}
                                onChange={(e) =>
                                    form.setData('barcode', e.target.value)
                                }
                                dir="ltr"
                                className="text-right"
                            />
                            <InputError message={form.errors.barcode} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label>التصنيف</Label>
                            <Select
                                value={form.data.category_id || 'none'}
                                onValueChange={(v) =>
                                    form.setData(
                                        'category_id',
                                        v === 'none' ? '' : v,
                                    )
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="بدون تصنيف" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">بدون تصنيف</SelectItem>
                                    {categories.map((c) => (
                                        <SelectItem
                                            key={c.id}
                                            value={String(c.id)}
                                        >
                                            {c.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.category_id} />
                        </div>
                        <div className="grid gap-2">
                            <Label>المورد</Label>
                            <Select
                                value={form.data.supplier_id || 'none'}
                                onValueChange={(v) =>
                                    form.setData(
                                        'supplier_id',
                                        v === 'none' ? '' : v,
                                    )
                                }
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue placeholder="بدون مورد" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="none">بدون مورد</SelectItem>
                                    {suppliers.map((s) => (
                                        <SelectItem
                                            key={s.id}
                                            value={String(s.id)}
                                        >
                                            {s.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.supplier_id} />
                        </div>
                        <div className="grid gap-2">
                            <Label>وحدة القياس</Label>
                            <Select
                                value={form.data.unit}
                                onValueChange={(v) => form.setData('unit', v)}
                            >
                                <SelectTrigger className="w-full">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {UNITS.map((u) => (
                                        <SelectItem
                                            key={u.value}
                                            value={u.value}
                                        >
                                            {u.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                            <InputError message={form.errors.unit} />
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div className="grid gap-2">
                            <Label htmlFor="cost_price">سعر التكلفة *</Label>
                            <Input
                                id="cost_price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.data.cost_price}
                                onChange={(e) =>
                                    form.setData('cost_price', e.target.value)
                                }
                                required
                                dir="ltr"
                                className="text-right"
                            />
                            <InputError message={form.errors.cost_price} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="selling_price">سعر البيع *</Label>
                            <Input
                                id="selling_price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.data.selling_price}
                                onChange={(e) =>
                                    form.setData(
                                        'selling_price',
                                        e.target.value,
                                    )
                                }
                                required
                                dir="ltr"
                                className="text-right"
                            />
                            <InputError message={form.errors.selling_price} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="wholesale_price">سعر الجملة</Label>
                            <Input
                                id="wholesale_price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={form.data.wholesale_price}
                                onChange={(e) =>
                                    form.setData(
                                        'wholesale_price',
                                        e.target.value,
                                    )
                                }
                                dir="ltr"
                                className="text-right"
                            />
                            <InputError message={form.errors.wholesale_price} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="product-notes">ملاحظات</Label>
                        <textarea
                            id="product-notes"
                            rows={2}
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
                        />
                        <InputError message={form.errors.notes} />
                    </div>

                    <DialogFooter className="gap-2 sm:justify-start">
                        <Button type="submit" disabled={form.processing}>
                            {form.processing
                                ? 'جاري الحفظ...'
                                : mode === 'create'
                                  ? 'إضافة'
                                  : 'حفظ التعديلات'}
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
