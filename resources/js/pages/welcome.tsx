import { Head, Link, useForm } from '@inertiajs/react';
import {
    ArrowRight,
    Check,
    Eye,
    EyeOff,
    LockKeyhole,
    Mail,
    ShieldCheck,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { dashboard, register } from '@/routes';
import { store } from '@/routes/login';

export default function Welcome() {
    const [showPassword, setShowPassword] = useState(false);
    const { data, setData, post, processing, errors, setError, clearErrors } = useForm({
        email: '',
        password: '',
        remember: false,
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        clearErrors();

        let hasError = false;

        if (!data.email.trim()) {
            setError('email', 'Work email is required and cannot be empty.');
            hasError = true;
        }

        if (!data.password.trim()) {
            setError('password', 'Password is required and cannot be empty.');
            hasError = true;
        }

        if (hasError) {
            return;
        }

        post(store.url());
    };

    return (
        <>
            <Head title="SmartLib School Library Management System" />

            <div className="min-h-screen bg-[#060b14] font-sans text-white selection:bg-[#ffad00] selection:text-[#101827]">
                <div className="flex h-10 items-center justify-center border-b border-white/5 bg-[#202124] text-xs font-medium text-slate-300">
                    SmartLib School Library Management System
                </div>
                <header className="flex items-center justify-between border-b border-white/10 bg-[#0b111d] px-5 py-4 sm:px-8">
                    <div className="flex items-center gap-3">
                        <img
                            src="/smartlib-seal.png"
                            alt="SmartLib"
                            className="size-9 rounded-full object-cover shadow-[0_0_22px_rgba(255,173,0,0.2)]"
                        />
                        <span>
                            <strong className="block text-sm tracking-tight">SmartLib</strong>
                            <small className="text-[9px] text-slate-400">School Library Management System</small>
                        </span>
                    </div>
                </header>

                <main className="relative isolate mx-auto grid min-h-[calc(100vh-104px)] max-w-[1180px] items-center gap-12 overflow-hidden px-5 py-12 sm:px-10 lg:grid-cols-[1.1fr_0.9fr] lg:gap-20 lg:px-14">
                    <div className="pointer-events-none absolute inset-0 -z-10 opacity-40 [background-image:radial-gradient(#243044_1px,transparent_1px)] [background-size:24px_24px]" />
                    <div className="pointer-events-none absolute -left-36 top-1/4 -z-10 size-96 rounded-full bg-[#7b4300]/20 blur-3xl" />
                    <section className="relative isolate flex min-h-[22rem] max-w-xl items-center lg:min-h-[30rem]">
                        <img
                            src="/smartlib-seal.png"
                            alt=""
                            aria-hidden="true"
                            className="welcome-emblem pointer-events-none absolute top-1/2 left-1/2 -z-10 aspect-square w-[min(88vw,28rem)] max-w-none -translate-x-1/2 -translate-y-1/2 rounded-full object-cover blur-[1px] mix-blend-screen motion-reduce:animate-none lg:w-[min(40vw,30rem)]"
                        />
                        <h1 className="relative z-10 max-w-lg font-serif text-5xl leading-[0.98] tracking-[-0.03em] text-white [text-shadow:0_2px_18px_rgba(3,8,18,0.9)] sm:text-6xl">
                            Library Management System
                        </h1>
                    </section>

                    <section className="border-t-2 border-[#ffad00] bg-[#0d1625] p-6 shadow-[0_25px_80px_rgba(0,0,0,0.45)] sm:p-7">
                        <h2 className="text-lg font-bold">Library Portal</h2>
                        <p className="mt-1 text-[10px] text-slate-400">Sign in with your credentials. Students, Staff, and Administrators all use the same form.</p>
                        <form onSubmit={handleSubmit} className="mt-5 space-y-4" noValidate>
                            <div className="space-y-1.5">
                                <label htmlFor="email" className="block text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Email address</label>
                                <div className="relative"><Mail className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-500" /><input id="email" type="email" value={data.email} onChange={(e) => { setData('email', e.target.value); if (errors.email) clearErrors('email'); }} placeholder="LIB-2024-001" className={`w-full border bg-[#08101c] py-3 pr-3 pl-9 text-xs text-white outline-none placeholder:text-slate-500 focus:border-[#ffad00] ${errors.email ? 'border-rose-500' : 'border-[#26344a]'}`} /></div>
                                {errors.email && <p className="text-[11px] text-rose-400">{errors.email}</p>}
                            </div>
                            <div className="space-y-1.5">
                                <div className="flex items-center justify-between"><label htmlFor="password" className="block text-[10px] font-semibold tracking-wide text-slate-400 uppercase">Password / Passcode</label><Link href="/forgot-password" className="text-[10px] font-semibold text-[#ffba22] hover:underline">Forgot Password?</Link></div>
                                <div className="relative">
                                    <LockKeyhole className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-500" />
                                    <input
                                        id="password"
                                        type={showPassword ? 'text' : 'password'}
                                        value={data.password}
                                        onChange={(e) => { setData('password', e.target.value); if (errors.password) clearErrors('password'); }}
                                        placeholder="••••••••••••"
                                        className={`w-full border bg-[#08101c] py-3 pr-10 pl-9 text-xs text-white outline-none placeholder:text-slate-500 focus:border-[#ffad00] ${errors.password ? 'border-rose-500' : 'border-[#26344a]'}`}
                                    />
                                    <button
                                        type="button"
                                        onClick={() => setShowPassword((prev) => !prev)}
                                        className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500 hover:text-slate-300 focus:outline-none cursor-pointer p-0.5 transition-colors"
                                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                                        tabIndex={-1}
                                    >
                                        {showPassword ? (
                                            <EyeOff className="size-3.5" />
                                        ) : (
                                            <Eye className="size-3.5" />
                                        )}
                                    </button>
                                </div>
                                {errors.password && <p className="text-[11px] text-rose-400">{errors.password}</p>}
                            </div>
                            <label className="flex items-center gap-2 text-[10px] text-slate-400 cursor-pointer select-none">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(e) => setData('remember', e.target.checked)}
                                    className="sr-only"
                                />
                                <span className={`flex size-3.5 items-center justify-center border transition-colors ${data.remember ? 'border-[#1585ff] bg-[#1585ff] text-white' : 'border-[#26344a] bg-[#08101c]'}`}>
                                    {data.remember && <Check className="size-3" />}
                                </span>
                                Remember this station
                                <span className="ml-auto flex items-center gap-1 text-emerald-400"><ShieldCheck className="size-3" /> 256-bit SSL</span>
                            </label>
                            <button type="submit" disabled={processing} className="flex w-full items-center justify-center gap-2 bg-gradient-to-r from-[#ffad00] to-[#ed8500] px-4 py-3 text-xs font-bold text-[#111827] shadow-lg shadow-[#ffad00]/10 transition hover:brightness-110 disabled:opacity-50">{processing ? 'Signing In...' : 'Sign In to SmartLib'} <ArrowRight className="size-4" /></button>
                        </form>

                        <div className="mt-5 text-center text-[10px] text-slate-400">New patron? <Link href={register.url()} className="font-semibold text-[#ffba22] hover:underline">Register for a library card</Link></div>
                        <div className="mt-6 flex items-center justify-between border-t border-[#1b2a3f] pt-4 text-[9px] text-slate-500"><span>Privacy Protocol</span><span>Service Terms</span><span className="flex items-center gap-1"><span className="size-1.5 rounded-full bg-emerald-400" /> Systems Nominal</span></div>
                    </section>
                </main>
            </div>
        </>
    );
}
