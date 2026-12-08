import AdminDashboard from '@/pages/dashboard/admin-dashboard';
import StudentDashboard from '@/pages/dashboard/student-dashboard';
import type { DashboardPageProps } from '@/types';

export default function Dashboard(props: DashboardPageProps) {
    if (props.isAdmin) {
        return <AdminDashboard {...props} />;
    }

    return <StudentDashboard {...props} />;
}
