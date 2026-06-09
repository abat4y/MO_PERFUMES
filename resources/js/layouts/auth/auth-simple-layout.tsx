import { Link } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="relative flex min-h-svh flex-col md:flex-row-reverse">
            {/* لوحة العلامة التجارية (يمين في RTL) */}
            <div className="relative hidden w-1/2 flex-col justify-between bg-zinc-900 p-10 text-white md:flex">
                <div className="absolute inset-0 bg-gradient-to-br from-indigo-600/20 via-transparent to-purple-600/20" />
                <div 
                    className="absolute inset-0 opacity-40"
                    style={{
                        backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.05) 1px, transparent 0)',
                        backgroundSize: '24px 24px'
                    }}
                />
                
                <div className="relative z-20 flex items-center gap-2 text-lg font-medium">
                    <Link href={home()} className="flex items-center gap-2">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 backdrop-blur-sm border border-white/20">
                            <AppLogoIcon className="size-6 fill-current text-white" />
                        </div>
                        <span className="tracking-tight font-bold">MO PERFUMES</span>
                    </Link>
                </div>

                <div className="relative z-20 mt-auto">
                    <blockquote className="space-y-2">
                        <p className="text-3xl font-light leading-tight">
                            "عطورنا تحكي قصصاً لا تُنسى، <br />
                            <span className="font-semibold text-indigo-400">انضم إلينا اليوم.</span>"
                        </p>
                        <footer className="text-sm text-zinc-400">نظام إدارة متجر العطور</footer>
                    </blockquote>
                </div>
            </div>

            {/* نموذج الدخول */}
            <div className="flex flex-1 flex-col items-center justify-center bg-background p-6 md:p-10">
                <div className="w-full max-w-sm">
                    <div className="mb-8 flex flex-col items-center gap-2 md:hidden">
                        <Link href={home()}>
                            <AppLogoIcon className="size-10 fill-current" />
                        </Link>
                    </div>

                    <div className="flex flex-col gap-8">
                        <div className="space-y-2">
                            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
                            <p className="text-muted-foreground text-base">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
