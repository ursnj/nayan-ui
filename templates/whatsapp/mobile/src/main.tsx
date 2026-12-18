import { Gather, gatherTheme } from '@relay-chat/shared';
import { registerRootComponent } from 'expo';
import { NKeyboard, NPlatformView, NTheme, NSafeAreaProvider } from 'nayan-ui/components';
import { Platform, useWindowDimensions } from 'react-native';

const endpoint = process.env.EXPO_PUBLIC_CHAT_SERVER_URL ?? (Platform.OS === 'android' ? 'http://10.0.2.2:4318' : 'http://127.0.0.1:4318');

function App() {
  const { width } = useWindowDimensions();
  return (
    <NTheme defaultTheme="light" surface={false} colors={gatherTheme}>
      <NSafeAreaProvider>
        <NKeyboard toolbar>
          <NPlatformView>
            <Gather endpoint={endpoint} native viewportWidth={width} />
          </NPlatformView>
        </NKeyboard>
      </NSafeAreaProvider>
    </NTheme>
  );
}

registerRootComponent(App);
