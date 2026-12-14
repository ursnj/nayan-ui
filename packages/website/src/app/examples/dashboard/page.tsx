import Dashboard from '@/components/examples/dashboard/Dashboard';
import { buildPageMetadata } from '@/services/seo';

export const metadata = buildPageMetadata({
  title: 'Interactive Dashboard Example',
  description: 'Manage projects, track milestones and adjust a workspace budget in this interactive Nayan UI dashboard.',
  path: '/examples/dashboard'
});

export default function DashboardPage() {
  return <Dashboard />;
}
