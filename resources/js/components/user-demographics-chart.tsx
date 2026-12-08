import { Link } from '@inertiajs/react';
import {
    GraduationCap,
    Shield,
    Sparkles,
    UserCheck,
    Users,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import type { UserDemographics } from '@/types';

type Props = {
    userDemographics?: UserDemographics;
    className?: string;
};

export function UserDemographicsChart({ userDemographics, className }: Props) {
    const [viewMode, setViewMode] = useState<'roles' | 'departments'>('roles');
    const [hoveredLabel, setHoveredLabel] = useState<string | null>(null);

    const data = useMemo(() => {
        if (!userDemographics) {
            return {
                roles: [],
                departments: [],
                totalUsers: 0,
                activeUsers: 0,
            };
        }
        return userDemographics;
    }, [userDemographics]);

    const activeList = viewMode === 'roles' ? data.roles : data.departments;
    const maxCount = useMemo(() => {
        return Math.max(...activeList.map((d) => d.count), 1);
    }, [activeList]);

    const ROLE_COLORS: Record<string, string> = {
        'Students': '#4f46e5',
        'Librarians / Staff': '#0284c7',
        'Administrators': '#f59e0b',
        'Super Admins': '#10b981',
    };

    return (
        <article
            className={cn(
                'relative flex h-full flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:border-slate-300',
                className,
            )}
        >
            {/* Header */}
            <div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="inline-flex items-center gap-2 text-sm font-bold text-[#10182d]">
                            <Users className="size-4 text-[#ff9700]" />
                            User &amp; Borrower Demographics
                        </h2>
                        <p className="mt-1 text-xs text-slate-400">
                            Institutional distribution across system roles and academic programs
                        </p>
                    </div>

                    {/* View Switcher Toggle */}
                    <div className="flex rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium text-slate-600">
                        <button
                            type="button"
                            onClick={() => setViewMode('roles')}
                            className={cn(
                                'rounded-md px-2.5 py-1 transition-all cursor-pointer',
                                viewMode === 'roles'
                                    ? 'bg-white font-semibold text-slate-900 shadow-xs'
                                    : 'hover:text-slate-900',
                            )}
                        >
                            By Role
                        </button>
                        <button
                            type="button"
                            onClick={() => setViewMode('departments')}
                            className={cn(
                                'rounded-md px-2.5 py-1 transition-all cursor-pointer',
                                viewMode === 'departments'
                                    ? 'bg-white font-semibold text-slate-900 shadow-xs'
                                    : 'hover:text-slate-900',
                            )}
                        >
                            By Department
                        </button>
                    </div>
                </div>

                {/* Main Graph Content */}
                <div className="mt-5 space-y-3">
                    {activeList.map((item, index) => {
                        const isHovered = hoveredLabel === item.label;
                        const barWidth = Math.min(100, Math.max(8, Math.round((item.count / maxCount) * 100)));
                        const color = ROLE_COLORS[item.label] ?? '#6366f1';

                        return (
                            <div
                                key={item.label}
                                onMouseEnter={() => setHoveredLabel(item.label)}
                                onMouseLeave={() => setHoveredLabel(null)}
                                className={cn(
                                    'group rounded-xl p-2 transition-all duration-200 cursor-pointer',
                                    isHovered ? 'bg-slate-50/90 shadow-xs translate-x-0.5' : 'hover:bg-slate-50/50',
                                )}
                            >
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <div className="flex items-center gap-2 min-w-0 flex-1">
                                        <span
                                            className="size-2.5 rounded-full shrink-0 shadow-xs"
                                            style={{ backgroundColor: color }}
                                        />
                                        <span
                                            className={cn(
                                                'truncate font-medium transition-colors',
                                                isHovered ? 'font-bold text-[#10182d]' : 'text-slate-700',
                                            )}
                                            title={item.label}
                                        >
                                            {item.label}
                                        </span>
                                    </div>
                                    <div className="flex items-center gap-2 shrink-0">
                                        <span className="font-mono text-[11px] text-slate-400">
                                            {item.count} {item.count === 1 ? 'member' : 'members'}
                                        </span>
                                        <span
                                            className="min-w-10 rounded px-1.5 py-0.5 text-center font-mono text-[11px] font-bold text-white shadow-xs"
                                            style={{ backgroundColor: color }}
                                        >
                                            {item.percent}%
                                        </span>
                                    </div>
                                </div>

                                {/* Bar progress */}
                                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                                    <div
                                        className="h-full rounded-full transition-all duration-500 ease-out"
                                        style={{
                                            width: `${barWidth}%`,
                                            backgroundColor: color,
                                        }}
                                    />
                                </div>
                            </div>
                        );
                    })}

                    {activeList.length === 0 && (
                        <p className="py-6 text-center text-xs text-slate-400">
                            No program breakdown recorded.
                        </p>
                    )}
                </div>
            </div>

            {/* Footer */}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                    <UserCheck className="size-3.5" />
                    <strong>{data.activeUsers} Active Accounts</strong> ({data.totalUsers} enrolled)
                </span>
                <Link
                    href="/borrowers"
                    className="inline-flex items-center gap-1 font-semibold text-amber-600 hover:text-amber-700 hover:underline"
                >
                    Directory Registry →
                </Link>
            </div>
        </article>
    );
}
