import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Rect, Line } from 'react-native-svg';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { fetchMyBids } from '../lib/supabase';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Mock payout history until a real payments system exists.
const PAYOUTS = [
  { id: 'p1', label: 'Direct deposit', amount: 420, when: '2 days ago' },
  { id: 'p2', label: 'Direct deposit', amount: 285, when: '3 weeks ago' },
  { id: 'p3', label: 'Direct deposit', amount: 510, when: 'last month' },
];

export default function EarningsScreen() {
  const { colors, radius } = useTheme();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [loading, setLoading] = useState(true);
  const [monthly, setMonthly] = useState<number[]>(new Array(6).fill(0));
  const [lifetime, setLifetime] = useState(0);

  useEffect(() => {
    fetchMyBids().then(bids => {
      const won = bids.filter(b => b.status === 'accepted');
      setLifetime(won.reduce((s, b) => s + (Number(b.price) || 0), 0));
      // Sum of won bids per month for the last 6 months.
      const now = new Date();
      const buckets = new Array(6).fill(0);
      won.forEach(b => {
        if (!b.created_at) return;
        const d = new Date(b.created_at);
        const diff = (now.getFullYear() - d.getFullYear()) * 12 + (now.getMonth() - d.getMonth());
        if (diff >= 0 && diff < 6) buckets[5 - diff] += Number(b.price) || 0;
      });
      setMonthly(buckets);
    }).catch(() => {}).finally(() => setLoading(false));
  }, []);

  const thisMonth = monthly[5];
  const lastMonth = monthly[4];
  const pct = lastMonth > 0 ? Math.round(((thisMonth - lastMonth) / lastMonth) * 100) : (thisMonth > 0 ? 100 : 0);

  // Bar chart geometry
  const W = 300, H = 120, pad = 8, n = monthly.length;
  const max = Math.max(1, ...monthly);
  const barW = (W - pad * 2) / n - 8;
  const now = new Date();
  const labels = monthly.map((_, i) => MONTHS[(now.getMonth() - (5 - i) + 12) % 12]);

  if (loading) {
    return <SafeAreaView style={[styles.safe, styles.center]} edges={['bottom']}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.label}>Lifetime earnings</Text>
        <Text style={styles.big}>${lifetime.toLocaleString()}</Text>
        <Text style={[styles.delta, { color: pct >= 0 ? colors.accent : colors.danger }]}>
          {pct >= 0 ? '▲' : '▼'} {Math.abs(pct)}% vs last month
        </Text>

        <Text style={[styles.label, { marginTop: 24 }]}>Last 6 months</Text>
        <Svg width={W} height={H + 22}>
          <Line x1={pad} y1={H} x2={W - pad} y2={H} stroke={colors.line} strokeWidth={1} />
          {monthly.map((v, i) => {
            const h = (v / max) * (H - 10);
            const x = pad + i * ((W - pad * 2) / n) + 4;
            return <Rect key={i} x={x} y={H - h} width={barW} height={h} rx={3} fill={colors.primary} />;
          })}
        </Svg>
        <View style={styles.axis}>
          {labels.map((m, i) => <Text key={i} style={styles.axisLabel}>{m}</Text>)}
        </View>

        <Text style={[styles.label, { marginTop: 24 }]}>Recent payouts</Text>
        {PAYOUTS.map(p => (
          <View key={p.id} style={styles.payout}>
            <View>
              <Text style={styles.payoutLabel}>{p.label}</Text>
              <Text style={styles.payoutWhen}>{p.when}</Text>
            </View>
            <Text style={styles.payoutAmt}>${p.amount}</Text>
          </View>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  body: { padding: 22 },
  label: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5, color: colors.muted, fontWeight: '700', marginBottom: 6, fontFamily: FONT },
  big: { fontSize: 38, fontWeight: '800', color: colors.text, fontFamily: FONT },
  delta: { fontSize: 12, fontWeight: '600', marginTop: 4, fontFamily: FONT },
  axis: { flexDirection: 'row', justifyContent: 'space-between', width: 300, paddingHorizontal: 8 },
  axisLabel: { fontSize: 9, color: colors.muted, fontFamily: FONT },
  payout: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 12 },
  payoutLabel: { fontSize: 13, color: colors.text, fontFamily: FONT },
  payoutWhen: { fontSize: 11, color: colors.muted, marginTop: 2, fontFamily: FONT },
  payoutAmt: { fontSize: 15, fontWeight: '700', color: colors.text, fontFamily: FONT },
});
