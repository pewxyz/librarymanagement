import AppLogoIcon from '@/components/app-logo-icon';

type Props = {
    variant?: 'default' | 'dark';
};

export default function AppLogo({ variant = 'default' }: Props) {
    const titleColor =
        variant === 'dark' ? 'text-white' : 'text-sidebar-foreground';
    const subtitleColor =
        variant === 'dark' ? 'text-slate-400' : 'text-muted-foreground';

    return (
        <div className="flex items-center gap-3 text-left">
            <AppLogoIcon
                alt=""
                className="size-11 shrink-0 rounded-full object-cover"
            />
            <span className="grid">
                <span
                    className={`text-base leading-tight font-bold tracking-tight ${titleColor}`}
                >
                    SmartLib
                </span>
                <span
                    className={`mt-0.5 text-xs leading-tight ${subtitleColor}`}
                >
                    School Library System
                </span>
            </span>
        </div>
    );
}
