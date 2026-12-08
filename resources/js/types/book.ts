export type BookStatus = 'Available' | 'Borrowed' | 'Overdue' | 'Reserved' | 'Out of Stock';

export type Book = {
    id: string;
    title: string;
    author: string;
    category: string;
    borrow_fee: number;
    qty: number;
    borrowed_count?: number;
    status: BookStatus;
    image_url?: string | null;
};

export type LibraryStats = {
    totalTitles: number;
    totalCopies: number;
    available: number;
    borrowed: number;
    outOfStock: number;
    reserved: number;
    availRate: number;
    totalBorrowedCount: number;
    totalFeeValue: number;
    userActiveLoans?: number;
    totalActiveLoans?: number;
};

export type CategoryDist = {
    category: string;
    count: number;
    percent: number;
};

export type DashboardLoanItem = {
    id: number;
    transaction_code: string;
    book: Book;
    user?: {
        id: number;
        name: string;
        email?: string;
        student_id?: string | null;
        course_program?: string | null;
        year_level?: string | null;
    };
    borrowed_at: string | null;
    due_at: string | null;
    returned_at: string | null;
    status: 'active' | 'overdue' | 'returned';
    fine?: number;
    days_remaining?: number | null;
};

export type CirculationTrendDay = {
    day: string;
    date: string;
    checkouts: number;
    returns: number;
};

export type AdminDashboardStats = {
    totalBorrowers: number;
    totalOverdue: number;
    totalReturned: number;
    totalActive: number;
};

export type DemographicSlice = {
    label: string;
    count: number;
    percent: number;
    color?: string;
};

export type UserDemographics = {
    roles: DemographicSlice[];
    departments: DemographicSlice[];
    totalUsers: number;
    activeUsers: number;
};

export type LoanHealthData = {
    totalLoans: number;
    returned: number;
    active: number;
    overdue: number;
    onTimeRate: number;
    totalFines: number;
};

export type InventoryUtilization = {
    totalTitles: number;
    totalCopies: number;
    availableCopies: number;
    borrowedCopies: number;
    outOfStockTitles: number;
    utilizationRate: number;
};

export type LibraryPageProps = {
    books: Book[];
    stats: LibraryStats;
    categoryDist: CategoryDist[];
    isAdmin: boolean;
    isSuperAdmin?: boolean;
    search: string;

    // Student-specific properties
    myLoans?: DashboardLoanItem[];
    myOverdueCount?: number;
    myReturnedLoans?: DashboardLoanItem[];
    myTotalFines?: number;
    recommendedBooks?: Book[];

    // Admin-specific properties
    adminStats?: AdminDashboardStats;
    recentActivity?: DashboardLoanItem[];
    urgentOverdue?: DashboardLoanItem[];
    circulationTrends?: CirculationTrendDay[];
    userDemographics?: UserDemographics;
    loanHealth?: LoanHealthData;
    inventoryUtilization?: InventoryUtilization;
};

export type DashboardPageProps = LibraryPageProps;

