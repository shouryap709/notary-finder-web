import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FONT } from '../../theme';
import { useTheme } from '../../ThemeContext';
import { fetchMyJobs, fetchBidCounts, Job } from '../../lib/supabase';

const ACTIVE = new Set(['open', 'accepted']);

function jobLabel(j: Job) {
  if (j.services && j.services.length) return j.services.join(', ');
  return j.service_type || 'Notary job';
}

export default function MyJobsScreen() {
  const { colors, radius } = useTheme();
  const nav = useNavigation<any>();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [tab, setTab] = useState<'active' | 'past'>('active');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const data = await fetchMyJobs();
      setJobs(data);
      setCounts(await fetchBidCounts(data.map(j => j.id)));
    } catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const visible = useMemo(
    () => jobs.filter(j => tab === 'active' ? ACTIVE.has(j.status || 'open') : !ACTIVE.has(j.status || 'open')),
    [jobs, tab]);

  if (loading) {
    return <SafeAreaView style={[styles.safe, styles.center]} edges={['bottom']}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.tabs}>
        {(['active', 'past'] as const).map(tk => (
          <TouchableOpacity key={tk} style={[styles.tab, tab === tk && styles.tabOn]} onPress={() => setTab(tk)}>
            <Text style={[styles.tabText, tab === tk && styles.tabTextOn]}>{tk === 'active' ? 'Active' : 'Past'}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <FlatList
        data={visible}
        keyExtractor={i => i.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} colors={[colors.text]} />}
        ListEmptyComponent={<Text style={styles.empty}>No {tab} jobs.</Text>}
        renderItem={({ item }) => {
          const when = item.date_time ? new Date(item.date_time).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : 'Flexible';
          const n = counts[item.id] || 0;
          return (
            <TouchableOpacity style={styles.card} activeOpacity={0.85} onPress={() => nav.navigate('JobDetail', { jobId: item.id })}>
              <View style={styles.cardRow}>
                <Text style={styles.title} numberOfLines={1}>{jobLabel(item)}</Text>
                <View style={styles.statusPill}><Text style={styles.statusText}>{item.status}</Text></View>
              </View>
              <Text style={styles.meta}>{when}</Text>
              <Text style={styles.meta}>{n} bid{n === 1 ? '' : 's'}</Text>
            </TouchableOpacity>
          );
        }}
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', paddingHorizontal: 18, paddingTop: 12, gap: 8 },
  tab: { flex: 1, paddingVertical: 9, alignItems: 'center', borderBottomWidth: 2, borderBottomColor: 'transparent' },
  tabOn: { borderBottomColor: colors.text },
  tabText: { fontSize: 13, color: colors.muted, fontFamily: FONT },
  tabTextOn: { color: colors.text, fontWeight: '600' },
  list: { padding: 18 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 60, fontFamily: FONT },
  card: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14, marginBottom: 12, backgroundColor: colors.card },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text, marginRight: 10, fontFamily: FONT },
  statusPill: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 2 },
  statusText: { fontSize: 10, color: colors.muted, textTransform: 'capitalize', fontFamily: FONT },
  meta: { fontSize: 11, color: colors.muted, marginTop: 4, fontFamily: FONT },
});
