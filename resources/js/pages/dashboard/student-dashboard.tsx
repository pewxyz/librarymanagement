import { Head, Link, router, useForm, usePage } from '@inertiajs/react';
import {
    AlertCircle,
    AlertTriangle,
    ArrowRight,
    BookCheck,
    Bookmark,
    BookOpen,
    CheckCircle2,
    Clock,
    GraduationCap,
    HelpCircle,
    IdCard,
    Library,
    Loader2,
    MessageSquare,
    RotateCcw,
    Send,
    ShieldAlert,
    ShieldCheck,
    Sparkles,
} from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { statusBadgeClass } from '@/lib/library';
import { usePermission } from '@/hooks/use-permission';
import { index as booksIndex } from '@/routes/books';
import type { Book, DashboardLoanItem, DashboardPageProps } from '@/types';

export default function StudentDashboard({
    books,
    stats,
    myLoans = [],
    myOverdueCount = 0,
    myReturnedLoans = [],
    myTotalFines = 0,
    recommendedBooks = [],
}: DashboardPageProps) {
    const page = usePage();
    const user = page.props.auth?.user;
    const { can } = usePermission();

    const [returningBookId, setReturningBookId] = useState<string | null>(null);
    const [borrowingBookId, setBorrowingBookId] = useState<string | null>(null);
    const [concernModalOpen, setConcernModalOpen] = useState(false);

    // Form for librarian concern / question
    const { data, setData, post, processing, reset, errors } = useForm({
        subject: '',
        message: '',
    });

    const handleReturn = (book: Book) => {
        if (returningBookId || !can('process return')) return;

        setReturningBookId(book.id);
        router.post(
            `/books/${book.id}/return`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setReturningBookId(null),
                onSuccess: () => toast.success(`Successfully returned "${book.title}"!`),
            },
        );
    };

    const handleBorrow = (book: Book) => {
        if (borrowingBookId || !can('process borrow')) return;

        if (myLoans.length >= 5) {
            toast.error('You have reached the maximum limit of 5 concurrent borrowed books.');
            return;
        }

        setBorrowingBookId(book.id);
        router.post(
            `/books/${book.id}/borrow`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setBorrowingBookId(null),
                onSuccess: () => toast.success(`Successfully borrowed "${book.title}"!`),
            },
        );
    };

    const submitConcern = (e: React.FormEvent) => {
        e.preventDefault();
        post('/notifications/concerns', {
            preserveScroll: true,
            onSuccess: () => {
                reset();
                setConcernModalOpen(false);
                toast.success('Your message has been sent to the library desk!');
            },
        });
    };

    const studentId = user?.student_id || `STU-${String(user?.id ?? 1).padStart(4, '0')}`;
    const courseProgram = user?.course_program || 'Student Member';
    const yearLevel = user?.year_level || 'Active Enrollment';
    const maxLoanLimit = 5;
    const loanUsagePercent = Math.min(100, Math.round((myLoans.length / maxLoanLimit) * 100));

    // Fallback recommendation list if not supplied
    const displayRecommendations =
        recommendedBooks.length > 0
            ? recommendedBooks
            : books.filter((b) => b.qty > 0).slice(0, 6);

    return (
        <div className="space-y-6">
            <Head title="Student Library Portal" />

            {/* ── Student Hero Banner ── */}
            <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0c1829] via-[#122644] to-[#1e1b4b] p-6 text-white shadow-xl sm:p-9">
                <div className="pointer-events-none absolute -right-12 -top-12 size-72 rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.2),transparent_70%)] blur-2xl" />
                <div className="pointer-events-none absolute bottom-0 right-20 size-56 rounded-full bg-[radial-gradient(circle,rgba(255,171,0,0.18),transparent_70%)] blur-2xl" />

                <div className="relative max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-1 text-xs font-semibold tracking-wide text-sky-300">
                            <span className="size-1.5 rounded-full bg-sky-400 animate-pulse" />
                            Student Learning &amp; Library Portal
                        </span>
                        {myOverdueCount > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/20 px-3 py-1 text-xs font-semibold text-rose-300">
                                <AlertTriangle className="size-3" />
                                {myOverdueCount} Overdue Item{myOverdueCount > 1 ? 's' : ''} Need Attention
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-500/20 px-3 py-1 text-xs font-semibold text-emerald-300">
                                <CheckCircle2 className="size-3" />
                                Account in Good Standing
                            </span>
                        )}
                    </div>

                    <h1 className="mt-3 text-2xl font-bold tracking-tight text-white sm:text-3xl">
                        Welcome back, {user?.name ?? 'Student'}!
                    </h1>

                    {/* Student Identity Pills */}
                    <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-300">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                            <IdCard className="size-3.5 text-amber-400" />
                            <span>ID: <strong className="text-white">{studentId}</strong></span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                            <GraduationCap className="size-3.5 text-sky-400" />
                            <span>{courseProgram}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1">
                            <Library className="size-3.5 text-indigo-400" />
                            <span>{yearLevel}</span>
                        </span>
                    </div>

                    <p className="mt-3 text-sm leading-relaxed text-slate-300">
                        {myLoans.length === 0
                            ? 'You currently have no active book checkouts. Explore the catalog to find references, textbooks, and reading materials.'
                            : myLoans.length >= maxLoanLimit
                            ? `You have reached your limit of ${myLoans.length} borrowed books (${maxLoanLimit} max). Please return a book before borrowing another.`
                            : `You have ${myLoans.length} active book${myLoans.length > 1 ? 's' : ''} borrowed. Please review their due dates below to ensure timely returns.`}
                    </p>

                    <div className="mt-5 flex flex-wrap items-center gap-3">
                        <Link
                            href={booksIndex.url()}
                            className="inline-flex items-center gap-2 rounded-xl bg-amber-400 px-4 py-2.5 text-sm font-semibold text-[#0c1829] shadow-md transition hover:bg-amber-300 active:scale-95"
                        >
                            <BookOpen className="size-4" />
                            Browse Catalog ({stats.totalTitles} Titles)
                        </Link>
                        <button
                            type="button"
                            onClick={() => setConcernModalOpen(true)}
                            className="inline-flex items-center gap-2 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/25 transition hover:bg-white/20 active:scale-95"
                        >
                            <HelpCircle className="size-4 text-sky-300" />
                            Ask Librarian / Support
                        </button>
                    </div>
                </div>
            </section>

            {/* ── Student Key Metrics (4 Cards) ── */}
            <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                {/* 1. Active Loans Quota */}
                <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">My Active Loans</p>
                            <div className="mt-1 flex items-baseline gap-2">
                                <span className={`text-[32px] font-bold leading-none ${myLoans.length >= maxLoanLimit ? 'text-rose-600' : 'text-[#10182d]'}`}>
                                    {myLoans.length}
                                </span>
                                <span className="text-sm font-medium text-slate-400">/ {maxLoanLimit} max</span>
                            </div>
                        </div>
                        <span className={`rounded-2xl p-2.5 ${myLoans.length >= maxLoanLimit ? 'bg-rose-100 text-rose-700' : 'bg-sky-100 text-sky-700'}`}>
                            <BookOpen className="size-5" />
                        </span>
                    </div>
                    <div className="mt-4">
                        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                                className={`h-full transition-all ${
                                    myLoans.length >= maxLoanLimit
                                        ? 'bg-rose-500'
                                        : loanUsagePercent >= 80
                                        ? 'bg-amber-500'
                                        : 'bg-sky-500'
                                }`}
                                style={{ width: `${loanUsagePercent}%` }}
                            />
                        </div>
                        {myLoans.length >= maxLoanLimit ? (
                            <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-rose-600">
                                <AlertCircle className="size-3.5 shrink-0" />
                                You have reached your limit of borrowed books ({maxLoanLimit} max)
                            </p>
                        ) : (
                            <p className="mt-2 text-xs text-slate-500">
                                {maxLoanLimit - myLoans.length} borrowing allowance slot{maxLoanLimit - myLoans.length === 1 ? '' : 's'} remaining
                            </p>
                        )}
                    </div>
                </article>

                {/* 2. Due Soon / Overdue */}
                <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Due &amp; Overdue Status</p>
                            <p className={`mt-1 text-[32px] font-bold leading-none ${myOverdueCount > 0 ? 'text-rose-600' : 'text-[#10182d]'}`}>
                                {myOverdueCount > 0 ? `${myOverdueCount} Overdue` : 'All On Time'}
                            </p>
                        </div>
                        <span className={`rounded-2xl p-2.5 ${myOverdueCount > 0 ? 'bg-rose-100 text-rose-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {myOverdueCount > 0 ? <AlertCircle className="size-5" /> : <CheckCircle2 className="size-5" />}
                        </span>
                    </div>
                    <p className={`mt-4 text-xs font-medium ${myOverdueCount > 0 ? 'text-rose-600' : 'text-emerald-600'}`}>
                        {myOverdueCount > 0
                            ? 'Please return overdue books promptly to the library desk'
                            : 'Zero overdue items — great job!'}
                    </p>
                </article>

                {/* 3. Completed Loans */}
                <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Books Returned</p>
                            <p className="mt-1 text-[32px] font-bold leading-none text-[#10182d]">
                                {myReturnedLoans.length}
                            </p>
                        </div>
                        <span className="rounded-2xl bg-amber-100 p-2.5 text-amber-700">
                            <BookCheck className="size-5" />
                        </span>
                    </div>
                    <p className="mt-4 text-xs text-slate-500">
                        Completed reading history on your profile
                    </p>
                </article>

                {/* 4. Library Clearance Status */}
                <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm transition hover:shadow-md">
                    <div className="flex items-start justify-between">
                        <div>
                            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Library Clearance</p>
                            <p className={`mt-1 text-[26px] font-bold leading-none ${myOverdueCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                                {myOverdueCount > 0 ? 'Action Needed' : 'Cleared'}
                            </p>
                        </div>
                        <span className={`rounded-2xl p-2.5 ${myOverdueCount > 0 ? 'bg-amber-100 text-amber-700' : 'bg-emerald-100 text-emerald-700'}`}>
                            {myOverdueCount > 0 ? <AlertCircle className="size-5" /> : <ShieldCheck className="size-5" />}
                        </span>
                    </div>
                    <p className="mt-4 text-xs text-slate-500">
                        {myOverdueCount > 0 ? 'Return overdue books to maintain clearance' : 'Eligible for academic semester clearance'}
                    </p>
                </article>
            </section>

            {/* ── My Current Borrowed Books Section ── */}
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-sky-100 text-sky-700">
                                <Bookmark className="size-4" />
                            </span>
                            <h2 className="text-base font-bold text-[#10182d]">My Current Borrowed Books</h2>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">
                            Track due dates, countdowns, and return books directly from your desk
                        </p>
                    </div>
                    <Link
                        href="/loans"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700 hover:underline"
                    >
                        View Full Loan History <ArrowRight className="size-3.5" />
                    </Link>
                </div>

                {myLoans.length === 0 ? (
                    <div className="my-8 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/50 p-8 text-center">
                        <div className="flex size-14 items-center justify-center rounded-2xl bg-amber-100/60 text-amber-700 shadow-sm">
                            <BookOpen className="size-7" />
                        </div>
                        <h3 className="mt-4 text-sm font-semibold text-slate-800">No Active Borrowed Books</h3>
                        <p className="mt-1 max-w-sm text-xs text-slate-500">
                            You don&apos;t have any books checked out right now. Ready to start reading? Search our catalog to borrow a title!
                        </p>
                        <Link
                            href={booksIndex.url()}
                            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-[#10182d] px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
                        >
                            Explore Available Books <ArrowRight className="size-3.5" />
                        </Link>
                    </div>
                ) : (
                    <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        {myLoans.map((loan) => {
                            const isOverdue = loan.status === 'overdue' || (loan.days_remaining !== null && (loan.days_remaining ?? 0) < 0);
                            const daysRemaining = loan.days_remaining ?? 0;
                            const isReturning = returningBookId === loan.book.id;

                            return (
                                <article
                                    key={loan.id}
                                    className={`relative flex flex-col justify-between rounded-2xl border p-4 transition-all ${
                                        isOverdue
                                            ? 'border-rose-300/80 bg-rose-50/30 shadow-sm ring-1 ring-rose-300/50'
                                            : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-md'
                                    }`}
                                >
                                    <div>
                                        <div className="flex items-start justify-between gap-2">
                                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                                                {loan.book.category}
                                            </span>
                                            {isOverdue ? (
                                                <Badge variant="destructive" className="gap-1 text-[10px] font-semibold">
                                                    <AlertTriangle className="size-3" />
                                                    Overdue ({Math.abs(daysRemaining)}d)
                                                </Badge>
                                            ) : daysRemaining <= 2 ? (
                                                <Badge className="gap-1 bg-amber-500 text-[10px] font-semibold text-white">
                                                    <Clock className="size-3" />
                                                    Due in {daysRemaining} day{daysRemaining === 1 ? '' : 's'}
                                                </Badge>
                                            ) : (
                                                <Badge variant="secondary" className="gap-1 bg-emerald-50 text-[10px] font-semibold text-emerald-700 border-emerald-200">
                                                    <Clock className="size-3" />
                                                    {daysRemaining} days left
                                                </Badge>
                                            )}
                                        </div>

                                        <div className="mt-3 flex items-start gap-3">
                                            {loan.book.image_url ? (
                                                <img
                                                    src={loan.book.image_url}
                                                    alt={loan.book.title}
                                                    className="size-16 shrink-0 rounded-xl object-cover shadow-sm ring-1 ring-slate-200"
                                                />
                                            ) : (
                                                <div className="flex size-16 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-100 to-sky-100 text-sm font-bold text-indigo-700 ring-1 ring-indigo-200">
                                                    {loan.book.title.slice(0, 2).toUpperCase()}
                                                </div>
                                            )}
                                            <div className="min-w-0 flex-1">
                                                <h4 className="line-clamp-2 text-xs font-bold text-[#10182d]" title={loan.book.title}>
                                                    {loan.book.title}
                                                </h4>
                                                <p className="mt-0.5 truncate text-[11px] text-slate-500">{loan.book.author}</p>
                                                <p className="mt-1 text-[10px] font-mono text-slate-400">
                                                    Slip: {loan.transaction_code}
                                                </p>
                                            </div>
                                        </div>

                                        <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-2.5 text-[11px] text-slate-600">
                                            <div className="flex justify-between">
                                                <span className="text-slate-400">Borrowed on:</span>
                                                <span className="font-medium">{loan.borrowed_at ?? 'N/A'}</span>
                                            </div>
                                            <div className="flex justify-between">
                                                <span className="text-slate-400">Due Date:</span>
                                                <span className={`font-semibold ${isOverdue ? 'text-rose-600' : 'text-slate-800'}`}>
                                                    {loan.due_at ?? 'N/A'}
                                                </span>
                                            </div>
                                            {isOverdue && (
                                                <div className="flex justify-between text-rose-600 pt-1 border-t border-rose-100 font-medium">
                                                    <span>Status:</span>
                                                    <span className="font-bold">Past Due • Return Promptly</span>
                                                </div>
                                            )}
                                        </div>
                                    </div>

                                    {can('process return') && (
                                        <div className="mt-4 pt-3 border-t border-slate-100">
                                            <Button
                                                type="button"
                                                size="sm"
                                                disabled={isReturning}
                                                onClick={() => handleReturn(loan.book)}
                                                className="w-full gap-1.5 rounded-xl bg-[#10182d] text-xs font-semibold text-white hover:bg-slate-800"
                                            >
                                                {isReturning ? (
                                                    <>
                                                        <Loader2 className="size-3.5 animate-spin" />
                                                        Processing Return...
                                                    </>
                                                ) : (
                                                    <>
                                                        <RotateCcw className="size-3.5" />
                                                        Return This Book
                                                    </>
                                                )}
                                            </Button>
                                        </div>
                                    )}
                                </article>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* ── Recommended Reads & Catalog Explorer ── */}
            <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                    <div>
                        <div className="flex items-center gap-2">
                            <span className="flex size-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                                <Sparkles className="size-4" />
                            </span>
                            <h2 className="text-base font-bold text-[#10182d]">Recommended Reads For Students</h2>
                        </div>
                        <p className="mt-0.5 text-xs text-slate-400">
                            Available titles ready for instant checkout • 14-day borrowing period
                        </p>
                    </div>
                    <Link
                        href={booksIndex.url()}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-amber-600 hover:text-amber-700 hover:underline"
                    >
                        Browse All {stats.totalTitles} Titles <ArrowRight className="size-3.5" />
                    </Link>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                    {displayRecommendations.map((book) => {
                        const isBorrowing = borrowingBookId === book.id;
                        const alreadyBorrowed = myLoans.some((l) => l.book.id === book.id);

                        return (
                            <article
                                key={book.id}
                                className="group flex flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md"
                            >
                                <div>
                                    {book.image_url ? (
                                        <img
                                            src={book.image_url}
                                            alt={book.title}
                                            className="h-32 w-full rounded-xl object-cover shadow-sm group-hover:scale-[1.02] transition-transform"
                                        />
                                    ) : (
                                        <div className="flex h-32 w-full items-center justify-center rounded-xl bg-gradient-to-br from-slate-100 via-amber-50 to-indigo-50 p-2 text-center text-xs font-bold text-slate-700 ring-1 ring-slate-200">
                                            {book.title}
                                        </div>
                                    )}

                                    <div className="mt-3">
                                        <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold text-slate-600">
                                            {book.category}
                                        </span>
                                        <h4 className="mt-1.5 line-clamp-2 text-xs font-bold text-[#10182d] group-hover:text-amber-600 transition-colors" title={book.title}>
                                            {book.title}
                                        </h4>
                                        <p className="mt-0.5 truncate text-[10px] text-slate-400">{book.author}</p>
                                    </div>
                                </div>

                                <div className="mt-3 pt-2.5 border-t border-slate-100">
                                    <div className="mb-2 flex items-center justify-between text-[10px]">
                                        <span className="text-emerald-600 font-semibold">{book.qty} available</span>
                                        <span className="text-slate-400 font-medium">Academic Loan</span>
                                    </div>

                                    {!can('process borrow') ? null : alreadyBorrowed ? (
                                        <button
                                            type="button"
                                            disabled
                                            className="w-full rounded-lg bg-slate-100 py-1.5 text-[11px] font-medium text-slate-400 cursor-not-allowed"
                                        >
                                            Currently With You
                                        </button>
                                    ) : myLoans.length >= maxLoanLimit ? (
                                        <button
                                            type="button"
                                            onClick={() => toast.error('You have reached your limit of 5 borrowed books. Please return a book before borrowing another.')}
                                            className="w-full rounded-lg bg-rose-50 border border-rose-200/80 py-1.5 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 transition-all cursor-pointer"
                                            title="Borrowing limit reached (5/5)"
                                        >
                                            Limit Reached (5/5)
                                        </button>
                                    ) : book.qty > 0 ? (
                                        <Button
                                            type="button"
                                            size="sm"
                                            disabled={isBorrowing}
                                            onClick={() => handleBorrow(book)}
                                            className="w-full rounded-lg bg-[#ffab00] py-1.5 text-[11px] font-bold text-[#10182d] hover:bg-amber-400 active:scale-95 transition-all"
                                        >
                                            {isBorrowing ? (
                                                <Loader2 className="size-3 animate-spin" />
                                            ) : (
                                                '+ Borrow'
                                            )}
                                        </Button>
                                    ) : (
                                        <button
                                            type="button"
                                            disabled
                                            className="w-full rounded-lg bg-slate-100 py-1.5 text-[11px] font-medium text-slate-400 cursor-not-allowed"
                                        >
                                            Out of Stock
                                        </button>
                                    )}
                                </div>
                            </article>
                        );
                    })}
                </div>
            </section>

            {/* ── Split Section: Completed History & Library Guide ── */}
            <section className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
                {/* Completed Reading History */}
                <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                        <div>
                            <h3 className="text-sm font-bold text-[#10182d]">My Recent Reading History</h3>
                            <p className="text-xs text-slate-400">Recently returned books and past checkouts</p>
                        </div>
                        <Link href="/returns" className="text-xs font-semibold text-amber-600 hover:underline">
                            View All →
                        </Link>
                    </div>

                    {myReturnedLoans.length === 0 ? (
                        <p className="my-6 text-center text-xs text-slate-400">
                            No returned book history yet. Books you return will appear here.
                        </p>
                    ) : (
                        <ul className="mt-3 divide-y divide-slate-100">
                            {myReturnedLoans.map((loan) => (
                                <li key={loan.id} className="flex items-center justify-between py-2.5 text-xs">
                                    <div className="min-w-0 flex-1 pr-3">
                                        <p className="truncate font-semibold text-[#10182d]">{loan.book.title}</p>
                                        <p className="text-[10px] text-slate-400">
                                            {loan.book.author} • Returned on {loan.returned_at ?? 'N/A'}
                                        </p>
                                    </div>
                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                                        <CheckCircle2 className="size-3" /> Returned
                                    </span>
                                </li>
                            ))}
                        </ul>
                    )}
                </article>

                {/* Library Guidelines & Quick Help */}
                <article className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm">
                    <h3 className="text-sm font-bold text-[#10182d]">Student Library Guidelines</h3>
                    <p className="text-xs text-slate-400">Key policies for borrowing &amp; book returns</p>

                    <div className="mt-4 space-y-2.5 text-xs text-slate-600">
                        <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-2.5">
                            <span className="font-bold text-amber-600">01</span>
                            <div>
                                <strong className="block text-slate-800">14-Day Borrowing Period</strong>
                                <p className="text-[11px] text-slate-500">Each title can be kept for up to 14 days before needing renewal or return.</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-2.5">
                            <span className="font-bold text-sky-600">02</span>
                            <div>
                                <strong className="block text-slate-800">Max 5 Books at Once</strong>
                                <p className="text-[11px] text-slate-500">Students can hold up to 5 concurrent loans across all subject categories.</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-2.5 rounded-xl bg-slate-50 p-2.5">
                            <span className="font-bold text-emerald-600">03</span>
                            <div>
                                <strong className="block text-slate-800">Prompt Book Returns</strong>
                                <p className="text-[11px] text-slate-500">Return books on or before due dates so fellow students can access learning resources.</p>
                            </div>
                        </div>
                    </div>

                    <div className="mt-4 border-t border-slate-100 pt-3">
                        <button
                            type="button"
                            onClick={() => setConcernModalOpen(true)}
                            className="flex w-full items-center justify-center gap-2 rounded-xl bg-slate-100 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200"
                        >
                            <MessageSquare className="size-3.5 text-slate-500" />
                            Have a Question? Contact Library Staff
                        </button>
                    </div>
                </article>
            </section>

            {/* ── Ask Librarian / Concern Dialog ── */}
            <Dialog open={concernModalOpen} onOpenChange={setConcernModalOpen}>
                <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                        <DialogTitle className="flex items-center gap-2 text-[#10182d]">
                            <MessageSquare className="size-5 text-amber-500" />
                            Contact Library Administrator
                        </DialogTitle>
                        <DialogDescription>
                            Have a loan question, renewal inquiry, or book suggestion? Submit your concern directly to the circulation desk.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={submitConcern} className="space-y-4 py-2">
                        <div className="space-y-1">
                            <Label htmlFor="concern-subject" className="text-xs font-semibold">
                                Subject
                            </Label>
                            <Input
                                id="concern-subject"
                                placeholder="e.g., Loan Extension Request, Damaged Book, Inquiries"
                                value={data.subject}
                                onChange={(e) => setData('subject', e.target.value)}
                                required
                            />
                            {errors.subject && <p className="text-xs text-rose-500">{errors.subject}</p>}
                        </div>

                        <div className="space-y-1">
                            <Label htmlFor="concern-message" className="text-xs font-semibold">
                                Message Details
                            </Label>
                            <textarea
                                id="concern-message"
                                rows={4}
                                placeholder="Describe your question or concern in detail..."
                                value={data.message}
                                onChange={(e) => setData('message', e.target.value)}
                                className="w-full rounded-xl border border-slate-200 p-2.5 text-xs text-slate-800 focus:border-slate-400 focus:outline-none"
                                required
                            />
                            {errors.message && <p className="text-xs text-rose-500">{errors.message}</p>}
                        </div>

                        <DialogFooter className="gap-2 sm:gap-0">
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setConcernModalOpen(false)}
                                className="rounded-xl text-xs"
                            >
                                Cancel
                            </Button>
                            <Button
                                type="submit"
                                disabled={processing}
                                className="rounded-xl bg-[#10182d] text-xs font-semibold text-white hover:bg-slate-800"
                            >
                                {processing ? (
                                    <>
                                        <Loader2 className="mr-1.5 size-3.5 animate-spin" />
                                        Sending...
                                    </>
                                ) : (
                                    <>
                                        <Send className="mr-1.5 size-3.5" />
                                        Submit Concern
                                    </>
                                )}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
