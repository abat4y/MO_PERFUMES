import { Form, Head } from '@inertiajs/react';
import InputError from '@/components/input-error';
import PasswordInput from '@/components/password-input';
import TextLink from '@/components/text-link';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { register } from '@/routes';
import { store } from '@/routes/login';
import { request } from '@/routes/password';
import { Mail, Lock, LogIn } from 'lucide-react';

type Props = {
    status?: string;
    canResetPassword: boolean;
    canRegister: boolean;
};

export default function Login({
    status,
    canResetPassword,
    canRegister,
}: Props) {
    return (
        <>
            <Head title="تسجيل الدخول" />

            <div className="mb-4">
                <p className="text-muted-foreground text-sm">
                    أهلاً بك مجدداً! يرجى إدخال بياناتك للمتابعة.
                </p>
            </div>

            <Form
                {...store.form()}
                resetOnSuccess={['password']}
                className="flex flex-col gap-6"
            >
                {({ processing, errors }) => (
                    <>
                        <div className="grid gap-5">
                            <div className="grid gap-2">
                                <Label htmlFor="email" className="flex items-center gap-2">
                                    <Mail className="size-4 opacity-70" />
                                    البريد الإلكتروني
                                </Label>
                                <Input
                                    id="email"
                                    type="email"
                                    name="email"
                                    required
                                    autoFocus
                                    tabIndex={1}
                                    autoComplete="email"
                                    placeholder="name@example.com"
                                    className="h-11"
                                />
                                <InputError message={errors.email} />
                            </div>

                            <div className="grid gap-2">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="password" className="flex items-center gap-2">
                                        <Lock className="size-4 opacity-70" />
                                        كلمة المرور
                                    </Label>
                                    {canResetPassword && (
                                        <TextLink
                                            href={request()}
                                            className="text-xs font-medium text-indigo-600 hover:text-indigo-500 transition-colors"
                                            tabIndex={5}
                                        >
                                            نسيت كلمة المرور؟
                                        </TextLink>
                                    )}
                                </div>
                                <PasswordInput
                                    id="password"
                                    name="password"
                                    required
                                    tabIndex={2}
                                    autoComplete="current-password"
                                    placeholder="••••••••"
                                    className="h-11"
                                />
                                <InputError message={errors.password} />
                            </div>

                            <div className="flex items-center gap-2 select-none">
                                <Checkbox
                                    id="remember"
                                    name="remember"
                                    tabIndex={3}
                                />
                                <Label 
                                    htmlFor="remember" 
                                    className="text-sm font-normal cursor-pointer"
                                >
                                    تذكرني في المرة القادمة
                                </Label>
                            </div>

                            <Button
                                type="submit"
                                className="h-11 w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold transition-all active:scale-[0.98]"
                                tabIndex={4}
                                disabled={processing}
                                data-test="login-button"
                            >
                                {processing ? (
                                    <Spinner className="ms-2" />
                                ) : (
                                    <LogIn className="ms-2 size-4" />
                                )}
                                دخول للنظام
                            </Button>
                        </div>

                        {canRegister && (
                            <div className="text-muted-foreground text-center text-sm border-t pt-6 mt-2">
                                ليس لديك حساب؟{' '}
                                <TextLink href={register()} tabIndex={5} className="font-bold text-indigo-600">
                                    إنشاء حساب جديد
                                </TextLink>
                            </div>
                        )}
                    </>
                )}
            </Form>

            {status && (
                <div className="mt-6 rounded-lg bg-green-50 p-3 text-center text-sm font-medium text-green-600 dark:bg-green-900/20">
                    {status}
                </div>
            )}
        </>
    );
}

Login.layout = {
    title: 'تسجيل الدخول',
    description: 'أدخل البريد الإلكتروني وكلمة المرور للمتابعة',
};
