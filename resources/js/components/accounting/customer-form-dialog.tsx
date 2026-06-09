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

export type CustomerFormData = {
    id?: number;
    name: string;
    phone: string;
    address: string;
    region: string;
    route: string;
    branch_id: string;
    notes: string;
};

type Branch = {
    id: number;
    name: string;
};

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    mode: 'create' | 'edit';
    customer?: CustomerFormData | null;
    branches: Branch[];
    storeUrl: string;
    updateUrl?: string;
};

const emptyForm: CustomerFormData = {
    name: '',
    phone: '',
    address: '',
    region: '',
    route: '',
    branch_id: '',
    notes: '',
};

function toFormData(customer?: CustomerFormData | null): CustomerFormData {
    if (!customer) {
        return { ...emptyForm };
    }

    return {
        name: customer.name ?? '',
        phone: customer.phone ?? '',
        address: customer.address ?? '',
        region: customer.region ?? '',
        route: customer.route ?? '',
        branch_id: customer.branch_id ? String(customer.branch_id) : '',
        notes: customer.notes ?? '',
    };
}

export default function CustomerFormDialog({
    open,
    onOpenChange,
    mode,
    customer,
    branches,
    storeUrl,
    updateUrl,
}: Props) {
    const form = useForm(toFormData(customer));

    useEffect(() => {
        if (open) {
            form.clearErrors();
            form.setData(toFormData(customer));
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps -- reset when dialog opens or customer changes
    }, [open, customer, mode]);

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
                        {mode === 'create' ? 'إضافة عميل' : 'تعديل عميل'}
                    </DialogTitle>
                    <DialogDescription>
                        {mode === 'create'
                            ? 'أدخل بيانات العميل الجديد.'
                            : 'عدّل بيانات العميل ثم احفظ.'}
                    </DialogDescription>
                </DialogHeader>

                <form onSubmit={submit} className="space-y-4">
                    <div className="grid gap-2">
                        <Label htmlFor="customer-name">الاسم *</Label>
                        <Input
                            id="customer-name"
                            value={form.data.name}
                            onChange={(e) => form.setData('name', e.target.value)}
                            required
                            autoFocus
                        />
                        <InputError message={form.errors.name} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="customer-phone">الهاتف</Label>
                        <Input
                            id="customer-phone"
                            value={form.data.phone}
                            onChange={(e) => form.setData('phone', e.target.value)}
                            dir="ltr"
                            className="text-right"
                        />
                        <InputError message={form.errors.phone} />
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                        <div className="grid gap-2">
                            <Label htmlFor="customer-region">المنطقة</Label>
                            <Input
                                id="customer-region"
                                value={form.data.region}
                                onChange={(e) =>
                                    form.setData('region', e.target.value)
                                }
                            />
                            <InputError message={form.errors.region} />
                        </div>
                        <div className="grid gap-2">
                            <Label htmlFor="customer-route">الخط</Label>
                            <Input
                                id="customer-route"
                                value={form.data.route}
                                onChange={(e) =>
                                    form.setData('route', e.target.value)
                                }
                            />
                            <InputError message={form.errors.route} />
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="customer-address">العنوان</Label>
                        <Input
                            id="customer-address"
                            value={form.data.address}
                            onChange={(e) =>
                                form.setData('address', e.target.value)
                            }
                        />
                        <InputError message={form.errors.address} />
                    </div>

                    <div className="grid gap-2">
                        <Label>الفرع</Label>
                        <Select
                            value={form.data.branch_id || 'none'}
                            onValueChange={(v) =>
                                form.setData('branch_id', v === 'none' ? '' : v)
                            }
                        >
                            <SelectTrigger className="w-full">
                                <SelectValue placeholder="اختر الفرع" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="none">بدون فرع</SelectItem>
                                {branches.map((b) => (
                                    <SelectItem
                                        key={b.id}
                                        value={String(b.id)}
                                    >
                                        {b.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <InputError message={form.errors.branch_id} />
                    </div>

                    <div className="grid gap-2">
                        <Label htmlFor="customer-notes">ملاحظات</Label>
                        <textarea
                            id="customer-notes"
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
