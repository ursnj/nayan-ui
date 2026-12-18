import { Gather } from '@relay-chat/shared';
import { NPlatformView, NSafeAreaProvider, NTheme } from 'nayan-ui/components';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './chat.css';

const endpoint = import.meta.env.VITE_CHAT_SERVER_URL || window.location.protocol + '//' + window.location.hostname + ':4318';

function WebApp() {
  const [width, setWidth] = useState(() => document.documentElement.clientWidth);
  useEffect(() => {
    const viewport = window.visualViewport;
    const resize = () => {
      const root = document.documentElement;
      setWidth(root.clientWidth);
      if (viewport?.scale === 1) root.style.setProperty('--gather-viewport-height', viewport.height + 'px');
      else root.style.removeProperty('--gather-viewport-height');
    };
    resize();
    window.addEventListener('resize', resize);
    viewport?.addEventListener('resize', resize);
    return () => {
      window.removeEventListener('resize', resize);
      viewport?.removeEventListener('resize', resize);
      document.documentElement.style.removeProperty('--gather-viewport-height');
    };
  }, []);
  return (
    <NTheme
      defaultTheme="light"
      surface={false}
      colors={{
        background: '#F6F3EF',
        foreground: '#241C30',
        surface: '#FFFEFC',
        'field-background': '#F6F3EF',
        'field-border': '#C8BBD0',
        'field-foreground': '#241C30',
        'field-placeholder': '#6D6176',
        accent: '#6244A6',
        'accent-foreground': '#FFFFFF',
        border: '#E8E1EA'
      }}
    >
      <NSafeAreaProvider>
        <NPlatformView style={{ flex: 1, minHeight: 0 }}>
          <Gather endpoint={endpoint} viewportWidth={width} />
        </NPlatformView>
      </NSafeAreaProvider>
    </NTheme>
  );
}

createRoot(document.getElementById('root')!).render(<WebApp />);
