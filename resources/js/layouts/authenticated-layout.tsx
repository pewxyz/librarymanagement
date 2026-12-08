import { Link, router, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    Bell,
    BookCheck,
    BookOpen,
    BookX,
    ChevronDown,
    History,
    LayoutDashboard,
    LogOut,
    Menu,
    MessageSquare,
    Plus,
    Settings,
    Trash2,
    UserCheck,
    Users,
    X,
} from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import AppLogo from '@/components/app-logo';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import AppearanceToggleTab from '@/components/appearance-tabs';
import { DropdownMenu, DropdownMenuContent, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { ProfileInfoDialog } from '@/components/profile-info-dialog';
import { SignOutConfirmDialog } from '@/components/sign-out-confirm-dialog';
import { UserMenuContent } from '@/components/user-menu-content';
import { useInitials } from '@/hooks/use-initials';
import { usePermission } from '@/hooks/use-permission';
import { cn } from '@/lib/utils';
import { dashboard } from '@/routes';
import { create as booksCreate, index as booksIndex } from '@/routes/books';
import { edit as profileSettings } from '@/routes/profile';
import type { LibraryStats } from '@/types';

type NotificationItem = {
    id: string;
    title: string;
    message: string;
    type?: string;
    created_at: string | null;
};

/* ── Notification Icon Helper ── */
function NotifIcon({ type }: { type?: string }) {
    if (type === 'borrow') {
        return (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600">
                <BookOpen className="size-3.5" />
            </span>
        );
    }
    if (type === 'return') {
        return (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
                <BookCheck className="size-3.5" />
            </span>
        );
    }
    if (type === 'overdue') {
        return (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <BookX className="size-3.5" />
            </span>
        );
    }
    if (type === 'concern') {
        return (
            <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-blue-100 text-blue-600">
                <MessageSquare className="size-3.5" />
            </span>
        );
    }
    return (
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500">
            <Bell className="size-3.5" />
        </span>
    );
}

export default function AuthenticatedLayout({ children }: { children: ReactNode }) {
    const page = usePage();
    const { auth } = page.props as any;
    const { can, isSuperAdmin, isAdmin, isStaff } = usePermission();
    const flash = (page.props.flash ?? {}) as { success?: string | null; error?: string | null };
    const serverNotifications = ((page.props as any).notifications ?? []) as NotificationItem[];

    const roleLabel = (auth?.user as { role_label?: string } | null)?.role_label ?? 'Student';

    // State for notifications
    const [dismissed, setDismissed] = useState<Set<string>>(new Set());
    const notifications = serverNotifications.filter((n) => !dismissed.has(n.id));

    useEffect(() => {
        setDismissed(new Set());
    }, [serverNotifications.length]);

    // Responsive and Modal states
    const [mobileOpen, setMobileOpen] = useState(false);
    const [signOutOpen, setSignOutOpen] = useState(false);
    const [profileInfoOpen, setProfileInfoOpen] = useState(false);

    const getInitials = useInitials();

    useEffect(() => {
        if (flash.success) toast.success(flash.success);
        if (flash.error) toast.error(flash.error);
    }, [flash.error, flash.success]);

    const dismissOne = (id: string) => {
        setDismissed((prev) => new Set([...prev, id]));
        router.post(`/notifications/${id}/read`, {}, { preserveScroll: true, preserveState: true });
    };

    const dismissAll = () => {
        setDismissed(new Set(serverNotifications.map((n) => n.id)));
        router.post('/notifications/read', {}, { preserveScroll: true, preserveState: true });
    };

    // Determine current active path
    const currentPath =
        typeof window !== 'undefined'
            ? window.location.pathname
            : new URL(page.url, 'http://localhost').pathname;

    const isPathActive = (path: string) => {
        if (path === '/dashboard') {
            return currentPath === '/dashboard';
        }
        return currentPath.startsWith(path);
    };

    // Navigation items — visibility driven by Spatie permissions for granular control.
    // isAdmin is kept as a broad guard; individual items use can() for fine-grained access.
    const menuItems = [
        { label: 'Dashboard',       href: '/dashboard',        icon: LayoutDashboard, visible: can('view dashboard') },
        { label: 'Books Catalog',   href: '/books',            icon: BookOpen,        visible: can('view books') },
        { label: 'Add Book',        href: '/books/create',     icon: Plus,            visible: can('add books') },
        { label: 'Borrowers',       href: '/borrowers',        icon: Users,           visible: (isAdmin || isStaff) && can('view borrowers') },
        { label: 'Overdue',         href: '/overdue',          icon: AlertCircle,     visible: true },
        { label: 'History',         href: '/returns',          icon: History,         visible: true },
        { label: 'User Management', href: '/users',            icon: UserCheck,       visible: isSuperAdmin || ['view users', 'view staff', 'view admins', 'add users', 'add staff', 'add admins', 'edit users', 'edit staff', 'edit admins', 'delete users', 'delete staff', 'delete admins'].some(can) },
        { label: 'Trash',           href: '/trash',            icon: Trash2,          visible: can('view trash') },
        { label: 'Settings',        href: '/settings/profile', icon: Settings,        visible: true },
    ].filter((item) => item.visible);

    return (
        <div className="min-h-screen bg-[#f4f6f9] text-[#10182d] font-sans antialiased">
            {/* ── Mobile Backdrop ── */}
            {mobileOpen && (
                <div
                    className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
                    onClick={() => setMobileOpen(false)}
                />
            )}

            <div className="flex min-h-screen">
                {/* ── Fixed Dark SmartLib Sidebar (w-64) ── */}
                <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 flex-col bg-[#0d111d] text-white lg:flex border-r border-slate-800/80">
                    {/* Top Branding */}
                    <div className="flex h-16 shrink-0 items-center gap-3 border-b border-slate-800/80 px-5">
                        <Link href="/dashboard" className="flex items-center gap-2.5">
                            <AppLogo variant="dark" />
                        </Link>
                    </div>

                    {/* Navigation Menu */}
                    <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-4">
                        {menuItems.map((item) => {
                            const Icon = item.icon;
                            const active = isPathActive(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    className={cn(
                                        'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-all duration-150',
                                        active
                                            ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                                    )}
                                >
                                    <Icon
                                        className={cn(
                                            'size-4 shrink-0',
                                            active ? 'text-slate-950' : 'text-slate-400 group-hover:text-white'
                                        )}
                                    />
                                    <span className="truncate">{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    {/* Bottom Sidebar Footer with Dark Profile Card */}
                    {auth?.user && (
                        <div className="shrink-0 border-t border-slate-800/80 p-3.5">
                            <div className="flex items-center gap-2 rounded-xl border border-slate-800/80 bg-slate-900/80 p-2.5 shadow-sm">
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <button
                                            type="button"
                                            className="flex flex-1 min-w-0 items-center gap-2.5 text-left outline-none group hover:opacity-90 transition-opacity"
                                        >
                                            <Avatar className="size-8 shrink-0 border border-amber-500/30">
                                                <AvatarImage src={auth.user.avatar} alt={auth.user.name} />
                                                <AvatarFallback className="bg-amber-500 text-xs font-bold text-slate-950">
                                                    {getInitials(auth.user.name)}
                                                </AvatarFallback>
                                            </Avatar>
                                            <div className="min-w-0 flex-1">
                                                <p className="truncate text-xs font-bold text-white group-hover:text-amber-400 transition-colors">
                                                    {auth.user.name}
                                                </p>
                                                <span className="inline-block rounded bg-amber-500/10 px-1.5 py-0.2 text-[9px] font-semibold text-amber-400">
                                                    {roleLabel}
                                                </span>
                                            </div>
                                            <ChevronDown className="size-3.5 text-slate-500 group-hover:text-slate-300" />
                                        </button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className="w-56" align="start" side="top">
                                        <UserMenuContent
                                            user={auth.user}
                                            onViewProfile={() => setProfileInfoOpen(true)}
                                            onSignOut={() => setSignOutOpen(true)}
                                        />
                                    </DropdownMenuContent>
                                </DropdownMenu>

                                {/* Quick Logout Trigger */}
                                <button
                                    type="button"
                                    onClick={() => setSignOutOpen(true)}
                                    className="flex size-8 shrink-0 items-center justify-center rounded-lg border border-rose-500/20 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 transition-colors"
                                    title="Exit System / Sign Out"
                                >
                                    <LogOut className="size-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </aside>

                {/* ── Mobile Navigation Drawer ── */}
                <aside
                    className={cn(
                        'fixed inset-y-0 left-0 z-50 flex w-64 flex-col bg-[#0d111d] text-white transition-transform duration-300 ease-in-out lg:hidden border-r border-slate-800/80',
                        mobileOpen ? 'translate-x-0' : '-translate-x-full'
                    )}
                >
                    <div className="flex h-16 items-center justify-between border-b border-slate-800/80 px-4">
                        <Link href="/dashboard" className="flex items-center gap-2">
                            <AppLogo variant="dark" />
                        </Link>
                        <button
                            type="button"
                            onClick={() => setMobileOpen(false)}
                            className="flex size-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-white"
                        >
                            <X className="size-4" />
                        </button>
                    </div>

                    <nav className="flex-1 space-y-1.5 overflow-y-auto px-3.5 py-4">
                        {menuItems.map((item) => {
                            const Icon = item.icon;
                            const active = isPathActive(item.href);

                            return (
                                <Link
                                    key={item.href}
                                    href={item.href}
                                    onClick={() => setMobileOpen(false)}
                                    className={cn(
                                        'flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-xs font-medium transition-all duration-150',
                                        active
                                            ? 'bg-amber-500 text-slate-950 font-bold shadow-md'
                                            : 'text-slate-400 hover:bg-slate-800/60 hover:text-white'
                                    )}
                                >
                                    <Icon className={cn('size-4 shrink-0', active ? 'text-slate-950' : 'text-slate-400')} />
                                    <span>{item.label}</span>
                                </Link>
                            );
                        })}
                    </nav>

                    {auth?.user && (
                        <div className="border-t border-slate-800/80 p-3.5">
                            <div className="flex items-center justify-between rounded-xl bg-slate-900/80 p-2.5 border border-slate-800/80">
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <Avatar className="size-8 shrink-0 border border-amber-500/30">
                                        <AvatarImage src={auth.user.avatar} alt={auth.user.name} />
                                        <AvatarFallback className="bg-amber-500 text-xs font-bold text-slate-950">
                                            {getInitials(auth.user.name)}
                                        </AvatarFallback>
                                    </Avatar>
                                    <div className="min-w-0">
                                        <p className="truncate text-xs font-bold text-white">{auth.user.name}</p>
                                        <p className="text-[9px] text-amber-400">{roleLabel}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setSignOutOpen(true)}
                                    className="flex size-7 items-center justify-center rounded-lg text-rose-400 hover:bg-rose-500/20"
                                >
                                    <LogOut className="size-3.5" />
                                </button>
                            </div>
                        </div>
                    )}
                </aside>

                {/* ── Main Content Area (Offset by fixed w-64 sidebar on desktop) ── */}
                <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
                    {/* Top Header Bar */}
                    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-4 shadow-sm sm:px-8">
                        {/* Mobile Menu Toggle Button */}
                        <button
                            type="button"
                            aria-label="Open mobile menu"
                            onClick={() => setMobileOpen(true)}
                            className="flex size-9 items-center justify-center rounded-xl text-slate-600 hover:bg-slate-100 lg:hidden"
                        >
                            <Menu className="size-5" />
                        </button>

                        <div className="min-w-0 flex-1">
                            <h1 className="text-base font-bold text-[#10182d]">
                                {isPathActive('/users')
                                    ? 'User Management'
                                    : isPathActive('/dashboard')
                                    ? 'Dashboard Overview'
                                    : isPathActive('/borrowers')
                                    ? 'Borrowers Directory'
                                    : isPathActive('/books')
                                    ? 'Book Catalog & Inventory'
                                    : isPathActive('/overdue')
                                    ? 'Overdue Loans'
                                    : isPathActive('/returns')
                                    ? 'Circulation History'
                                    : 'SmartLib'}
                            </h1>
                            <p className="hidden text-xs text-slate-400 sm:block">
                                Real-time library circulation &amp; metrics
                            </p>
                        </div>

                        {/* Top Header Controls (Appearance, Notifications, Profile) */}
                        <div className="flex items-center gap-2">
                            <AppearanceToggleTab className="scale-90 bg-transparent p-0 [&>button]:size-9 [&>button]:px-2.5 [&>button>span]:hidden" />

                            <DropdownMenu>
                                <DropdownMenuTrigger asChild>
                                    <Button type="button" variant="ghost" size="icon" className="relative">
                                        <Bell className="size-4 text-slate-500" />
                                        {notifications.length > 0 && (
                                            <span className="absolute -top-0.5 -right-0.5 flex min-w-[16px] h-4 items-center justify-center rounded-full bg-rose-500 px-0.5 text-[9px] font-bold text-white animate-pulse">
                                                {notifications.length > 9 ? '9+' : notifications.length}
                                            </span>
                                        )}
                                    </Button>
                                </DropdownMenuTrigger>
                                <DropdownMenuContent className="w-96 p-0" align="end">
                                    <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
                                        <div className="flex items-center gap-2">
                                            <Bell className="size-3.5 text-slate-500" />
                                            <strong className="text-sm text-slate-800">Notifications</strong>
                                            {notifications.length > 0 && (
                                                <span className="rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-600">
                                                    {notifications.length} unread
                                                </span>
                                            )}
                                        </div>
                                        {notifications.length > 0 && (
                                            <button
                                                type="button"
                                                onClick={dismissAll}
                                                className="rounded-lg px-2 py-1 text-[10px] font-semibold text-amber-600 hover:bg-amber-50"
                                            >
                                                Mark all read
                                            </button>
                                        )}
                                    </div>

                                    {notifications.length > 0 ? (
                                        <div className="max-h-[360px] overflow-y-auto divide-y divide-slate-100">
                                            {notifications.map((item) => (
                                                <div
                                                    key={item.id}
                                                    className="group relative flex items-start gap-3 bg-amber-50/40 px-4 py-3 hover:bg-slate-50"
                                                >
                                                    <NotifIcon type={item.type} />
                                                    <div className="min-w-0 flex-1">
                                                        <p className="text-[11px] font-semibold text-slate-800">
                                                            {item.title}
                                                        </p>
                                                        <p className="text-[11px] text-slate-500">{item.message}</p>
                                                        <p className="mt-1 text-[10px] text-slate-400">
                                                            {item.created_at}
                                                        </p>
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => dismissOne(item.id)}
                                                        className="size-6 items-center justify-center rounded-full text-slate-300 opacity-0 group-hover:opacity-100 hover:bg-slate-200 hover:text-slate-600 flex"
                                                    >
                                                        <X className="size-3" />
                                                    </button>
                                                </div>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="flex flex-col items-center gap-2 py-10 text-slate-400">
                                            <Bell className="size-7 opacity-30" />
                                            <p className="text-xs font-medium">All caught up!</p>
                                        </div>
                                    )}
                                </DropdownMenuContent>
                            </DropdownMenu>

                            {/* User Avatar Dropdown */}
                            {auth?.user && (
                                <DropdownMenu>
                                    <DropdownMenuTrigger asChild>
                                        <Button variant="ghost" className="size-9 rounded-full p-0">
                                            <Avatar className="size-8">
                                                <AvatarImage src={auth.user.avatar} alt={auth.user.name} />
                                                <AvatarFallback>{getInitials(auth.user.name)}</AvatarFallback>
                                            </Avatar>
                                        </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent className="w-56" align="end">
                                        <UserMenuContent
                                            user={auth.user}
                                            onViewProfile={() => setProfileInfoOpen(true)}
                                            onSignOut={() => setSignOutOpen(true)}
                                        />
                                    </DropdownMenuContent>
                                </DropdownMenu>
                            )}
                        </div>
                    </header>

                    {/* Page Body */}
                    <main className="mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-8">
                        {children}
                    </main>
                </div>
            </div>

            {/* Profile Dialog & Sign-out Confirmation Modal */}
            {auth?.user && (
                <>
                    <ProfileInfoDialog
                        open={profileInfoOpen}
                        onOpenChange={setProfileInfoOpen}
                        user={auth.user}
                    />
                    <SignOutConfirmDialog
                        open={signOutOpen}
                        onOpenChange={setSignOutOpen}
                        user={auth.user}
                    />
                </>
            )}
        </div>
    );
}
