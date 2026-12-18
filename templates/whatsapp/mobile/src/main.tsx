import { Gather } from '@relay-chat/shared';
import { registerRootComponent } from 'expo';
import { NPage, NTheme, NSafeAreaProvider } from 'nayan-ui/components';
import { Platform, useWindowDimensions } from 'react-native';

const endpoint = process.env.EXPO_PUBLIC_CHAT_SERVER_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4318' : 'http://127.0.0.1:4318');

function App() {
  const { width } = useWindowDimensions();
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
        <NPage fillViewport safeArea={false} keyboard="toolbar" viewportStyle={{ flex: 1 }} style={{ flex: 1 }}>
          <Gather endpoint={endpoint} native viewportWidth={width} />
        </NPage>
      </NSafeAreaProvider>
    </NTheme>
  );
}

registerRootComponent(App);
