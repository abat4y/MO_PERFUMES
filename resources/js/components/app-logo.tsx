import AppLogoIcon from '@/components/app-logo-icon';

export default function AppLogo() {
    return (
        <>
            <div className="flex aspect-square size-10 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-primary-foreground shadow-lg transition-all duration-300 hover:scale-110 hover:rotate-6 hover:shadow-xl group">
                <AppLogoIcon className="size-6 stroke-current transition-transform duration-500 group-hover:scale-110" />
            </div>
            <div className="ms-3 grid flex-1 text-start text-sm transition-opacity duration-300">
                <span className="mb-0.5 truncate leading-tight font-bold text-base tracking-wide bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
                    Moonen for Perfumes
                </span>
                <span className="truncate text-xs font-medium text-muted-foreground uppercase tracking-wider">
                    مونين للعطور
                </span>
            </div>
        </>
    );
}
