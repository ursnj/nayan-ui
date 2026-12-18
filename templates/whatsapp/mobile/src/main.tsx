import { Gather } from '@relay-chat/shared';
import { registerRootComponent } from 'expo';
import { NPage, NTheme, NSafeAreaProvider } from 'nayan-ui/components';
import { Platform } from 'react-native';

const endpoint = process.env.EXPO_PUBLIC_CHAT_SERVER_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4318' : 'http://127.0.0.1:4318');

function App() {
  return <NTheme defaultTheme="light" surface={false}><NSafeAreaProvider><NPage fillViewport safeArea={false} keyboard="toolbar" viewportStyle={{ flex: 1 }} style={{ flex: 1 }}><Gather endpoint={endpoint} native /></NPage></NSafeAreaProvider></NTheme>;
}

registerRootComponent(App);
