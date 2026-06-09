import { Head, Link } from '@inertiajs/react';
import { ArrowRight, LayoutDashboard } from 'lucide-react';
import { dashboard } from '@/routes';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

type Props = {
    title: string;
    description: string;
    endpoints?: string[];
};

export default function ComingSoon({ title, description, endpoints = [] }: Props) {
    return (
        <>
            <Head title={title} />
            <div className="mx-auto flex max-w-2xl flex-col gap-6 p-4">
                <div className="flex items-center gap-2 text-muted-foreground">
                    <LayoutDashboard className="size-5" />
                    <span className="text-sm">قريباً — واجهة تفاعلية</span>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-2xl">{title}</CardTitle>
                        <CardDescription className="text-base leading-relaxed">
                            {description}
                        </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <p className="text-sm text-muted-foreground">
                            البيانات الحالية مربوطة بالخادم عبر مسارات REST تحت{' '}
                            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">/api</code>{' '}
                            مع حماية Sanctum. يمكن للتطبيقات الخارجية استخدام{' '}
                            <code className="rounded bg-muted px-1.5 py-0.5 text-xs">
                                POST /api/auth/token
                            </code>
                            ، بينما واجهة الويب تستخدم جلسة تسجيل الدخول الحالية.
                        </p>
                        {endpoints.length > 0 && (
                            <div>
                                <p className="mb-2 text-sm font-medium">أمثلة مسارات:</p>
                                <ul className="list-inside list-disc space-y-1 text-sm text-muted-foreground">
                                    {endpoints.map((e) => (
                                        <li key={e}>
                                            <code className="text-xs">{e}</code>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        )}
                        <Button variant="outline" asChild>
                            <Link href={dashboard()} className="gap-2">
                                العودة للوحة التحكم
                                <ArrowRight className="size-4 rtl:rotate-180" />
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            </div>
        </>
    );
}

ComingSoon.layout = {
    breadcrumbs: [
        { title: 'لوحة التحكم', href: dashboard() },
    ],
};
