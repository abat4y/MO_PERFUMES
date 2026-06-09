import { Link } from '@inertiajs/react';
import {
    Banknote,
    Building2,
    LayoutGrid,
    Package,
    ScanBarcode,
    Settings,
    ShoppingBasket,
    TrendingUp,
    Users,
} from 'lucide-react';
import AppLogo from '@/components/app-logo';
import { NavFooter } from '@/components/nav-footer';
import { NavMain } from '@/components/nav-main';
import { NavUser } from '@/components/nav-user';
import {
    Sidebar,
    SidebarContent,
    SidebarFooter,
    SidebarHeader,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
} from '@/components/ui/sidebar';
import { edit as profileEdit } from '@/routes/profile';
import { dashboard } from '@/routes';
import { index as posIndex } from '@/routes/pos';
import {
    customers,
    inventory,
    products,
    purchases,
    reports,
    sales,
    suppliers,
} from '@/routes/accounting';
import type { NavItem } from '@/types';

const mainNavItems: NavItem[] = [
    {
        title: 'لوحة التحكم',
        href: dashboard(),
        icon: LayoutGrid,
    },
    {
        title: 'نقطة البيع',
        href: posIndex(),
        icon: ScanBarcode,
    },
    {
        title: 'المنتجات',
        href: products(),
        icon: Package,
    },
    {
        title: 'المبيعات',
        href: sales(),
        icon: TrendingUp,
    },
    {
        title: 'المشتريات',
        href: purchases(),
        icon: ShoppingBasket,
    },
    {
        title: 'العملاء',
        href: customers(),
        icon: Users,
    },
    {
        title: 'الموردون',
        href: suppliers(),
        icon: Building2,
    },
    {
        title: 'المخزون',
        href: inventory(),
        icon: Package,
    },
    {
        title: 'التقارير',
        href: reports(),
        icon: Banknote,
    },
];

const footerNavItems: NavItem[] = [
    {
        title: 'الملف الشخصي',
        href: profileEdit(),
        icon: Settings,
    },
];

export function AppSidebar() {
    return (
        <Sidebar collapsible="icon" variant="inset" side="right">
            <SidebarHeader>
                <SidebarMenu>
                    <SidebarMenuItem>
                        <SidebarMenuButton size="lg" asChild>
                            <Link href={dashboard()} prefetch>
                                <AppLogo />
                            </Link>
                        </SidebarMenuButton>
                    </SidebarMenuItem>
                </SidebarMenu>
            </SidebarHeader>

            <SidebarContent>
                <NavMain items={mainNavItems} groupLabel="المحاسبة" />
            </SidebarContent>

            <SidebarFooter>
                <NavFooter items={footerNavItems} className="mt-auto" />
                <NavUser />
            </SidebarFooter>
        </Sidebar>
    );
}
