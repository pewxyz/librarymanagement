import {
    AlertTriangle,
    CheckCircle2,
    Flame,
    Info,
    Loader2,
    RotateCcw,
    Trash2,
    type LucideIcon,
} from 'lucide-react';
import React from 'react';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';

export type ConfirmVariant = 'danger' | 'warning' | 'success' | 'info';

type Props = {
    open: boolean;
    onOpenChange: (open: boolean) => void;
    title: string;
    description?: string;
    variant?: ConfirmVariant;
    icon?: LucideIcon;
    badgeText?: string;
    itemName?: string;
    itemDetails?: string;
    warningNote?: string;
    confirmText?: string;
    cancelText?: string;
    loading?: boolean;
    onConfirm: () => void;
};

const VARIANT_CONFIG: Record<
    ConfirmVariant,
    {
        bgGradient: string;
        glowColor: string;
        iconBg: string;
        iconBorder: string;
        iconColor: string;
        badgeBg: string;
        badgeText: string;
        badgeBorder: string;
        confirmBtnClass: string;
        defaultIcon: LucideIcon;
        alertBoxClass: string;
        alertIconColor: string;
    }
> = {
    danger: {
        bgGradient: 'from-[#1a0f18] via-[#241221] to-[#120b17]',
        glowColor: 'bg-rose-500/20',
        iconBg: 'bg-rose-500/15',
        iconBorder: 'border-rose-500/30',
        iconColor: 'text-rose-400',
        badgeBg: 'bg-rose-500/15',
        badgeText: 'text-rose-300',
        badgeBorder: 'border-rose-500/30',
        confirmBtnClass:
            'bg-rose-600 hover:bg-rose-700 text-white shadow-lg shadow-rose-600/30 border-rose-500 focus-visible:ring-rose-500',
        defaultIcon: Trash2,
        alertBoxClass: 'border-rose-200 bg-rose-50/70 text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200',
        alertIconColor: 'text-rose-600 dark:text-rose-400',
    },
    warning: {
        bgGradient: 'from-[#1c1407] via-[#261c0c] to-[#140e05]',
        glowColor: 'bg-amber-500/20',
        iconBg: 'bg-amber-500/15',
        iconBorder: 'border-amber-500/30',
        iconColor: 'text-amber-400',
        badgeBg: 'bg-amber-500/15',
        badgeText: 'text-amber-300',
        badgeBorder: 'border-amber-500/30',
        confirmBtnClass:
            'bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold shadow-lg shadow-amber-500/25 border-amber-400 focus-visible:ring-amber-500',
        defaultIcon: AlertTriangle,
        alertBoxClass: 'border-amber-200 bg-amber-50/70 text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-200',
        alertIconColor: 'text-amber-600 dark:text-amber-400',
    },
    success: {
        bgGradient: 'from-[#081b15] via-[#0d2820] to-[#071611]',
        glowColor: 'bg-emerald-500/20',
        iconBg: 'bg-emerald-500/15',
        iconBorder: 'border-emerald-500/30',
        iconColor: 'text-emerald-400',
        badgeBg: 'bg-emerald-500/15',
        badgeText: 'text-emerald-300',
        badgeBorder: 'border-emerald-500/30',
        confirmBtnClass:
            'bg-emerald-600 hover:bg-emerald-700 text-white shadow-lg shadow-emerald-600/30 border-emerald-500 focus-visible:ring-emerald-500',
        defaultIcon: RotateCcw,
        alertBoxClass: 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-900/50 dark:bg-emerald-950/40 dark:text-emerald-200',
        alertIconColor: 'text-emerald-600 dark:text-emerald-400',
    },
    info: {
        bgGradient: 'from-[#0c162c] via-[#122247] to-[#0a1224]',
        glowColor: 'bg-blue-500/20',
        iconBg: 'bg-blue-500/15',
        iconBorder: 'border-blue-500/30',
        iconColor: 'text-blue-400',
        badgeBg: 'bg-blue-500/15',
        badgeText: 'text-blue-300',
        badgeBorder: 'border-blue-500/30',
        confirmBtnClass:
            'bg-blue-600 hover:bg-blue-700 text-white shadow-lg shadow-blue-600/30 border-blue-500 focus-visible:ring-blue-500',
        defaultIcon: Info,
        alertBoxClass: 'border-blue-200 bg-blue-50/70 text-blue-900 dark:border-blue-900/50 dark:bg-blue-950/40 dark:text-blue-200',
        alertIconColor: 'text-blue-600 dark:text-blue-400',
    },
};

