import type { Auth } from '@/types/auth';

declare module '@inertiajs/core' {
    export interface InertiaConfig {
        sharedPageProps: {
            name: string;
            locale: string;
            direction: 'rtl' | 'ltr';
            auth: Auth;
            sidebarOpen: boolean;
            [key: string]: unknown;
        };
    }
}
