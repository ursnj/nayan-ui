import ImageColorPickerPage from '@/components/tools/image-tools/ImageColorPickerPage';
import JsonLd from '@/components/helpers/JsonLd';
import { SITE_URL, buildBreadcrumbSchema } from '@/services/seo';
import { buildToolArticleSchema, buildToolPageMetadata } from '@/services/tool-seo';

export const metadata = buildToolPageMetadata({
  title: 'Image Color Picker',
  description: 'Learn how to sample image colours and build palettes from representative pixels.',
  path: '/tools/image-color-picker',
  keywords:
    'image color picker, color picker from image, extract colors from image, dominant color palette, image palette generator, eyedropper tool, hex color picker, rgb color picker, free color picker, nayan ui tools'
});

const schemas = [
  buildBreadcrumbSchema([
    { name: 'Home', url: SITE_URL },
    { name: 'Developer Tools', url: `${SITE_URL}/tools` },
    { name: 'Image Color Picker', url: `${SITE_URL}/tools/image-color-picker` }
  ]),
  buildToolArticleSchema({
    title: 'Image Color Picker',
    description: 'Learn how to sample image colours and build palettes from representative pixels.',
    url: `${SITE_URL}/tools/image-color-picker`,
    keywords: 'image color picker, color extractor, dominant palette, hex rgb hsl'
  })
];

export default function ImageColorPickerRoute() {
  return (
    <>
      <JsonLd data={schemas} />
      <ImageColorPickerPage />
    </>
  );
}
