import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, ArrowRight, CheckCircle2, Info, KeyRound, Loader2, Mail, ShieldAlert } from 'lucide-react';
import { type FormEvent } from 'react';

type Props = {
    status?: string;
    isLogMailer?: boolean;
};

export default function ForgotPassword({ status, isLogMailer }: Props) {
    const { data, setData, post, processing, errors, reset } = useForm({
        email: '',
    });

    const handleSubmit = (e: FormEvent) => {
        e.preventDefault();
        post('/forgot-password', {
            onSuccess: () => {
                reset();
            },
        });
    };

    return (
        <>
            <Head title="Forgot Password - SmartLib" />

            <div className="flex flex-col gap-6 border-t-2 border-[#ffad00] bg-[#0d1625] p-6 shadow-[0_25px_80px_rgba(0,0,0,0.45)] sm:p-8">
                <div className="flex items-center gap-3 border-b border-[#26344a] pb-4">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-[#ffad00] text-[#101827]">
                        <KeyRound className="size-5" />
                    </span>
                    <div>
                        <h2 className="text-base font-bold text-white">Reset Account Password</h2>
                        <p className="text-xs text-slate-400">
                            Enter your registered email to receive a password recovery link
                        </p>
                    </div>
                </div>

                {status ? (
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-emerald-400">
                        <div className="flex items-start gap-3">
                            <CheckCircle2 className="size-5 shrink-0 text-emerald-400" />
                            <div className="space-y-1">
                                <p className="text-xs font-semibold text-emerald-300">
                                    Password Reset Link Dispatched
                                </p>
                                <p className="text-xs text-emerald-400/90 leading-relaxed">
                                    {status}
                                </p>
                                {isLogMailer && (
                                    <div className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-amber-300">
                                        <p className="font-semibold text-xs flex items-center gap-1.5 text-amber-200">
                                            <Info className="size-4 shrink-0 text-amber-400" />
                                            Why didn't it reach your actual Gmail inbox?
                                        </p>
                                        <p className="mt-1 text-[11px] text-amber-200/90 leading-relaxed">
                                            Your local app is configured with <code className="bg-black/30 px-1 py-0.5 rounded text-white">MAIL_MAILER=log</code> in <code className="bg-black/30 px-1 py-0.5 rounded text-white">.env</code>. Laravel wrote the password reset email to <code className="bg-black/30 px-1 py-0.5 rounded text-white">storage/logs/laravel.log</code>.
                                        </p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                ) : (
                    <p className="text-xs text-slate-300 leading-relaxed">
                        Forgot your passcode or library password? No worries. Enter your institutional or registered email address below and we'll send you instructions to create a new password.
                    </p>
                )}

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
                                placeholder="name@institution.edu"
                                autoFocus
                                required
                                autoComplete="email"
                                className={`w-full border bg-[#08101c] py-3 pr-3 pl-9 text-xs text-white outline-none placeholder:text-slate-500 focus:border-[#ffad00] ${
                                    errors.email ? 'border-rose-500' : 'border-[#26344a]'
                                }`}
                            />
                        </div>
                        {errors.email && (
                            <p className="flex items-center gap-1 text-[11px] text-rose-400">
                                <ShieldAlert className="size-3 shrink-0" />
                                {errors.email}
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
                                Sending Reset Link...
                            </>
                        ) : (
                            <>
                                Email Password Reset Link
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
                        Back to Sign In
                    </Link>
                    <span>SmartLib Secure Gateway</span>
                </div>
            </div>
        </>
    );
}
