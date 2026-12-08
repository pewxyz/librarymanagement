import { Head, Link, router } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    BarChart3,
    BookCheck,
    BookMarked,
    BookOpen,
    CheckCircle2,
    ChevronRight,
    Clock,
    Database,
    Layers,
    Plus,
    RotateCcw,
    Search,
    ShieldAlert,
    Tag,
    TrendingUp,
    Users,
    MoreHorizontal,
} from 'lucide-react';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { CollectionPieChart } from '@/components/collection-pie-chart';
import { CirculationBarChart } from '@/components/circulation-bar-chart';
import { TopBooksBarChart } from '@/components/top-books-bar-chart';
import { LoanHealthChart } from '@/components/loan-health-chart';
import { UserDemographicsChart } from '@/components/user-demographics-chart';
import { InventoryHealthChart } from '@/components/inventory-health-chart';
import { usePermission } from '@/hooks/use-permission';
import {
    CATEGORY_BAR_COLORS,
    CATEGORY_DOT_COLORS,
    statusBadgeClass,
} from '@/lib/library';
import {
    create as booksCreate,
    index as booksIndex,
    sql as booksSql,
} from '@/routes/books';
import type { Book, DashboardLoanItem, DashboardPageProps } from '@/types';

export default function AdminDashboard({
    books,
    stats,
    categoryDist,
    adminStats,
    isSuperAdmin,
    recentActivity = [],
    urgentOverdue = [],
    circulationTrends = [],
    userDemographics,
    loanHealth,
    inventoryUtilization,
}: DashboardPageProps) {
    const { can } = usePermission();
    const [returningBookId, setReturningBookId] = useState<string | null>(null);
    const [showActivityLog, setShowActivityLog] = useState(false);

    const recentBooks = books.slice(0, 5);
    const mostBorrowed = [...books]
        .sort((a, b) => (b.borrowed_count ?? 0) - (a.borrowed_count ?? 0))
        .slice(0, 5);

    const totalBorrowers = adminStats?.totalBorrowers ?? 0;
    const totalActiveLoans = adminStats?.totalActive ?? stats.totalActiveLoans ?? stats.borrowed;
    const totalOverdue = adminStats?.totalOverdue ?? 0;
    const totalReturned = adminStats?.totalReturned ?? 0;

    const handleQuickReturn = (bookId: string, bookTitle: string) => {
        if (returningBookId || !can('process return')) return;

        setReturningBookId(bookId);
        router.post(
            `/books/${bookId}/return`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setReturningBookId(null),
                onSuccess: () => toast.success(`Returned "${bookTitle}" and cleared loan!`),
            },
        );
    };

    // Use circulation trends if available, else fallback
    const trendDays =
        circulationTrends.length > 0
            ? circulationTrends
            : [
                  { day: 'Mon', date: '', checkouts: 4, returns: 2 },
                  { day: 'Tue', date: '', checkouts: 7, returns: 4 },
                  { day: 'Wed', date: '', checkouts: 5, returns: 3 },
                  { day: 'Thu', date: '', checkouts: 9, returns: 6 },
                  { day: 'Fri', date: '', checkouts: 6, returns: 5 },
                  { day: 'Sat', date: '', checkouts: 11, returns: 8 },
                  { day: 'Sun', date: '', checkouts: 8, returns: 7 },
              ];

    return (
        <div className="space-y-6">
            <Head title="Staff Command Center - Library Admin" />

            {/* ── Admin Command Center Hero ── */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a1324] via-[#101b34] to-[#1c183b] p-6 text-white shadow-xl sm:p-9">
                <div className="pointer-events-none absolute -right-8 -top-8 size-72 rounded-full bg-[radial-gradient(circle,rgba(255,171,0,0.2),transparent_70%)] blur-2xl" />
                <div className="pointer-events-none absolute right-24 bottom-0 size-52 rounded-full bg-[radial-gradient(circle,rgba(99,102,241,0.26),transparent_70%)] blur-2xl" />

                <div className="relative max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-400/15 px-3 py-1 text-xs font-semibold tracking-wide text-amber-300">
                            <span className="size-1.5 rounded-full bg-amber-400 animate-pulse" />
                            {isSuperAdmin ? 'Super Administrator Command Center' : 'Library Staff Command Center'}
                        </span>
                        <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs text-slate-300">
                            {isSuperAdmin ? 'All System Analytics & Intelligence' : 'Circulation & Inventory Operations'}
                        </span>
                    </div>

                    <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                        {isSuperAdmin ? 'Superadmin Analytics & Intelligence Overview' : 'Staff Central Dashboard'}
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-slate-300">
                        {isSuperAdmin
                            ? 'Comprehensive analytical oversight of library collections, circulation throughput velocity, borrower demographics, and catalog utilization.'
                            : 'Real-time institutional oversight of book catalogs, borrower circulation desks, delinquency trackers, and system database metrics.'}
                    </p>

                    <div className="mt-6 flex flex-wrap items-center gap-3">
                        {can('add books') && (
                            <Link
                                href={booksCreate.url()}
                                className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-[#0c1829] shadow-md transition hover:bg-amber-300 active:scale-95"
                            >
                                <Plus className="size-4" />
                                Add New Book
                            </Link>
                        )}
                        <Link
                            href="/loans"
                            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 shadow-sm transition hover:bg-zinc-100 active:scale-95"
                        >
                            <RotateCcw className="size-4 text-amber-600" />
                            Circulation Desk ({totalActiveLoans} Active)
                        </Link>
                        {can('view borrowers') && (
                            <Link
                                href="/borrowers"
                                className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/25 transition hover:bg-white/20 active:scale-95"
                            >
                                <Users className="size-4 text-sky-300" />
                                Registered Students ({totalBorrowers})
                            </Link>
                        )}

                    </div>
                </div>
            </section>

            {/* ── Key Institutional Metrics (5 Cards) ── */}
            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <AdminStatCard
                    label="Catalog Titles"
                    value={String(stats.totalTitles)}
                    hint={`${stats.totalCopies} physical copies registered`}
                    icon={<BookMarked className="size-5" />}
                    iconClass="bg-violet-100 text-violet-700"
                    href={booksIndex.url()}
                />
                <AdminStatCard
                    label="Active Checkouts"
                    value={String(totalActiveLoans)}
                    hint="Books currently with students"
                    icon={<RotateCcw className="size-5" />}
                    iconClass="bg-amber-100 text-amber-700"
                    href="/loans"
                />
                <AdminStatCard
                    label="Overdue Loans"
                    value={String(totalOverdue)}
                    hint={totalOverdue > 0 ? 'Requires student follow-up' : 'Zero overdue items'}
                    icon={<AlertTriangle className="size-5" />}
                    iconClass={totalOverdue > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}
                    href="/overdue"
                />
                {can('view borrowers') && (
                    <AdminStatCard
                        label="Active Borrowers"
                        value={String(totalBorrowers)}
                        hint="Enrolled student library members"
                        icon={<Users className="size-5" />}
                        iconClass="bg-blue-100 text-blue-700"
                        href="/borrowers"
                    />
                )}
                <article className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">Availability Rate</p>
                            <p className="mt-1 text-[28px] font-bold leading-none tracking-tight text-[#10182d]">
                                {stats.availRate}%
                            </p>
                        </div>
                        <span className="rounded-2xl bg-emerald-100 p-2 text-emerald-700">
                            <CheckCircle2 className="size-5" />
                        </span>
                    </div>
                    <p className="mt-3 flex items-center gap-1 text-xs font-medium text-orange-600">
                        <AlertCircle className="size-3.5" />
                        {stats.outOfStock} Out of Stock
                    </p>
                </article>
            </section>

            {/* ── Urgent Attention: Overdue Delinquencies ── */}
            {urgentOverdue.length > 0 && (
                <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 pb-3">
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                                <ShieldAlert className="size-4" />
                            </span>
                            <div>
                                <h2 className="text-sm font-bold text-rose-900">
                                    Urgent Overdue Follow-up ({urgentOverdue.length} Overdue)
                                </h2>
                                <p className="text-xs text-rose-700/80">
                                    Students with past-due materials requiring return to the school library
                                </p>
                            </div>
                        </div>
                        <Link
                            href="/overdue"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-rose-700 hover:text-rose-900 hover:underline"
                        >
                            View All Overdue Slips <ArrowRight className="size-3.5" />
                        </Link>
                    </div>

                    <div className="mt-3 divide-y divide-rose-100">
                        {urgentOverdue.map((loan) => (
                            <div
                                key={loan.id}
                                className="flex flex-wrap items-center justify-between gap-3 py-3 text-xs"
                            >
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <span className="font-bold text-[#10182d]">
                                            {loan.user?.name ?? 'Unknown Student'}
                                        </span>
                                        {loan.user?.student_id && (
                                            <span className="rounded bg-rose-100 px-1.5 py-0.2 text-[10px] font-mono text-rose-800">
                                                {loan.user.student_id}
                                            </span>
                                        )}
                                        <span className="text-slate-400">• {loan.transaction_code}</span>
                                    </div>
                                    <p className="mt-0.5 text-[11px] text-slate-600">
                                        Book: <strong className="text-slate-800">{loan.book.title}</strong> • Due date was{' '}
                                        <span className="text-rose-700 font-semibold">{loan.due_at ?? 'N/A'}</span>
                                    </p>
                                </div>

                                <div className="flex items-center gap-3">
                                    <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-xs font-bold text-rose-700">
                                        {loan.days_remaining !== null && (loan.days_remaining ?? 0) < 0
                                            ? `${Math.abs(loan.days_remaining ?? 0)}d Overdue`
                                            : 'Past Due'}
                                    </span>
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <button
                                                type="button"
                                                className="flex size-8 items-center justify-center rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-100 transition-colors focus:outline-none cursor-pointer"
                                                aria-label="Overdue loan actions"
                                            >
                                                <MoreHorizontal className="size-4" />
                                            </button>
                                        </DropdownMenuTrigger>
                                        <DropdownMenuContent align="end" className="w-48">
                                            {can('process return') && (
                                                <DropdownMenuItem
                                                    disabled={returningBookId === loan.book.id}
                                                    onClick={() => handleQuickReturn(loan.book.id, loan.book.title)}
                                                    className="cursor-pointer gap-2.5 text-xs font-semibold text-rose-700 focus:bg-rose-50"
                                                >
                                                    <RotateCcw className="size-3.5 text-rose-600" />
                                                    <span>Process Return</span>
                                                </DropdownMenuItem>
                                            )}
                                            {can('process return') && <DropdownMenuSeparator />}
                                            <DropdownMenuItem asChild className="cursor-pointer gap-2.5 text-xs font-medium">
                                                <Link href="/overdue">
                                                    <ShieldAlert className="size-3.5 text-slate-500" />
                                                    <span>View Overdue Slips</span>
                                                </Link>
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* ── Circulation Trends & Collection Distribution ── */}
            <section className="grid gap-5 lg:grid-cols-12 items-stretch">
                {/* 7-Day Circulation Throughput Chart */}
                <div className="lg:col-span-7 flex flex-col">
                    <CirculationBarChart trendDays={trendDays} className="h-full" />
                </div>

                {/* Collection Distribution Pie Chart */}
                <div className="lg:col-span-5 flex flex-col">
                    <CollectionPieChart
                        categoryDist={categoryDist}
                        catalogUrl={booksIndex.url()}
                        className="h-full"
                    />
                </div>
            </section>

            {/* ── Row 2: Top Circulating Books Ranking & Loan Health/Compliance ── */}
            <section className="grid gap-5 lg:grid-cols-12 items-stretch">
                {/* Horizontal Bar Chart for Top Circulating Books */}
                <div className="lg:col-span-7 flex flex-col">
                    <TopBooksBarChart
                        books={books}
                        catalogUrl={booksIndex.url()}
                        className="h-full"
                    />
                </div>

                {/* Circulation Health & Return Compliance Meter */}
                <div className="lg:col-span-5 flex flex-col">
                    <LoanHealthChart
                        loanHealth={loanHealth}
                        className="h-full"
                    />
                </div>
            </section>

            {/* ── Row 3: User & Member Demographics & Catalog Asset Health ── */}
            <section className="grid gap-5 lg:grid-cols-12 items-stretch">
                {/* User & Borrower Demographics Chart */}
                <div className="lg:col-span-7 flex flex-col">
                    <UserDemographicsChart
                        userDemographics={userDemographics}
                        className="h-full"
                    />
                </div>

                {/* Catalog Asset & Inventory Health Breakdown */}
                <div className="lg:col-span-5 flex flex-col">
                    <InventoryHealthChart
                        inventoryUtilization={inventoryUtilization}
                        className="h-full"
                    />
                </div>
            </section>

            {/* ── Row 4: Operational Circulation Feed & Raw Transaction Logs (Expandable) ── */}
            <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <span className="flex size-7 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                            <Clock className="size-4" />
                        </span>
                        <div>
                            <h2 className="text-sm font-bold text-[#10182d]">
                                Operational Circulation Activity Feed
                            </h2>
                            <p className="text-xs text-slate-400">
                                Detailed transaction records and borrower return log
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3">
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() => setShowActivityLog(!showActivityLog)}
                            className="h-8 rounded-lg text-xs font-semibold"
                        >
                            {showActivityLog ? 'Collapse Activity Log' : `View Activity Log (${recentActivity.length} recent)`}
                        </Button>
                        <Link
                            href="/loans"
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[#ff9700] hover:underline"
                        >
                            Circulation Desk <ChevronRight className="inline size-3" />
                        </Link>
                    </div>
                </div>

                {showActivityLog && (
                    <div className="mt-4 pt-3 border-t border-slate-100 animate-in fade-in duration-200">
                        {recentActivity.length > 0 ? (
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-xs">
                                    <thead className="border-b border-slate-100 text-[10px] font-semibold text-slate-400 uppercase">
                                        <tr>
                                            <th className="pb-2">Borrower</th>
                                            <th className="pb-2">Book Title</th>
                                            <th className="pb-2">Loan Date</th>
                                            <th className="pb-2">Status</th>
                                            <th className="pb-2 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {recentActivity.map((loan) => (
                                            <tr key={loan.id} className="py-2.5">
                                                <td className="py-2.5 font-medium text-[#10182d]">
                                                    {loan.user?.name ?? 'Student'}
                                                </td>
                                                <td className="py-2.5 text-slate-600 truncate max-w-[180px]">
                                                    {loan.book.title}
                                                </td>
                                                <td className="py-2.5 text-slate-400 text-[11px]">
                                                    {loan.borrowed_at ?? 'N/A'}
                                                </td>
                                                <td className="py-2.5">
                                                    <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                                        loan.status === 'overdue'
                                                            ? 'bg-rose-100 text-rose-700'
                                                            : loan.status === 'returned'
                                                            ? 'bg-emerald-100 text-emerald-700'
                                                            : 'bg-sky-100 text-sky-700'
                                                    }`}>
                                                        {loan.status}
                                                    </span>
                                                </td>
                                                <td className="py-2.5 text-right">
                                                    <div className="flex justify-end">
                                                        <DropdownMenu>
                                                            <DropdownMenuTrigger asChild>
                                                                <button
                                                                    type="button"
                                                                    className="flex size-7 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 hover:text-[#10182d] transition-colors cursor-pointer"
                                                                    aria-label="Circulation slip actions"
                                                                >
                                                                    <MoreHorizontal className="size-3.5" />
                                                                </button>
                                                            </DropdownMenuTrigger>
                                                            <DropdownMenuContent align="end" className="w-48">
                                                                {loan.status !== 'returned' && can('process return') && (
                                                                    <DropdownMenuItem
                                                                        disabled={returningBookId === loan.book.id}
                                                                        onClick={() => handleQuickReturn(loan.book.id, loan.book.title)}
                                                                        className="cursor-pointer gap-2.5 text-xs font-semibold text-emerald-700 focus:bg-emerald-50"
                                                                    >
                                                                        <RotateCcw className="size-3.5 text-emerald-600" />
                                                                        <span>Process Return</span>
                                                                    </DropdownMenuItem>
                                                                )}
                                                                <DropdownMenuItem asChild className="cursor-pointer gap-2.5 text-xs font-medium">
                                                                    <Link href="/loans">
                                                                        <BookOpen className="size-3.5 text-slate-500" />
                                                                        <span>Circulation Desk</span>
                                                                    </Link>
                                                                </DropdownMenuItem>
                                                            </DropdownMenuContent>
                                                        </DropdownMenu>
                                                    </div>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        ) : (
                            <p className="py-4 text-center text-xs text-slate-400">
                                No recent circulation operations logged.
                            </p>
                        )}
                    </div>
                )}
            </section>
        </div>
    );
}

function AdminStatCard({
    label,
    value,
    hint,
    icon,
    iconClass,
    href,
}: {
    label: string;
    value: string;
    hint: string;
    icon: ReactNode;
    iconClass: string;
    href?: string;
}) {
    const card = (
        <article className="rounded-2xl border border-zinc-200/80 bg-white p-5 shadow-sm transition-all hover:border-slate-300">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-xs font-semibold tracking-wide text-zinc-500 uppercase">{label}</p>
                    <p className="mt-1 text-[28px] font-bold leading-none tracking-tight text-[#10182d]">
                        {value}
                    </p>
                </div>
                <span className={`rounded-2xl p-2.5 ${iconClass}`}>{icon}</span>
            </div>
            <p className="mt-3 text-xs text-zinc-500">{hint}</p>
        </article>
    );

    if (href) {
        return (
            <Link href={href} className="block transition-transform hover:-translate-y-0.5">
                {card}
            </Link>
        );
    }

    return card;
}
