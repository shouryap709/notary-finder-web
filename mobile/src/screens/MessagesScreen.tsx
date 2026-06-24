import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { fetchThreads, Thread } from '../lib/supabase';

function ago(iso: string | null) {
  if (!iso) return '';
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

export default function MessagesScreen() {
  const { colors, radius } = useTheme();
  const nav = useNavigation<any>();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setThreads(await fetchThreads()); } catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading) {
    return <SafeAreaView style={[styles.safe, styles.center]} edges={['bottom']}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <FlatList
        data={threads}
        keyExtractor={i => i.jobId}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} colors={[colors.text]} />}
        ListEmptyComponent={<Text style={styles.empty}>No conversations yet.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} activeOpacity={0.8}
            onPress={() => nav.navigate('Chat', { jobId: item.jobId, otherId: item.otherId, otherName: item.otherName })}>
            <View style={styles.avatar}><Text style={styles.avatarText}>{item.otherName.split(' ').map(s => s[0]).slice(0, 2).join('')}</Text></View>
            <View style={{ flex: 1 }}>
              <Text style={[styles.name, item.unread > 0 && styles.bold]} numberOfLines={1}>{item.otherName}</Text>
              <Text style={[styles.preview, item.unread > 0 && styles.bold]} numberOfLines={1}>{item.last}</Text>
            </View>
            <View style={styles.rightCol}>
              <Text style={styles.time}>{ago(item.lastAt)}</Text>
              {item.unread > 0 && <View style={styles.badge}><Text style={styles.badgeText}>{item.unread}</Text></View>}
            </View>
          </TouchableOpacity>
        )}
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  list: { padding: 14 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 60, fontFamily: FONT },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  avatar: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 13, fontWeight: '700', color: colors.text, fontFamily: FONT },
  name: { fontSize: 14, color: colors.text, fontFamily: FONT },
  preview: { fontSize: 12, color: colors.muted, marginTop: 2, fontFamily: FONT },
  bold: { fontWeight: '700', color: colors.text },
  rightCol: { alignItems: 'flex-end', gap: 4 },
  time: { fontSize: 10, color: colors.muted, fontFamily: FONT },
  badge: { minWidth: 18, height: 18, borderRadius: 9, backgroundColor: '#2f6fed', alignItems: 'center', justifyContent: 'center', paddingHorizontal: 5 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '700', fontFamily: FONT },
});
