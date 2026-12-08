import { Link, usePage } from '@inertiajs/react';
import { ShieldCheck, UserRound } from 'lucide-react';
import type { PropsWithChildren } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useCurrentUrl } from '@/hooks/use-current-url';
import { cn, toUrl } from '@/lib/utils';
import { edit } from '@/routes/profile';
import { edit as editSecurity } from '@/routes/security';
import type { Auth, NavItem } from '@/types';

const sidebarNavItems: NavItem[] = [
    {
        title: 'Profile',
        href: edit(),
        icon: UserRound,
    },
    {
        title: 'Security',
        href: editSecurity(),
        icon: ShieldCheck,
    },
];

export default function SettingsLayout({ children }: PropsWithChildren) {
    const { isCurrentOrParentUrl } = useCurrentUrl();
    const { auth } = usePage<{ auth: Auth }>().props;
    const isStudent = auth?.user?.role === 'user';

    return (
        <div className="space-y-5">
            <section className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#111b30] to-[#252052] p-6 text-white shadow-lg sm:p-7">
                <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_20%,rgba(255,171,0,0.18),transparent_30%),radial-gradient(circle_at_100%_90%,rgba(75,85,180,0.3),transparent_42%)]" />
                <div className="relative">
                    <p className="text-xs font-medium text-violet-100">School Library Management System</p>
                    <h1 className="mt-2 text-3xl font-semibold tracking-tight">Account Settings</h1>
                    <p className="mt-2 max-w-xl text-sm text-violet-100/80">{isStudent ? 'Manage your student profile, security, and dashboard preferences.' : 'Manage your account settings, security, and dashboard preferences.'}</p>
                </div>
            </section>

            <div className="flex flex-col gap-5 lg:flex-row lg:items-start">
                <aside className="w-full lg:w-56">
                    <div className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
                    <nav
                        className="flex flex-col gap-1"
                        aria-label="Settings"
                    >
                        {sidebarNavItems.map((item, index) => (
                            <Button
                                key={`${toUrl(item.href)}-${index}`}
                                size="sm"
                                variant="ghost"
                                asChild
                                className={cn('w-full justify-start gap-2 rounded-xl', isCurrentOrParentUrl(item.href) && 'bg-[#10182d] text-white hover:bg-[#10182d] hover:text-white')}
                            >
                                <Link href={item.href}>
                                    {item.icon && (
                                        <item.icon className="h-4 w-4" />
                                    )}
                                    {item.title}
                                </Link>
                            </Button>
                        ))}
                    </nav>
                    </div>
                </aside>

                <Separator className="my-6 lg:hidden" />

                <div className="min-w-0 flex-1">
                    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
                        {children}
                    </section>
                </div>
            </div>
        </div>
    );
}
