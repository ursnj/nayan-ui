import { Gather } from '@relay-chat/shared';
import { NPlatformView, NSafeAreaProvider, NTheme } from 'nayan-ui/components';
import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './chat.css';

const endpoint = import.meta.env.VITE_CHAT_SERVER_URL || window.location.protocol + '//' + window.location.hostname + ':4318';

function WebApp() {
  const [wide, setWide] = useState(() => window.matchMedia('(min-width: 1000px)').matches);
  useEffect(() => {
    const media = window.matchMedia('(min-width: 1000px)');
    const change = () => setWide(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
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
          <Gather endpoint={endpoint} wide={wide} />
        </NPlatformView>
      </NSafeAreaProvider>
    </NTheme>
  );
}

createRoot(document.getElementById('root')!).render(<WebApp />);
