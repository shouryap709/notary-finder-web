/**
 * NotaryFinder mobile app — navigation root.
 * @format
 */
import React, { useEffect, useState } from 'react';
import { StatusBar } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { loadHapticsPref } from './src/lib/haptics';
import Splash from './src/components/Splash';
import OfflineBanner from './src/components/OfflineBanner';
import UpdateGate from './src/components/UpdateGate';
import Onboarding from './src/screens/Onboarding';
import { wrapSentry } from './src/lib/sentry';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import { ThemeProvider, useTheme } from './src/ThemeContext';
import { RoleProvider } from './src/RoleContext';
import { NotifProvider } from './src/NotifContext';
import MainTabs from './src/navigation/MainTabs';
import { linking } from './src/navigation/linking';
import { navigationRef } from './src/navigation/navRef';
import NotificationsScreen from './src/screens/NotificationsScreen';
import AuthScreen from './src/screens/AuthScreen';
import ServicesChecklistScreen from './src/screens/ServicesChecklistScreen';
import JobDetailScreen from './src/screens/JobDetailScreen';
import BidPlacementScreen from './src/screens/BidPlacementScreen';
import ProfileScreen from './src/screens/ProfileScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SignatureScreen from './src/screens/SignatureScreen';
import FeedbackScreen from './src/screens/FeedbackScreen';
import PostJobScreen from './src/screens/customer/PostJobScreen';
import EarningsScreen from './src/screens/EarningsScreen';
import ChatScreen from './src/screens/ChatScreen';

export type RootStackParamList = {
  Auth: undefined;
  ServicesChecklist: undefined;
  Main: undefined;
  JobDetail: { jobId: string };
  BidPlacement: { jobId: string };
  Profile: undefined;
  Settings: undefined;
  Signature: { jobId: string };
  Feedback: undefined;
  PostJob: undefined;
  Earnings: undefined;
  Chat: { jobId: string; otherId: string | null; otherName: string };
  Notifications: undefined;
};

const Stack = createNativeStackNavigator<RootStackParamList>();

function Navigation(): React.JSX.Element {
  const { mode, colors } = useTheme();
  const navTheme = mode === 'dark'
    ? { ...DarkTheme, colors: { ...DarkTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, border: colors.line, primary: colors.text } }
    : { ...DefaultTheme, colors: { ...DefaultTheme.colors, background: colors.bg, card: colors.bg, text: colors.text, border: colors.line, primary: colors.text } };
  return (
    <>
      <StatusBar barStyle={mode === 'dark' ? 'light-content' : 'dark-content'} backgroundColor={colors.bg} />
      <NavigationContainer ref={navigationRef} theme={navTheme} linking={linking}>
        <Stack.Navigator
          initialRouteName="Auth"
          screenOptions={{
            headerStyle: { backgroundColor: colors.bg },
            headerTitleStyle: { fontWeight: '600' },
            headerTintColor: colors.text,
            headerShadowVisible: false,
            contentStyle: { backgroundColor: colors.bg },
          }}>
          <Stack.Screen name="Auth" component={AuthScreen} options={{ headerShown: false }} />
          <Stack.Screen name="ServicesChecklist" component={ServicesChecklistScreen} options={{ title: 'Your services' }} />
          <Stack.Screen name="Main" component={MainTabs} options={{ headerShown: false }} />
          <Stack.Screen name="JobDetail" component={JobDetailScreen} options={{ title: 'Job details' }} />
          <Stack.Screen name="BidPlacement" component={BidPlacementScreen} options={{ title: 'Place a bid' }} />
          <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
          <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
          <Stack.Screen name="Signature" component={SignatureScreen} options={{ title: 'Signature' }} />
          <Stack.Screen name="Feedback" component={FeedbackScreen} options={{ title: 'Send feedback' }} />
          <Stack.Screen name="PostJob" component={PostJobScreen} options={{ title: 'Post a job' }} />
          <Stack.Screen name="Earnings" component={EarningsScreen} options={{ title: 'Earnings' }} />
          <Stack.Screen name="Chat" component={ChatScreen} options={{ title: 'Chat' }} />
          <Stack.Screen name="Notifications" component={NotificationsScreen} options={{ title: 'Notifications' }} />
        </Stack.Navigator>
      </NavigationContainer>
    </>
  );
}

function App(): React.JSX.Element {
  const [booting, setBooting] = useState(true);
  const [showTour, setShowTour] = useState(false);

  useEffect(() => {
    loadHapticsPref();
    // Hide the native splash (no-op if the module isn't linked yet).
    try {
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      require('react-native-splash-screen').default?.hide?.();
    } catch {}
    // Show the first-launch onboarding tour if it hasn't been seen.
    AsyncStorage.getItem('tourSeen').then(v => { if (v !== '1') setShowTour(true); });
    // Dismiss the JS splash once the bundle has loaded the first frame.
    const t = setTimeout(() => setBooting(false), 350);
    return () => clearTimeout(t);
  }, []);

  function finishTour() {
    AsyncStorage.setItem('tourSeen', '1').catch(() => {});
    setShowTour(false);
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RoleProvider>
          <NotifProvider>
            <Navigation />
            <OfflineBanner />
            <UpdateGate />
            {showTour && <Onboarding onDone={finishTour} />}
            {booting && <Splash />}
          </NotifProvider>
        </RoleProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  );
}

export default wrapSentry(App);
