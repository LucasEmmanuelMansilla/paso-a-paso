jest.mock('react-native-get-random-values', () => {});
jest.mock('react-native-config', () => ({
  __esModule: true,
  default: {
    SERVER_URL: 'http://localhost:3000',
  },
}));
jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('react-native-reanimated', () => require('react-native-reanimated/mock'));
jest.mock('react-native-safe-area-context', () => {
  const inset = { top: 0, right: 0, bottom: 0, left: 0 };
  return {
    SafeAreaProvider: ({ children }) => children,
    useSafeAreaInsets: () => inset,
  };
});
jest.mock('react-native-screens', () => ({
  enableScreens: () => undefined,
}));
jest.mock('react-native-mmkv', () => ({
  MMKV: class {
    getString() {
      return undefined;
    }
    set() {}
    delete() {}
  },
}));
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: async () => undefined,
    displayNotification: async () => undefined,
  },
  AndroidImportance: { DEFAULT: 3 },
}));
