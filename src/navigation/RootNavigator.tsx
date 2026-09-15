import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../screens/HomeScreen';
import { AppsScreen } from '../screens/AppsScreen';
import { AppPickerScreen } from '../screens/AppPickerScreen';
import { ActivityScreen } from '../screens/ActivityScreen';
import { ScheduleScreen } from '../screens/ScheduleScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { PrivacyScreen } from '../screens/PrivacyScreen';
import { TermsScreen } from '../screens/TermsScreen';
import { PaywallScreen } from '../screens/PaywallScreen';
import { SetupAppsScreen } from '../screens/setup/SetupAppsScreen';
import { SetupAccessibilityScreen } from '../screens/setup/SetupAccessibilityScreen';
import { SetupConversionScreen } from '../screens/setup/SetupConversionScreen';
import { SetupPermissionsScreen } from '../screens/setup/SetupPermissionsScreen';
import { SetupScheduleScreen } from '../screens/setup/SetupScheduleScreen';
import { SetupWelcomeScreen } from '../screens/setup/SetupWelcomeScreen';
import { Muted, Screen } from '../components/ui';
import type { SetupStep } from '../domain/setupGate';
import { useSetupGate } from '../hooks/useSetupGate';
import { colors } from '../theme';
import { t } from '../i18n';
import { AgentChat } from '../components/AgentChat';
import { AuthScreen } from '../screens/AuthScreen';
import { hydrateAuth } from '../application/auth';
import { useAuthDeepLink } from '../hooks/useAuthDeepLink';
import { useAuthStore } from '../stores/authStore';
import { TabIcon } from './TabIcons';

export type RootStackParamList = {
  Tabs: undefined;
  AppPicker: undefined;
  Privacy: undefined;
  Terms: undefined;
  Paywall: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: colors.bg,
    card: colors.card,
    text: colors.ink,
    border: colors.line,
    primary: colors.accent,
    notification: colors.accent,
  },
};

function MainTabs() {
  return (
    <View style={styles.tabsRoot}>
      <Tabs.Navigator
        screenOptions={({ route }) => ({
          headerShown: false,
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.muted,
          tabBarHideOnKeyboard: true,
          tabBarStyle: {
            backgroundColor: colors.card,
            borderTopColor: colors.line,
          },
          tabBarLabelStyle: { fontWeight: '600' },
          tabBarIcon: ({ color, size }) => (
            <TabIcon name={route.name} color={color} size={size} />
          ),
        })}>
        <Tabs.Screen name="Hoy" component={HomeScreen} options={{ title: t('tabs.home') }} />
        <Tabs.Screen name="Apps" component={AppsScreen} options={{ title: t('tabs.apps') }} />
        <Tabs.Screen
          name="Actividad"
          component={ActivityScreen}
          options={{ title: t('tabs.activity') }}
        />
        <Tabs.Screen
          name="Horarios"
          component={ScheduleScreen}
          options={{ title: t('tabs.schedule') }}
        />
        <Tabs.Screen
          name="Ajustes"
          component={SettingsScreen}
          options={{ title: t('tabs.settings') }}
        />
      </Tabs.Navigator>
      <AgentChat />
    </View>
  );
}

function SetupLoadingScreen() {
  return (
    <Screen>
      <View style={styles.loading}>
        <ActivityIndicator color={colors.accent} />
        <Muted>{t('setup.loading')}</Muted>
      </View>
    </Screen>
  );
}

function SetupFlow({
  step,
}: {
  step: SetupStep;
}) {
  if (step === 'apps') {
    return <SetupAppsScreen />;
  }
  if (step === 'schedule') {
    return <SetupScheduleScreen />;
  }
  if (step === 'conversion') {
    return <SetupConversionScreen />;
  }
  if (step === 'permissions') {
    return <SetupPermissionsScreen />;
  }
  if (step === 'accessibility') {
    return <SetupAccessibilityScreen />;
  }
  if (step === 'loading') {
    return <SetupLoadingScreen />;
  }
  return <SetupWelcomeScreen />;
}

export function RootNavigator() {
  const session = useAuthStore(s => s.session);
  const gate = useSetupGate();
  const [hydrated, setHydrated] = useState(false);
  useAuthDeepLink();

  useEffect(() => {
    let cancelled = false;
    hydrateAuth().finally(() => {
      if (!cancelled) {
        setHydrated(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!hydrated) {
    return <SetupLoadingScreen />;
  }

  if (!session) {
    return <AuthScreen />;
  }

  return (
    <NavigationContainer theme={navTheme}>
      {gate.ready ? (
        <Stack.Navigator
          screenOptions={{
            contentStyle: { backgroundColor: colors.bg },
            headerStyle: { backgroundColor: colors.bg },
            headerTintColor: colors.ink,
            headerShadowVisible: false,
            statusBarStyle: 'light',
          }}>
          <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="AppPicker"
            component={AppPickerScreen}
            options={{ title: t('picker.header') }}
          />
          <Stack.Screen
            name="Privacy"
            component={PrivacyScreen}
            options={{ title: t('privacy.title') }}
          />
          <Stack.Screen
            name="Terms"
            component={TermsScreen}
            options={{ title: t('terms.title') }}
          />
          <Stack.Screen
            name="Paywall"
            component={PaywallScreen}
            options={{ title: t('plus.screenTitle') }}
          />
        </Stack.Navigator>
      ) : (
        <SetupFlow step={gate.step ?? 'welcome'} />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  tabsRoot: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
