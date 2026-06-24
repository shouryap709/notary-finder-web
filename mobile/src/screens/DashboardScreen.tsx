import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Text, StyleSheet, FlatList, RefreshControl, ActivityIndicator, TouchableOpacity, TextInput, View, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../../App';
import JobCard from '../components/JobCard';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { fetchOpenJobs, Job } from '../lib/supabase';

type Props = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;
type SortKey = 'closest' | 'newest' | 'price';

function jobServices(job: Job): string[] {
  if (job.services && job.services.length) return job.services;
  return job.service_type ? [job.service_type] : [];
}

export default function DashboardScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // 105: filter + sort state
  const [query, setQuery] = useState('');
  const [service, setService] = useState<string>('all');
  const [sort, setSort] = useState<SortKey>('newest');

  const load = useCallback(async () => {
    try { setJobs(await fetchOpenJobs()); } catch {}
    finally { setLoading(false); setRefreshing(false); }
  }, []);

  useEffect(() => { load(); }, [load]);

  useEffect(() => {
    navigation.setOptions({
      title: t('dashboard.title'),
      headerRight: () => (
        <TouchableOpacity onPress={() => navigation.navigate('Settings')}>
          <Text style={styles.headerLink}>{t('common.settings')}</Text>
        </TouchableOpacity>
      ),
    });
  }, [navigation, styles, t]);

  // Unique services across the fetched jobs, for the service filter chips.
  const serviceOptions = useMemo(() => {
    const set = new Set<string>();
    jobs.forEach(j => jobServices(j).forEach(s => set.add(s)));
    return Array.from(set);
  }, [jobs]);

  // Client-side filter + sort over the in-memory job list.
  const visibleJobs = useMemo(() => {
    let out = jobs.slice();
    const q = query.trim().toLowerCase();
    if (q) {
      out = out.filter(j =>
        jobServices(j).join(' ').toLowerCase().includes(q) ||
        (j.location_address || '').toLowerCase().includes(q) ||
        (j.notes || '').toLowerCase().includes(q));
    }
    if (service !== 'all') {
      out = out.filter(j => jobServices(j).includes(service));
    }
    if (sort === 'price') {
      out.sort((a, b) => (a.suggested_price ?? a.starting_price ?? 0) - (b.suggested_price ?? b.starting_price ?? 0));
    } else if (sort === 'newest') {
      // fetchOpenJobs already returns newest-first; keep that order.
    } else if (sort === 'closest') {
      // No notary coords on this screen — group jobs with a known location first.
      out.sort((a, b) => Number(!!b.location_address) - Number(!!a.location_address));
    }
    return out;
  }, [jobs, query, service, sort]);

  if (loading) {
    return <SafeAreaView style={[styles.safe, styles.center]} edges={['bottom']}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }

  const Chip = ({ label, active, onPress }: { label: string; active: boolean; onPress: () => void }) => (
    <TouchableOpacity style={[styles.chip, active && styles.chipOn]} onPress={onPress} activeOpacity={0.8}>
      <Text style={[styles.chipText, active && styles.chipTextOn]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.filters}>
        <TextInput
          style={styles.search}
          placeholder={t('dashboard.search')}
          placeholderTextColor={colors.muted}
          value={query}
          onChangeText={setQuery}
        />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chipRowContent}>
          <Chip label={t('dashboard.allServices')} active={service === 'all'} onPress={() => setService('all')} />
          {serviceOptions.map(s => <Chip key={s} label={s} active={service === s} onPress={() => setService(s)} />)}
        </ScrollView>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow} contentContainerStyle={styles.chipRowContent}>
          <Chip label={t('dashboard.sortClosest')} active={sort === 'closest'} onPress={() => setSort('closest')} />
          <Chip label={t('dashboard.sortNewest')} active={sort === 'newest'} onPress={() => setSort('newest')} />
          <Chip label={t('dashboard.sortPrice')} active={sort === 'price'} onPress={() => setSort('price')} />
        </ScrollView>
      </View>
      <FlatList
        data={visibleJobs}
        keyExtractor={i => i.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => { setRefreshing(true); load(); }} tintColor={colors.muted} />}
        ListEmptyComponent={<Text style={styles.empty}>{jobs.length ? t('dashboard.noMatch') : t('dashboard.empty')}</Text>}
        renderItem={({ item }) => (
          <JobCard job={item}
            onPress={() => navigation.navigate('JobDetail', { jobId: item.id })}
            onBid={() => navigation.navigate('BidPlacement', { jobId: item.id })} />
        )}
      />
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  list: { padding: 18, paddingTop: 8 },
  empty: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 60, fontFamily: FONT },
  headerLink: { color: colors.text, fontSize: 13, fontWeight: '600', fontFamily: FONT },
  filters: { paddingHorizontal: 18, paddingTop: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  search: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 12, paddingVertical: 9, fontSize: 13, color: colors.text, fontFamily: FONT, backgroundColor: colors.card },
  chipRow: { marginTop: 10, marginBottom: 2 },
  chipRowContent: { paddingRight: 18 },
  chip: { borderWidth: 1, borderColor: colors.line, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, marginRight: 8 },
  chipOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  chipText: { fontSize: 11, color: colors.muted, fontFamily: FONT },
  chipTextOn: { color: colors.primaryText, fontWeight: '600' },
});
