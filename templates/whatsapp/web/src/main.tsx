import { Gather } from '@relay-chat/shared';
import { NPage, NSafeAreaProvider, NTheme } from 'nayan-ui/components';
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
  return <NTheme defaultTheme="light" surface={false}><NSafeAreaProvider><NPage fillViewport safeArea={false} keyboard="toolbar" viewportStyle={{ flex: 1 }} style={{ flex: 1 }}><Gather endpoint={endpoint} wide={wide} /></NPage></NSafeAreaProvider></NTheme>;
}

createRoot(document.getElementById('root')!).render(<WebApp />);
