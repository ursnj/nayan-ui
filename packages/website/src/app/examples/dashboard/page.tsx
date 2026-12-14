import Dashboard from '@/components/examples/dashboard/Dashboard';
import { buildPageMetadata } from '@/services/seo';

export const metadata = buildPageMetadata({
  title: 'Interactive Dashboard Example',
  description: 'Try themed charts, widgets, tables, forms and UI controls in this interactive Nayan UI dashboard.',
  path: '/examples/dashboard'
});

export default function DashboardPage() {
  return <Dashboard />;
}
