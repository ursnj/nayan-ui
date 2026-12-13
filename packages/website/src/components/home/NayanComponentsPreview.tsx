'use client';

import LiveExample from '@/components/helpers/LiveExample';
import { componentPreview } from '@/components/ui/ComponentExamples';

function example(title: string, slug: string) {
  return { title, ...componentPreview(slug)! };
}

const examples = [
  example('Buttons', 'button'),
  example('Forms', 'input'),
  example('Feedback', 'loading'),
  example('Elements', 'badge')
] as const;

export default function NayanComponentsPreview() {
  return <LiveExample examples={examples} previewPath="/" />;
}
