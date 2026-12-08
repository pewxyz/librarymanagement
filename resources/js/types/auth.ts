export type User = {
    id: number;
    name: string;
    avatar?: string;
    email: string;
    role: 'super_admin' | 'admin' | 'staff' | 'user';
    role_label?: string;
    is_super_admin?: boolean;
    is_admin?: boolean;
    is_staff?: boolean;
    spatie_roles?: string[];
    permissions?: string[];
    student_id?: string;
    contact_number?: string;
    course_program?: string;
    year_level?: string;
    is_active?: boolean;
    email_verified_at: string | null;
    two_factor_enabled?: boolean;
    active_loans_count?: number;
    created_at: string;
    updated_at: string;
    [key: string]: unknown;
};

export type Auth = {
    user: User;
};

export type Passkey = {
    id: number;
    name: string;
    authenticator: string | null;
    created_at_diff: string;
    last_used_at_diff: string | null;
};

export type TwoFactorSetupData = {
    svg: string;
    url: string;
};

export type TwoFactorSecretKey = {
    secretKey: string;
};