export function ConfirmActionDialog({
    open,
    onOpenChange,
    title,
    description,
    variant = 'danger',
    icon,
    badgeText,
    itemName,
    itemDetails,
    warningNote,
    confirmText = 'Confirm',
    cancelText = 'Cancel',
    loading = false,
    onConfirm,
}: Props) {
    const config = VARIANT_CONFIG[variant];
    const IconComponent = icon || config.defaultIcon;

    return (
        <Dialog open={open} onOpenChange={(val) => (!loading ? onOpenChange(val) : null)}>
            <DialogContent className="max-w-md overflow-hidden border border-slate-200/90 bg-white/95 p-0 shadow-2xl backdrop-blur-xl dark:border-slate-800 dark:bg-slate-900/95 sm:rounded-2xl">
                {/* Floating Top Banner with Theme Gradient */}
                <div
                    className={`relative overflow-hidden rounded-t-2xl bg-gradient-to-r ${config.bgGradient} p-6 text-white [&+button]:text-white/80 [&+button]:hover:text-white`}
                >
                    <div
                        className={`pointer-events-none absolute -right-8 -top-8 size-36 rounded-full ${config.glowColor} blur-2xl`}
                    />
                    <div className="relative flex items-center gap-3.5">
                        <div
                            className={`flex size-12 shrink-0 items-center justify-center rounded-2xl border ${config.iconBorder} ${config.iconBg} ${config.iconColor} shadow-inner backdrop-blur-md`}
                        >
                            <IconComponent className="size-6" />
                        </div>
                        <div className="min-w-0">
                            {badgeText && (
                                <span
                                    className={`inline-block rounded-full border ${config.badgeBorder} ${config.badgeBg} ${config.badgeText} px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider mb-1`}
                                >
                                    {badgeText}
                                </span>
                            )}
                            <DialogTitle className="text-lg font-bold text-white tracking-tight leading-snug">
                                {title}
                            </DialogTitle>
                        </div>
                    </div>
                </div>

                {/* Dialog Body */}
                <div className="p-6 space-y-4">
                    {/* Item Information Card (if applicable) */}
                    {itemName && (
                        <div className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 dark:border-slate-800 dark:bg-slate-800/60">
                            <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-white border border-slate-200 shadow-xs dark:bg-slate-700 dark:border-slate-600">
                                <IconComponent className={`size-4 ${config.iconColor}`} />
                            </div>
                            <div className="min-w-0 flex-1">
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    Target Record
                                </p>
                                <h4 className="truncate text-sm font-bold text-slate-900 dark:text-white">
                                    {itemName}
                                </h4>
                                {itemDetails && (
                                    <p className="truncate text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                        {itemDetails}
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Detailed description */}
                    {description && (
                        <DialogDescription className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                            {description}
                        </DialogDescription>
                    )}

                    {/* Warning Callout Box */}
                    {warningNote && (
                        <div className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${config.alertBoxClass}`}>
                            <AlertTriangle className={`size-4 mt-0.5 shrink-0 ${config.alertIconColor}`} />
                            <div className="flex-1 leading-relaxed font-medium">
                                {warningNote}
                            </div>
                        </div>
                    )}
                </div>

                {/* Action Footer */}
                <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 bg-slate-50/70 px-6 py-4 dark:border-slate-800 dark:bg-slate-900/60">
                    <Button
                        type="button"
                        variant="outline"
                        disabled={loading}
                        onClick={() => onOpenChange(false)}
                        className="rounded-xl border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                        {cancelText}
                    </Button>
                    <button
                        type="button"
                        disabled={loading}
                        onClick={onConfirm}
                        className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed ${config.confirmBtnClass}`}
                    >
                        {loading ? (
                            <>
                                <Loader2 className="size-3.5 animate-spin" />
                                <span>Processing…</span>
                            </>
                        ) : (
                            <>
                                <IconComponent className="size-3.5" />
                                <span>{confirmText}</span>
                            </>
                        )}
                    </button>
                </div>
            </DialogContent>
        </Dialog>
    );
}
