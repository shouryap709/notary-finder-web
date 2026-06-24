import React, { useCallback, useMemo, useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, FlatList } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Calendar } from 'react-native-calendars';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { fetchMyBids, Job } from '../lib/supabase';

function dayKey(iso?: string | null) {
  if (!iso) return null;
  return new Date(iso).toISOString().slice(0, 10);
}

export default function CalendarScreen() {
  const { colors, radius } = useTheme();
  const nav = useNavigation<any>();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [jobsByDay, setJobsByDay] = useState<Record<string, Job[]>>({});
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const bids = await fetchMyBids();
      const map: Record<string, Job[]> = {};
      bids.filter(b => b.status === 'accepted' && b.job).forEach(b => {
        const k = dayKey(b.job!.date_time);
        if (!k) return;
        (map[k] = map[k] || []).push(b.job!);
      });
      setJobsByDay(map);
    } catch {}
  }, []);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  const marked = useMemo(() => {
    const m: Record<string, any> = {};
    Object.keys(jobsByDay).forEach(k => { m[k] = { marked: true, dotColor: colors.accent }; });
    if (selected) m[selected] = { ...(m[selected] || {}), selected: true, selectedColor: colors.primary };
    return m;
  }, [jobsByDay, selected, colors]);

  const dayJobs = selected ? (jobsByDay[selected] || []) : [];

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <Calendar
        onDayPress={(d: any) => setSelected(d.dateString)}
        markedDates={marked}
        theme={{
          calendarBackground: colors.bg,
          dayTextColor: colors.text,
          monthTextColor: colors.text,
          textDisabledColor: colors.line,
          todayTextColor: colors.accent,
          arrowColor: colors.text,
          selectedDayBackgroundColor: colors.primary,
          selectedDayTextColor: colors.primaryText,
        }}
      />

      <Modal visible={!!selected && dayJobs.length >= 0} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <TouchableOpacity style={styles.backdrop} activeOpacity={1} onPress={() => setSelected(null)}>
          <TouchableOpacity activeOpacity={1} style={styles.sheet}>
            <View style={styles.handle} />
            <Text style={styles.sheetTitle}>{selected}</Text>
            <FlatList
              data={dayJobs}
              keyExtractor={i => i.id}
              ListEmptyComponent={<Text style={styles.muted}>No jobs scheduled.</Text>}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.jobRow} onPress={() => { setSelected(null); nav.navigate('JobDetail', { jobId: item.id }); }}>
                  <Text style={styles.jobTitle}>{item.services?.join(', ') || item.service_type || 'Job'}</Text>
                  <Text style={styles.muted}>{item.location_address || '—'}</Text>
                </TouchableOpacity>
              )}
            />
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.bg, borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 18, maxHeight: '60%' },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.line, alignSelf: 'center', marginBottom: 14 },
  sheetTitle: { fontSize: 15, fontWeight: '700', color: colors.text, marginBottom: 12, fontFamily: FONT },
  muted: { fontSize: 12, color: colors.muted, fontFamily: FONT },
  jobRow: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: colors.line },
  jobTitle: { fontSize: 14, fontWeight: '600', color: colors.text, marginBottom: 3, fontFamily: FONT },
});
