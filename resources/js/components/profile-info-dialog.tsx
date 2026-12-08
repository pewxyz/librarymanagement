import { Link } from '@inertiajs/react';
import {
    BookOpen,
    Calendar,
    CheckCircle,
    GraduationCap,
    IdCard,
    Mail,
    Phone,
    Settings,
    Shield,
    User as UserIcon,
    X,
} from 'lucide-react';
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
import { edit as profileSettings } from '@/routes/profile';
import type { User } from '@/types';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    user: User;
};

export function ProfileInfoDialog({ open, onOpenChange, user }: Props) {
    const getInitials = useInitials();
    const isAdmin = user.role === 'admin';

    // Format created at date if available
    const memberSince = user.created_at
        ? new Date(user.created_at).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'long',
              day: 'numeric',
          })
        : 'Active Member';

    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="max-w-lg border border-slate-200/80 bg-white/95 p-0 shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 sm:rounded-2xl">
                {/* Banner Header */}
                <div className="relative overflow-hidden rounded-t-2xl bg-gradient-to-r from-[#0d162b] via-[#152347] to-[#1c2e5c] p-6 text-white">
                    <div className="absolute -right-10 -top-10 size-40 rounded-full bg-[#ffab00]/15 blur-3xl pointer-events-none" />
                    
                    <div className="relative flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-[#ffab00] text-[#10182d]">
                                <BookOpen className="size-4" />
                            </span>
                            <span className="text-xs font-semibold text-slate-300">SmartLib Account</span>
                        </div>
                        <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300 flex items-center gap-1 border border-emerald-500/30">
                            <span className="size-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Active Session
                        </span>
                    </div>

                    <div className="relative mt-5 flex items-center gap-4">
                        <Avatar className="size-16 border-2 border-[#ffab00] shadow-md">
                            <AvatarImage src={user.avatar} alt={user.name} />
                            <AvatarFallback className="bg-[#ffab00] text-xl font-bold text-[#10182d]">
                                {getInitials(user.name)}
                            </AvatarFallback>
                        </Avatar>
                        <div className="min-w-0 flex-1">
                            <h3 className="truncate text-lg font-bold text-white">{user.name}</h3>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2">
                                <span className="rounded-md bg-[#ffab00] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#10182d]">
                                    {isAdmin ? 'Administrator' : 'Student'}
                                </span>
                                <span className="text-xs text-slate-300 truncate">{user.email}</span>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Profile Details Grid */}
                <div className="p-6">
                    <DialogTitle className="sr-only">Profile Information</DialogTitle>
                    <DialogDescription className="sr-only">Detailed user profile information and settings link</DialogDescription>

                    <h4 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                        Account Details &amp; Identification
                    </h4>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {/* Student/Staff ID */}
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <IdCard className="size-4 text-amber-500" />
                                <span className="text-[11px] font-semibold">Student / ID Number</span>
                            </div>
                            <p className="mt-1 font-mono text-sm font-bold text-slate-900 dark:text-white">
                                {user.student_id || 'Not Assigned'}
                            </p>
                        </div>

                        {/* Role / Access Level */}
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <Shield className="size-4 text-indigo-500" />
                                <span className="text-[11px] font-semibold">Access Privilege</span>
                            </div>
                            <p className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                                {isAdmin ? 'Full System Admin' : 'Standard Student Borrower'}
                            </p>
                        </div>

                        {/* Course or Program */}
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50 sm:col-span-2">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <GraduationCap className="size-4 text-sky-500" />
                                <span className="text-[11px] font-semibold">Course or Academic Program</span>
                            </div>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                                {user.course_program || 'No course assigned yet'}
                            </p>
                            {user.year_level && (
                                <p className="mt-0.5 text-xs text-slate-500">Year Level: {user.year_level}</p>
                            )}
                        </div>

                        {/* Contact Number */}
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <Phone className="size-4 text-emerald-500" />
                                <span className="text-[11px] font-semibold">Contact Number</span>
                            </div>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                                {user.contact_number || 'Not provided'}
                            </p>
                        </div>

                        {/* Member Since */}
                        <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-800/50">
                            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                                <Calendar className="size-4 text-purple-500" />
                                <span className="text-[11px] font-semibold">Member Since</span>
                            </div>
                            <p className="mt-1 text-sm font-semibold text-slate-900 dark:text-white">
                                {memberSince}
                            </p>
                        </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="mt-6 flex items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                        <Button
                            type="button"
                            variant="outline"
                            onClick={() => onOpenChange(false)}
                            className="rounded-xl border-slate-300 dark:border-slate-700"
                        >
                            Close
                        </Button>
                        <Button
                            asChild
                            className="rounded-xl bg-[#10182d] font-semibold text-white hover:bg-[#1a2644] dark:bg-slate-800 dark:hover:bg-slate-700"
                            onClick={() => onOpenChange(false)}
                        >
                            <Link href={profileSettings()}>
                                <Settings className="mr-1.5 size-4" />
                                Manage Account Settings
                            </Link>
                        </Button>
                    </div>
                </div>
            </DialogContent>
        </Dialog>
    );
}
