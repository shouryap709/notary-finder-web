import React, { useEffect } from 'react';
import { Text } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useTheme } from '../ThemeContext';
import { FONT } from '../theme';
import { useRole } from '../RoleContext';
import HeaderBell from '../components/HeaderBell';
import { setupQuickActions } from '../lib/quickActions';

import DashboardScreen from '../screens/DashboardScreen';
import BidsScreen from '../screens/BidsScreen';
import CalendarScreen from '../screens/CalendarScreen';
import MessagesScreen from '../screens/MessagesScreen';
import ProfileScreen from '../screens/ProfileScreen';
import CustomerHomeScreen from '../screens/customer/CustomerHomeScreen';
import MyJobsScreen from '../screens/customer/MyJobsScreen';

const Tab = createBottomTabNavigator();

// Emoji tab icons keep the bundle light and match the minimal aesthetic.
function icon(glyph: string) {
  return ({ focused, color }: { focused: boolean; color: string }) => (
    <Text style={{ fontSize: 18, opacity: focused ? 1 : 0.5, color }}>{glyph}</Text>
  );
}

export default function MainTabs() {
  const { colors } = useTheme();
  const { role } = useRole();

  // 129: register role-appropriate home-screen quick actions.
  useEffect(() => setupQuickActions(role), [role]);

  const screenOptions = {
    headerStyle: { backgroundColor: colors.bg },
    headerTitleStyle: { fontWeight: '600' as const, fontFamily: FONT },
    headerTintColor: colors.text,
    headerShadowVisible: false,
    headerRight: () => <HeaderBell />,
    tabBarActiveTintColor: colors.text,
    tabBarInactiveTintColor: colors.muted,
    tabBarStyle: { backgroundColor: colors.bg, borderTopColor: colors.line },
    tabBarLabelStyle: { fontSize: 10, fontFamily: FONT },
  };

  if (role === 'customer') {
    return (
      <Tab.Navigator screenOptions={screenOptions}>
        <Tab.Screen name="Home" component={CustomerHomeScreen} options={{ tabBarIcon: icon('🏠'), title: 'Home' }} />
        <Tab.Screen name="MyJobs" component={MyJobsScreen} options={{ tabBarIcon: icon('📋'), title: 'My Jobs' }} />
        <Tab.Screen name="Messages" component={MessagesScreen} options={{ tabBarIcon: icon('💬'), title: 'Messages' }} />
        <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarIcon: icon('👤'), title: 'Profile' }} />
      </Tab.Navigator>
    );
  }

  return (
    <Tab.Navigator screenOptions={screenOptions}>
      <Tab.Screen name="Home" component={DashboardScreen} options={{ tabBarIcon: icon('🏠'), title: 'Open jobs' }} />
      <Tab.Screen name="Bids" component={BidsScreen} options={{ tabBarIcon: icon('📊'), title: 'My Bids' }} />
      <Tab.Screen name="Calendar" component={CalendarScreen} options={{ tabBarIcon: icon('📅'), title: 'Calendar' }} />
      <Tab.Screen name="Messages" component={MessagesScreen} options={{ tabBarIcon: icon('💬'), title: 'Messages' }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ tabBarIcon: icon('👤'), title: 'Profile' }} />
    </Tab.Navigator>
  );
}
