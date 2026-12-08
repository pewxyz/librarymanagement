import type { BookStatus } from '@/types';

export const BOOK_CATEGORIES = [
    'Classic Literature',
    'Dystopian Fiction',
    'Computer Science',
    'Science & Physics',
    'Science Fiction',
] as const;

export const BOOK_STATUSES: BookStatus[] = [
    'Available',
    'Borrowed',
    'Overdue',
    'Reserved',
    'Out of Stock',
];

export const CATEGORY_BAR_COLORS = [
    'bg-violet-500',
    'bg-blue-500',
    'bg-teal-500',
    'bg-sky-400',
    'bg-amber-400',
];

export const CATEGORY_DOT_COLORS = [
    'bg-violet-500',
    'bg-blue-500',
    'bg-teal-500',
    'bg-sky-400',
    'bg-amber-400',
];

export function formatMoney(value: number): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
    }).format(value);
}

export function formatFee(value: number): string {
    return `${formatMoney(value)}/day`;
}

export function statusBadgeClass(status: BookStatus): string {
    switch (status) {
        case 'Available':
            return 'bg-emerald-100 text-emerald-800 border border-emerald-200';
        case 'Borrowed':
            return 'bg-amber-100 text-amber-800 border border-amber-200';
        case 'Overdue':
            return 'bg-rose-100 text-rose-800 border border-rose-200';
        case 'Reserved':
            return 'bg-purple-100 text-purple-800 border border-purple-200';
        case 'Out of Stock':
            return 'bg-zinc-100 text-zinc-700 border border-zinc-200';
        default:
            return 'bg-zinc-100 text-zinc-700';
    }
}
