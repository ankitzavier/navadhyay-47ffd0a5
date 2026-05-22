import { useLibrary } from '@/hooks/useLibrary';
import AdminLayout from '@/components/AdminLayout';
import { StatsSkeleton } from '@/components/ListSkeleton';
import LibraryDashboard from './dashboards/LibraryDashboard';
import PGDashboard from './dashboards/PGDashboard';
import CoachingDashboard from './dashboards/CoachingDashboard';

const Dashboard = () => {
  const { data: library, isLoading } = useLibrary();

  if (isLoading) {
    return (
      <AdminLayout title="Dashboard">
        <div className="max-w-6xl mx-auto px-4 py-6">
          <StatsSkeleton />
        </div>
      </AdminLayout>
    );
  }

  const t = (library?.business_type || 'library').toLowerCase();
  if (t === 'pg' || t === 'hostel') return <PGDashboard library={library} />;
  if (t === 'coaching' || t === 'school') return <CoachingDashboard library={library} />;
  return <LibraryDashboard library={library} />;
};

export default Dashboard;
