/* eslint-env jest */
jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('react-native-reanimated', () =>
  require('react-native-reanimated/mock'),
);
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
jest.mock('@react-native-firebase/analytics', () => {
  const instance = {
    logEvent: jest.fn(async () => undefined),
    logScreenView: jest.fn(async () => undefined),
    setAnalyticsCollectionEnabled: jest.fn(async () => undefined),
    resetAnalyticsData: jest.fn(async () => undefined),
    setUserProperty: jest.fn(async () => undefined),
  };
  return {
    __esModule: true,
    getAnalytics: () => instance,
    logEvent: (analytics, ...args) => analytics.logEvent(...args),
    logScreenView: (analytics, ...args) => analytics.logScreenView(...args),
    setAnalyticsCollectionEnabled: (analytics, ...args) =>
      analytics.setAnalyticsCollectionEnabled(...args),
    resetAnalyticsData: analytics => analytics.resetAnalyticsData(),
    setUserProperty: (analytics, ...args) => analytics.setUserProperty(...args),
  };
});
jest.mock('@notifee/react-native', () => ({
  __esModule: true,
  default: {
    createChannel: async () => undefined,
    displayNotification: async () => undefined,
  },
  AndroidImportance: { DEFAULT: 3 },
}));
