import { Link, router } from '@inertiajs/react';
import { LogOut, Settings, User as UserIcon } from 'lucide-react';
import {
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { UserInfo } from '@/components/user-info';
import { useMobileNavigation } from '@/hooks/use-mobile-navigation';
import { logout } from '@/routes';
import { edit } from '@/routes/profile';
import type { User } from '@/types';

type Props = {
    user: User;
    onViewProfile?: () => void;
    onSignOut?: () => void;
};

export function UserMenuContent({ user, onViewProfile, onSignOut }: Props) {
    const cleanup = useMobileNavigation();

    const handleLogout = () => {
        cleanup();
        router.flushAll();
    };

    return (
        <>
            <DropdownMenuLabel className="p-0 font-normal">
                <div className="flex items-center gap-2 px-1 py-1.5 text-left text-sm">
                    <UserInfo user={user} showEmail={true} />
                </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuGroup>
                {onViewProfile && (
                    <DropdownMenuItem
                        className="cursor-pointer"
                        onClick={() => {
                            cleanup();
                            onViewProfile();
                        }}
                    >
                        <UserIcon className="mr-2 size-4 text-amber-500" />
                        <span>Profile Info</span>
                    </DropdownMenuItem>
                )}
                <DropdownMenuItem asChild>
                    <Link
                        className="block w-full cursor-pointer"
                        href={edit()}
                        prefetch
                        onClick={cleanup}
                    >
                        <Settings className="mr-2 size-4" />
                        Settings
                    </Link>
                </DropdownMenuItem>
            </DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem
                className="cursor-pointer text-rose-600 focus:bg-rose-50 focus:text-rose-700 dark:text-rose-400 dark:focus:bg-rose-950/50"
                onClick={() => {
                    cleanup();
                    if (onSignOut) {
                        onSignOut();
                    } else {
                        handleLogout();
                    }
                }}
            >
                {onSignOut ? (
                    <button type="button" className="flex w-full items-center">
                        <LogOut className="mr-2 size-4 text-rose-600" />
                        Sign Out / Exit
                    </button>
                ) : (
                    <Link
                        className="flex w-full items-center"
                        href={logout()}
                        as="button"
                        onClick={handleLogout}
                        data-test="logout-button"
                    >
                        <LogOut className="mr-2 size-4" />
                        Log out
                    </Link>
                )}
            </DropdownMenuItem>
        </>
    );
}
