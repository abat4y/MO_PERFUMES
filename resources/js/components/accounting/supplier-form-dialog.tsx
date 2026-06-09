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

export type SupplierFormData = {
    id?: number;
    name: string;
    phone: string;
    address: string;
    currency_id: string;
    notes: string;
};

type Currency = {
    id: number;
    code: string;
    name: string;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: 'create' | 'edit';
    supplier?: SupplierFormData | null;
    currencies: Currency[];
    storeUrl: string;
    updateUrl?: string;
};

const emptyForm: SupplierFormData = {
    name: '',
    phone: '',
    address: '',
    currency_id: '',
    notes: '',
};

function toFormData(supplier?: SupplierFormData | null): SupplierFormData {
    if (!supplier) {
        return { ...emptyForm };
    }

    return {
        name: supplier.name ?? '',
        phone: supplier.phone ?? '',
        address: supplier.address ?? '',
        currency_id: supplier.currency_id ? String(supplier.currency_id) : '',
        notes: supplier.notes ?? '',
    };
}

export default function SupplierFormDialog({
    open,
    onOpenChange,
    mode,
    supplier,
    currencies,
    storeUrl,
    updateUrl,
}: Props) {
    const form = useForm(toFormData(supplier));

    useEffect(() => {
        if (open) {
            form.clearErrors();
            form.setData(toFormData(supplier));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- reset when dialog opens or supplier changes
    }, [open, supplier, mode]);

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
            <DialogContent className="sm:max-w-lg" dir="rtl">
                <DialogHeader className="text-right">
                    <DialogTitle>
                        {mode === 'create' ? 'إضافة مورد' : 'تعديل مورد'}
                    </DialogTitle>
                    <DialogDescription>
                        {mode === 'create'
                            ? 'أدخل بيانات المورد الجديد.'
                            : 'عدّل بيانات المورد ثم احفظ.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="supplier-name">الاسم *</Label>
                        <Input
                            id="supplier-name"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            required
                            autoFocus
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="supplier-phone">الهاتف</Label>
                        <Input
                            id="supplier-phone"
                            value={form.data.phone}
                            onChange={(e) => form.setData('phone', e.target.value)}
                            dir="ltr"
                            className="text-right"
                        />
                        <InputError message={form.errors.phone} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="supplier-address">العنوان</Label>
                        <Input
                            id="supplier-address"
                            value={form.data.address}
                            onChange={(e) =>
                                form.setData('address', e.target.value)
                            }
                        />
                        <InputError message={form.errors.address} />
                    </div>

                    <div className="grid gap-2">
                        <Label>العملة</Label>
                        <Select
                            value={form.data.currency_id || 'none'}
                            onValueChange={(v) =>
                                form.setData(
                                    'currency_id',
                                    v === 'none' ? '' : v,
                                )
                            }
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="اختر العملة" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">افتراضي (جنيه)</SelectItem>
                                {currencies.map((c) => (
                                    <SelectItem
                                        key={c.id}
                                        value={String(c.id)}
                                    >
                                        {c.name} ({c.code})
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.currency_id} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="supplier-notes">ملاحظات</Label>
                        <textarea
                            id="supplier-notes"
                            rows={3}
                            value={form.data.notes}
                            onChange={(e) =>
                                form.setData('notes', e.target.value)
                            }
                            className="border-input focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 aria-invalid:border-destructive dark:bg-input/30 w-full rounded-md border bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:ring-[3px]"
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
