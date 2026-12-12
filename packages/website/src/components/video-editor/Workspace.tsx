"use client";

import { NView } from 'nayan-ui/components';
import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';

const VideoEditor = dynamic(() => import('./App'), {
  ssr: false,
  loading: () => (
    <NView tag="div" className="flex h-screen items-center justify-center bg-background text-foreground">
      Loading editor…
    </NView>
  )
});

export default function Workspace({ topics }: { topics: ReactNode }) {
  return <VideoEditor topics={topics} />;
}
