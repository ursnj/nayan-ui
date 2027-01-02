import HappyNewYear from '@/components/examples/happy-new-year/HappyNewYear';
import JsonLd from '@/components/helpers/JsonLd';
import Sidebar from '@/components/helpers/Sidebar';
import { SITE_URL, buildBreadcrumbSchema, buildPageMetadata } from '@/services/seo';

const page = {
  title: 'Happy New Year 2027',
  description: 'Ring in 2027 with a colorful 3D fireworks show. Drag to orbit the scene and tap the sky to launch your own fireworks.',
  path: '/examples/happy-new-year-2027',
  ogType: 'website'
};

export const metadata = buildPageMetadata(page);

export default function HappyNewYearPage() {
  return (
    <Sidebar title={page.title}>
      <JsonLd data={buildBreadcrumbSchema([
        { name: 'Home', url: SITE_URL },
        { name: 'Live Examples', url: `${SITE_URL}/examples` },
        { name: page.title, url: SITE_URL + page.path }
      ])} />
      <HappyNewYear />
    </Sidebar>
  );
}
