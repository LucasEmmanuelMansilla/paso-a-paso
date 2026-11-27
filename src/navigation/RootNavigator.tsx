import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { NavigationContainer, DarkTheme, DefaultTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../screens/HomeScreen';
import { BlockScreen } from '../screens/BlockScreen';
import { AppPickerScreen } from '../screens/AppPickerScreen';
import { ActivityScreen } from '../screens/ActivityScreen';
import { ScheduleScreen } from '../screens/ScheduleScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { ConversionScreen } from '../screens/ConversionScreen';
import { PermissionsScreen } from '../screens/PermissionsScreen';
import { LegalScreen } from '../screens/LegalScreen';
import { PrivacyScreen } from '../screens/PrivacyScreen';
import { TermsScreen } from '../screens/TermsScreen';
import { PaywallScreen } from '../screens/PaywallScreen';
import { PauseChatScreen } from '../screens/PauseChatScreen';
import { PauseConsentScreen } from '../screens/PauseConsentScreen';
import { PauseHistoryScreen } from '../screens/PauseHistoryScreen';
import { AgentPrivacyScreen } from '../screens/AgentPrivacyScreen';
import { SetupAppsScreen } from '../screens/setup/SetupAppsScreen';
import { SetupAccessibilityScreen } from '../screens/setup/SetupAccessibilityScreen';
import { SetupConversionScreen } from '../screens/setup/SetupConversionScreen';
import { SetupPermissionsScreen } from '../screens/setup/SetupPermissionsScreen';
import { SetupScheduleScreen } from '../screens/setup/SetupScheduleScreen';
import { SetupWelcomeScreen } from '../screens/setup/SetupWelcomeScreen';
import { Muted, Screen } from '../components/ui';
import type { PauseOrigin } from '../domain/models';
import type { SetupStep } from '../domain/setupGate';
import { useSetupGate } from '../hooks/useSetupGate';
import { fonts, useTheme } from '../theme';
import { t } from '../i18n';
import { TabIcon } from './TabIcons';

export type RootStackParamList = {
  Tabs: undefined;
  AppPicker: undefined;
  Schedule: undefined;
  Conversion: undefined;
  Permissions: undefined;
  Legal: undefined;
  Privacy: undefined;
  Terms: undefined;
  Paywall: undefined;
  PauseChat: { origin: PauseOrigin };
  PauseConsent: { origin: PauseOrigin };
  PauseHistory: undefined;
  AgentPrivacy: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator();

function MainTabs() {
  const { c } = useTheme();
  return (
    <Tabs.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: c.ink,
        tabBarInactiveTintColor: c.muted,
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          backgroundColor: c.bar,
          borderTopColor: c.line,
          borderTopWidth: StyleSheet.hairlineWidth,
          elevation: 0,
        },
        tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: 12 },
        tabBarIcon: ({ color, size, focused }) => (
          <TabIcon name={route.name} color={color} size={size} focused={focused} />
        ),
      })}>
      <Tabs.Screen name="Hoy" component={HomeScreen} options={{ title: t('tabs.home') }} />
      <Tabs.Screen name="Bloqueo" component={BlockScreen} options={{ title: t('tabs.block') }} />
      <Tabs.Screen
        name="Actividad"
        component={ActivityScreen}
        options={{ title: t('tabs.activity') }}
      />
      <Tabs.Screen
        name="Ajustes"
        component={SettingsScreen}
        options={{ title: t('tabs.settings') }}
      />
    </Tabs.Navigator>
  );
}

function SetupLoadingScreen() {
  const { c } = useTheme();
  return (
    <Screen>
      <View style={styles.loading}>
        <ActivityIndicator color={c.ink} />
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
  const gate = useSetupGate();
  const { c, dark } = useTheme();
  const base = dark ? DarkTheme : DefaultTheme;
  const navTheme = {
    ...base,
    dark,
    colors: {
      ...base.colors,
      background: c.bg,
      card: c.bg,
      text: c.ink,
      border: c.line,
      primary: c.ink,
      notification: c.accent,
    },
  };

  return (
    <NavigationContainer theme={navTheme}>
      {gate.ready ? (
        <Stack.Navigator
          screenOptions={{
            contentStyle: { backgroundColor: c.bg },
            headerStyle: { backgroundColor: c.bg },
            headerTintColor: c.ink,
            headerTitleStyle: { fontFamily: fonts.condensed, fontSize: 20 },
            headerShadowVisible: false,
            headerBackButtonDisplayMode: 'minimal',
            statusBarStyle: dark ? 'light' : 'dark',
          }}>
          <Stack.Screen name="Tabs" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen
            name="AppPicker"
            component={AppPickerScreen}
            options={{ title: t('picker.header') }}
          />
          <Stack.Screen
            name="Schedule"
            component={ScheduleScreen}
            options={{ title: t('schedule.title') }}
          />
          <Stack.Screen
            name="Conversion"
            component={ConversionScreen}
            options={{ title: t('settings.conversion') }}
          />
          <Stack.Screen
            name="Permissions"
            component={PermissionsScreen}
            options={{ title: t('settings.permissions') }}
          />
          <Stack.Screen
            name="Legal"
            component={LegalScreen}
            options={{ title: t('settings.legal') }}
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
          <Stack.Screen
            name="PauseChat"
            component={PauseChatScreen}
            options={{ title: t('pauseChat.title'), presentation: 'modal' }}
          />
          <Stack.Screen
            name="PauseConsent"
            component={PauseConsentScreen}
            options={{ title: t('pauseChat.title'), presentation: 'modal' }}
          />
          <Stack.Screen
            name="PauseHistory"
            component={PauseHistoryScreen}
            options={{ title: t('pauseHistory.title') }}
          />
          <Stack.Screen
            name="AgentPrivacy"
            component={AgentPrivacyScreen}
            options={{ title: t('agentPrivacy.title') }}
          />
        </Stack.Navigator>
      ) : (
        <SetupFlow step={gate.step ?? 'welcome'} />
      )}
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
});
