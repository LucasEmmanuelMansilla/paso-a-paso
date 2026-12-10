import React, { useEffect, useRef, useState } from 'react';
import { AppState, StyleSheet } from 'react-native';
import {
  NavigationContainer,
  DarkTheme,
  DefaultTheme,
  useNavigationContainerRef,
} from '@react-navigation/native';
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
import { PauseHistoryScreen } from '../screens/PauseHistoryScreen';
import { AgentPrivacyScreen } from '../screens/AgentPrivacyScreen';
import { UsageDataScreen } from '../screens/UsageDataScreen';
import { SetupAppsScreen } from '../screens/setup/SetupAppsScreen';
import { SetupConversionScreen } from '../screens/setup/SetupConversionScreen';
import { SetupScheduleScreen } from '../screens/setup/SetupScheduleScreen';
import { SetupWelcomeScreen } from '../screens/setup/SetupWelcomeScreen';
import type { PauseOrigin } from '../domain/models';
import type { SetupStep } from '../domain/setupGate';
import { useSetupGate } from '../hooks/useSetupGate';
import {
  createScreenTracker,
  onAppForeground,
  trackSetupStep,
} from '../application/analytics';
import { fonts, useTheme } from '../theme';
import { t } from '../i18n';
import { TabIcon } from './TabIcons';

export type RootStackParamList = {
  Tabs: undefined;
  AppPicker: undefined;
  Schedule: undefined;
  Conversion: undefined;
  /** `activate`: se llegó desde «Activar»; al encenderse el bloqueo, se vuelve. */
  Permissions: { activate?: boolean } | undefined;
  Legal: undefined;
  Privacy: undefined;
  Terms: undefined;
  Paywall: undefined;
  PauseChat: { origin: PauseOrigin };
  PauseHistory: undefined;
  AgentPrivacy: undefined;
  UsageData: undefined;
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
          <TabIcon
            name={route.name}
            color={color}
            size={size}
            focused={focused}
          />
        ),
      })}
    >
      <Tabs.Screen
        name="Hoy"
        component={HomeScreen}
        options={{ title: t('tabs.home') }}
      />
      <Tabs.Screen
        name="Bloqueo"
        component={BlockScreen}
        options={{ title: t('tabs.block') }}
      />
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

function SetupFlow({ step }: { step: SetupStep }) {
  if (step === 'apps') {
    return <SetupAppsScreen />;
  }
  if (step === 'schedule') {
    return <SetupScheduleScreen />;
  }
  if (step === 'conversion') {
    return <SetupConversionScreen />;
  }
  return <SetupWelcomeScreen />;
}

export function RootNavigator() {
  const gate = useSetupGate();
  const { c, dark } = useTheme();
  const navigationRef = useNavigationContainerRef<RootStackParamList>();
  const [trackRoute] = useState(createScreenTracker);
  const onRouteChange = () => trackRoute(navigationRef.getCurrentRoute()?.name);

  // Los pasos de la configuración no son rutas: se registran al cambiar (analitica-uso RF-02).
  const previousStep = useRef<SetupStep | null | undefined>(undefined);
  const step = gate.ready ? null : gate.step ?? 'welcome';
  useEffect(() => {
    trackSetupStep(previousStep.current, step);
    previousStep.current = step;
  }, [step]);

  // Al volver a primer plano, la analítica sabe si está al frente la app o el bloqueo (RF-10).
  useEffect(() => {
    onAppForeground().catch(() => undefined);
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') {
        onAppForeground().catch(() => undefined);
      }
    });
    return () => sub.remove();
  }, []);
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
    <NavigationContainer
      ref={navigationRef}
      theme={navTheme}
      onReady={onRouteChange}
      onStateChange={onRouteChange}
    >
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
          }}
        >
          <Stack.Screen
            name="Tabs"
            component={MainTabs}
            options={{ headerShown: false }}
          />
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
            name="PauseHistory"
            component={PauseHistoryScreen}
            options={{ title: t('pauseHistory.title') }}
          />
          <Stack.Screen
            name="AgentPrivacy"
            component={AgentPrivacyScreen}
            options={{ title: t('agentPrivacy.title') }}
          />
          <Stack.Screen
            name="UsageData"
            component={UsageDataScreen}
            options={{ title: t('usageData.title') }}
          />
        </Stack.Navigator>
      ) : (
        <SetupFlow step={gate.step ?? 'welcome'} />
      )}
    </NavigationContainer>
  );
}
