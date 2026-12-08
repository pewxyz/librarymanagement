import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, Eye, EyeOff, KeyRound, Loader2, LockKeyhole, Mail, ShieldAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';

type Props = {
    token: string;
    email: string;
    passwordRules?: string;
};

export default function ResetPassword({ token, email }: Props) {
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const { data, setData, post, processing, errors } = useForm({
        token,
        email: email || '',
        password: '',
        password_confirmation: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/reset-password');
    };

    return (
        <>
            <Head title="Reset Password - SmartLib" />

            <div className="flex flex-col gap-6 border-t-2 border-[#ffad00] bg-[#0d1625] p-6 shadow-[0_25px_80px_rgba(0,0,0,0.45)] sm:p-8">
                <div className="flex items-center gap-3 border-b border-[#26344a] pb-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#ffad00] text-[#101827]">
                        <KeyRound className="size-5" />
                    </span>
                    <div>
                        <h2 className="text-base font-bold text-white">Create New Password</h2>
                        <p className="text-xs text-slate-400">
                            Please set and confirm your new secure password
                        </p>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4" noValidate>
                    <div className="space-y-1.5">
                        <label
                            htmlFor="email"
                            className="block text-[10px] font-semibold tracking-wide text-slate-400 uppercase"
                        >
                            Email Address
                        </label>
                        <div className="relative">
                            <Mail className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-500" />
                            <input
                                id="email"
                                type="email"
                                name="email"
                                value={data.email}
                                onChange={(e) => setData('email', e.target.value)}
                                readOnly={!!email}
                                className={`w-full border bg-[#08101c] py-3 pr-3 pl-9 text-xs text-white outline-none placeholder:text-slate-500 focus:border-[#ffad00] ${
                                    errors.email ? 'border-rose-500' : 'border-[#26344a]'
                                } ${email ? 'opacity-80 cursor-not-allowed' : ''}`}
                            />
                        </div>
                        {errors.email && (
                            <p className="flex items-center gap-1 text-[11px] text-rose-400">
                                <ShieldAlert className="size-3 shrink-0" />
                                {errors.email}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="password"
                            className="block text-[10px] font-semibold tracking-wide text-slate-400 uppercase"
                        >
                            New Password
                        </label>
                        <div className="relative">
                            <LockKeyhole className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-500" />
                            <input
                                id="password"
                                type={showPassword ? 'text' : 'password'}
                                name="password"
                                value={data.password}
                                onChange={(e) => setData('password', e.target.value)}
                                placeholder="••••••••••••"
                                autoFocus
                                required
                                autoComplete="new-password"
                                className={`w-full border bg-[#08101c] py-3 pr-10 pl-9 text-xs text-white outline-none placeholder:text-slate-500 focus:border-[#ffad00] ${
                                    errors.password ? 'border-rose-500' : 'border-[#26344a]'
                                }`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowPassword(!showPassword)}
                                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                tabIndex={-1}
                            >
                                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </button>
                        </div>
                        {errors.password && (
                            <p className="flex items-center gap-1 text-[11px] text-rose-400">
                                <ShieldAlert className="size-3 shrink-0" />
                                {errors.password}
                            </p>
                        )}
                    </div>

                    <div className="space-y-1.5">
                        <label
                            htmlFor="password_confirmation"
                            className="block text-[10px] font-semibold tracking-wide text-slate-400 uppercase"
                        >
                            Confirm New Password
                        </label>
                        <div className="relative">
                            <LockKeyhole className="absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-slate-500" />
                            <input
                                id="password_confirmation"
                                type={showConfirmPassword ? 'text' : 'password'}
                                name="password_confirmation"
                                value={data.password_confirmation}
                                onChange={(e) => setData('password_confirmation', e.target.value)}
                                placeholder="••••••••••••"
                                required
                                autoComplete="new-password"
                                className={`w-full border bg-[#08101c] py-3 pr-10 pl-9 text-xs text-white outline-none placeholder:text-slate-500 focus:border-[#ffad00] ${
                                    errors.password_confirmation ? 'border-rose-500' : 'border-[#26344a]'
                                }`}
                            />
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-500 hover:text-slate-300"
                                tabIndex={-1}
                            >
                                {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                            </button>
                        </div>
                        {errors.password_confirmation && (
                            <p className="flex items-center gap-1 text-[11px] text-rose-400">
                                <ShieldAlert className="size-3 shrink-0" />
                                {errors.password_confirmation}
                            </p>
                        )}
                    </div>

                    <button
                        type="submit"
                        disabled={processing}
                        className="flex w-full items-center justify-center gap-2 bg-gradient-to-r from-[#ffad00] to-[#ed8500] px-4 py-3 text-xs font-bold text-[#111827] shadow-lg shadow-[#ffad00]/10 transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
                    >
                        {processing ? (
                            <>
                                <Loader2 className="size-4 animate-spin" />
                                Resetting Password...
                            </>
                        ) : (
                            <>
                                Reset Password & Log In
                                <ArrowRight className="size-4" />
                            </>
                        )}
                    </button>
                </form>

                <div className="flex items-center justify-between border-t border-[#1b2a3f] pt-4 text-xs text-slate-400">
                    <Link
                        href="/"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#ffba22] hover:underline"
                    >
                        <ArrowLeft className="size-3.5" />
                        Return to Sign In
                    </Link>
                    <span>SmartLib Security</span>
                </div>
            </div>
        </>
    );
}
