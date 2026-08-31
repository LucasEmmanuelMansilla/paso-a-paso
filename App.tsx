import React from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { initialWindowMetrics, SafeAreaProvider } from 'react-native-safe-area-context';
import { BlockingPermissionsModal } from './src/components/BlockingPermissionsModal';
import { RootNavigator } from './src/navigation/RootNavigator';

function App() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <StatusBar barStyle="light-content" />
        <RootNavigator />
        <BlockingPermissionsModal />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
