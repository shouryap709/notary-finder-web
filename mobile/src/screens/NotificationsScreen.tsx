import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { useNotif } from '../NotifContext';
import { fetchNotifications, markNotifRead, markAllNotifRead, Notification } from '../lib/supabase';

function ago(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m ago`;
  const h = Math.floor(mins / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

// Resolve a stored link_target like "job/abc" into a navigation action.
function routeFor(link?: string | null): [string, any] | null {
  if (!link) return null;
  const m = link.match(/job\/([^/]+)/);
  if (m) return ['JobDetail', { jobId: m[1] }];
  return null;
}

export default function NotificationsScreen() {
  const { colors, radius } = useTheme();
  const nav = useNavigation<any>();
  const { refresh } = useNotif();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [items, setItems] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setItems(await fetchNotifications()); } catch {} finally { setLoading(false); setRefreshing(false); refresh(); }
  }, [refresh]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  async function open(n: Notification) {
    if (!n.is_read) { await markNotifRead(n.id); }
    refresh();
    const r = routeFor(n.link_target);
    if (r) nav.navigate(r[0], r[1]);
    else load();
  }

  async function readAll() { await markAllNotifRead(); load(); }

  if (loading) {
    return <SafeAreaView style={[styles.safe, styles.center]} edges={['bottom']}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <TouchableOpacity style={styles.readAll} onPress={readAll}><Text style={styles.readAllText}>Mark all read</Text></TouchableOpacity>
      <FlatList
        data={items}
        keyExtractor={i => i.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} colors={[colors.text]} />}
        ListEmptyComponent={<Text style={styles.empty}>No notifications.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.row} activeOpacity={0.8} onPress={() => open(item)}>
            {!item.is_read && <View style={styles.dot} />}
            <View style={{ flex: 1, marginLeft: item.is_read ? 16 : 0 }}>
              <Text style={[styles.title, !item.is_read && styles.bold]}>{item.title}</Text>
              {!!item.body && <Text style={styles.body} numberOfLines={2}>{item.body}</Text>}
              <Text style={styles.time}>{ago(item.created_at)}</Text>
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
  readAll: { alignSelf: 'flex-end', paddingHorizontal: 18, paddingVertical: 10 },
  readAllText: { fontSize: 12, color: colors.accent, fontWeight: '600', fontFamily: FONT },
  list: { paddingHorizontal: 18, paddingBottom: 18 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 60, fontFamily: FONT },
  row: { flexDirection: 'row', alignItems: 'flex-start', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#2f6fed', marginTop: 5, marginRight: 8 },
  title: { fontSize: 13, color: colors.text, fontFamily: FONT },
  bold: { fontWeight: '700' },
  body: { fontSize: 12, color: colors.muted, marginTop: 3, fontFamily: FONT },
  time: { fontSize: 10, color: colors.muted, marginTop: 4, fontFamily: FONT },
});
