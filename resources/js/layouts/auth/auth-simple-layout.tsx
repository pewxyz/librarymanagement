import { Link } from '@inertiajs/react';
import { BookOpen, Clock3 } from 'lucide-react';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

export default function AuthSimpleLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    return (
        <div className="min-h-svh bg-[#060b14] font-sans text-white">
            <div className="flex h-10 items-center justify-center border-b border-white/5 bg-[#202124] text-xs font-medium text-slate-300">
                SmartLib School Library Management System
            </div>
            <header className="flex items-center justify-between border-b border-white/10 bg-[#0b111d] px-5 py-4 sm:px-8">
                <Link href={home()} className="flex items-center gap-3">
                    <span className="flex size-8 items-center justify-center rounded-lg bg-[#ffad00] text-[#101827]">
                        <BookOpen className="size-4" />
                    </span>
                    <span>
                        <strong className="block text-sm tracking-tight">SmartLib <span className="rounded bg-[#a97000] px-1.5 py-0.5 text-[8px] text-[#ffd36a]">PRO</span></strong>
                        <small className="text-[9px] text-slate-400">School Library Management System</small>
                    </span>
                </Link>
                <span className="hidden items-center gap-1.5 text-[10px] text-slate-400 sm:flex"><Clock3 className="size-3 text-[#ffad00]" /> Hours: 08:00 - 20:00</span>
            </header>
            <main className="relative flex min-h-[calc(100svh-104px)] items-center justify-center overflow-hidden px-4 py-10 sm:px-6">
                <div className="pointer-events-none absolute inset-0 opacity-35 [background-image:radial-gradient(#243044_1px,transparent_1px)] [background-size:24px_24px]" />
                <div className="pointer-events-none absolute -right-40 top-1/3 size-96 rounded-full bg-[#7b4300]/20 blur-3xl" />
                <div className="relative z-10 w-full max-w-lg">
                    <div className="mb-6 text-center">
                        <div className="mb-3 inline-flex rounded-full border border-[#1e2b40] bg-[#0d1625] px-3 py-1 text-[10px] font-semibold tracking-wide text-[#ffba22] uppercase">Institutional Circulation Gateway</div>
                        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
                        <p className="mt-2 text-sm text-slate-400">{description}</p>
                    </div>
                    {children}
                </div>
            </main>
        </div>
    );
}
