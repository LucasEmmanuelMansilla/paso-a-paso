import React from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { BlockingPermissionsModal } from './src/components/BlockingPermissionsModal';
import { RootNavigator } from './src/navigation/RootNavigator';
import { useTheme } from './src/theme';

function App() {
  const { c, dark } = useTheme();
  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: c.bg }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <StatusBar barStyle={dark ? 'light-content' : 'dark-content'} />
        <RootNavigator />
        <BlockingPermissionsModal />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
