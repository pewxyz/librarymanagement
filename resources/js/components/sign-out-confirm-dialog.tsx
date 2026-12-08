import { router } from '@inertiajs/react';
import { AlertTriangle, Loader2, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { useInitials } from '@/hooks/use-initials';
import { logout } from '@/routes';
import type { User } from '@/types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: User;
};

export function SignOutConfirmDialog({ open, onOpenChange, user }: Props) {
    const [loggingOut, setLoggingOut] = useState(false);
    const getInitials = useInitials();

    const handleClose = () => {
        if (loggingOut) return;
        onOpenChange(false);
    };

    const handleConfirmLogout = () => {
        setLoggingOut(true);
        router.post(
            logout.url(),
            {},
            {
                onFinish: () => {
                    setLoggingOut(false);
                    onOpenChange(false);
                },
            },
        );
    };

    return (
        <Dialog open={open} onOpenChange={(val) => (!loggingOut ? handleClose() : null)}>
            <DialogContent
                className="max-w-md border border-slate-200/80 bg-white/95 p-0 shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 sm:rounded-2xl"
            >
                {/* Header with system color theme */}
                <div className="relative overflow-hidden rounded-t-2xl bg-gradient-to-r from-[#0d162b] via-[#152347] to-[#1c2e5c] p-6 text-white [&+button]:text-white/80 [&+button]:hover:text-white">
                    <div className="pointer-events-none absolute -right-8 -top-8 size-36 rounded-full bg-[#ffab00]/15 blur-2xl" />
                    <div className="relative flex items-center gap-3.5">
                        <div className="flex size-12 items-center justify-center rounded-2xl border border-[#ffab00]/30 bg-[#ffab00]/15 text-[#ffab00] shadow-inner backdrop-blur-md">
                            <LogOut className="size-6 text-[#ffab00]" />
                        </div>
                        <div>
                            <span className="inline-block rounded-full border border-[#ffab00]/30 bg-[#ffab00]/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffab00]">
                                Sign Out Confirmation
                            </span>
                            <DialogTitle className="text-xl font-bold text-white">
                                Exit System &amp; Sign Out?
                            </DialogTitle>
                        </div>
                    </div>
                </div>

                <div className="p-6">
                    {/* User Profile Info Card */}
                    <div className="mb-5 flex items-center gap-3.5 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                        <Avatar className="size-12 border-2 border-[#ffab00]/60 shadow-sm dark:border-slate-700">
                            <AvatarImage src={user.avatar} alt={user.name} />
                            <AvatarFallback className="bg-[#ffab00] font-bold text-[#10182d]">
                                {getInitials(user.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                                <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                    {user.name}
                                </h4>
                                <span className="rounded-md bg-[#ffab00]/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                    {user.role === 'admin' ? 'Admin' : 'Student'}
                                </span>
                            </div>
                            <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                                {user.email}
                            </p>
                            {user.student_id && (
                                <p className="text-[11px] text-slate-400">
                                    ID: <span className="font-mono font-medium text-slate-700 dark:text-slate-300">{user.student_id}</span>
                                </p>
                            )}
                        </div>
                    </div>

                    <DialogDescription asChild>
                        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
                            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200">
                                <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                                <div className="text-xs">
                                    <p className="font-semibold">Notice regarding your active session:</p>
                                    <p className="mt-0.5 leading-relaxed">
                                        Signing out will safely terminate your active session and disconnect your account on this device. Any unsaved catalog changes or form drafts will be discarded.
                                    </p>
                                </div>
                            </div>

                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Are you sure you want to sign out of your account now?
                            </p>
                        </div>
                    </DialogDescription>

                    <div className="mt-6 flex items-center justify-end gap-2.5">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={handleClose}
                            disabled={loggingOut}
                            className="rounded-xl border-slate-300 hover:bg-slate-100 dark:border-slate-700"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={handleConfirmLogout}
                            disabled={loggingOut}
                            className="rounded-xl bg-[#10182d] font-semibold text-white shadow-md hover:bg-[#1a294d] border border-slate-700/60 transition-all active:scale-[0.98]"
                        >
                            {loggingOut ? (
                                <>
                                    <Loader2 className="mr-1.5 size-4 animate-spin text-[#ffab00]" />
                                    Signing Out...
                                </>
                            ) : (
                                <>
                                    <LogOut className="mr-1.5 size-4 text-[#ffab00]" />
                                    Yes, Sign Out
                                </>
                            )}
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
