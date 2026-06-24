import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, SectionList, RefreshControl, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { fetchMyBids, withdrawBid, Bid, Job } from '../lib/supabase';
import { hapticHeavy } from '../lib/haptics';

type MyBid = Bid & { job?: Job };

function jobLabel(j?: Job) {
  if (!j) return 'Job';
  if (j.services && j.services.length) return j.services.join(', ');
  return j.service_type || 'Notary job';
}

export default function BidsScreen() {
  const { colors, radius } = useTheme();
  const nav = useNavigation<any>();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [bids, setBids] = useState<MyBid[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try { setBids(await fetchMyBids()); } catch {} finally { setLoading(false); setRefreshing(false); }
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const sections = useMemo(() => {
    const pending = bids.filter(b => b.status === 'pending');
    const past = bids.filter(b => b.status !== 'pending');
    const out = [];
    if (pending.length) out.push({ title: 'Pending', data: pending });
    if (past.length) out.push({ title: 'Past', data: past });
    return out;
  }, [bids]);

  function confirmWithdraw(b: MyBid) {
    Alert.alert('Withdraw bid', `Withdraw your $${b.price} bid?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Withdraw', style: 'destructive', onPress: async () => {
        try { await withdrawBid(b.id); load(); } catch (e: any) { hapticHeavy(); Alert.alert('Failed', e?.message || 'Try again'); }
      } },
    ]);
  }

  if (loading) {
    return <SafeAreaView style={[styles.safe, styles.center]} edges={['bottom']}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <SectionList
        sections={sections}
        keyExtractor={i => i.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} colors={[colors.text]} />}
        ListEmptyComponent={<Text style={styles.empty}>You haven't placed any bids yet.</Text>}
        renderSectionHeader={({ section }) => <Text style={styles.section}>{section.title}</Text>}
        renderItem={({ item }) => {
          const won = item.status === 'accepted';
          return (
            <View style={styles.card}>
              <View style={styles.row}>
                <Text style={styles.title} numberOfLines={1}>{jobLabel(item.job)}</Text>
                <Text style={styles.price}>${item.price}</Text>
              </View>
              <Text style={styles.meta} numberOfLines={1}>{item.job?.location_address || '—'}</Text>
              <View style={styles.actions}>
                <Text style={[styles.status, won && { color: colors.accent }]}>{item.status}</Text>
                {item.status === 'pending' && (
                  <TouchableOpacity onPress={() => confirmWithdraw(item)}><Text style={styles.withdraw}>Withdraw</Text></TouchableOpacity>
                )}
                {won && (
                  <TouchableOpacity onPress={() => nav.navigate('JobDetail', { jobId: item.job_id })}><Text style={styles.viewJob}>View job →</Text></TouchableOpacity>
                )}
              </View>
            </View>
          );
        }}
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { alignItems: 'center', justifyContent: 'center' },
  list: { padding: 18 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 60, fontFamily: FONT },
  section: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.6, color: colors.muted, fontWeight: '700', marginTop: 10, marginBottom: 8, fontFamily: FONT },
  card: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14, marginBottom: 12, backgroundColor: colors.card },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { flex: 1, fontSize: 14, fontWeight: '600', color: colors.text, marginRight: 10, fontFamily: FONT },
  price: { fontSize: 15, fontWeight: '700', color: colors.text, fontFamily: FONT },
  meta: { fontSize: 11, color: colors.muted, marginTop: 4, fontFamily: FONT },
  actions: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  status: { fontSize: 11, color: colors.muted, textTransform: 'capitalize', fontFamily: FONT },
  withdraw: { fontSize: 12, color: colors.danger, fontWeight: '600', fontFamily: FONT },
  viewJob: { fontSize: 12, color: colors.text, fontWeight: '600', fontFamily: FONT },
});
