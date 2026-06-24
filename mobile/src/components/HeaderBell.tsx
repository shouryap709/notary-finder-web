import React from 'react';
import { Text, View, TouchableOpacity, StyleSheet } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useNotif } from '../NotifContext';
import { useTheme } from '../ThemeContext';

export default function HeaderBell() {
  const nav = useNavigation<any>();
  const { count } = useNotif();
  const { colors } = useTheme();
  return (
    <TouchableOpacity style={styles.wrap} onPress={() => nav.navigate('Notifications')} activeOpacity={0.7}>
      <Text style={[styles.bell, { color: colors.text }]}>🔔</Text>
      {count > 0 && (
        <View style={styles.badge}><Text style={styles.badgeText}>{count > 9 ? '9+' : count}</Text></View>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: 12, paddingVertical: 4 },
  bell: { fontSize: 18 },
  badge: { position: 'absolute', top: 0, right: 6, minWidth: 16, height: 16, borderRadius: 8, backgroundColor: '#2f6fed', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 9, fontWeight: '700' },
});
