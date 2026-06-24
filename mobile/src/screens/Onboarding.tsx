import React, { useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions } from 'react-native';
import Svg, { Circle, Rect, Path, Line } from 'react-native-svg';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { useRole } from '../RoleContext';

type Props = { onDone: () => void };

// Simple black/white SVG illustrations matching the minimal aesthetic.
function Art({ kind, color }: { kind: string; color: string }) {
  if (kind === 'welcome') {
    return (
      <Svg width={120} height={120} viewBox="0 0 120 120">
        <Circle cx={60} cy={60} r={56} stroke={color} strokeWidth={3} fill="none" />
        <Path d="M40 62 L54 76 L82 44" stroke={color} strokeWidth={4} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </Svg>
    );
  }
  if (kind === 'bidding') {
    return (
      <Svg width={120} height={120} viewBox="0 0 120 120">
        <Rect x={18} y={70} width={18} height={34} fill={color} rx={2} />
        <Rect x={51} y={50} width={18} height={54} fill={color} rx={2} />
        <Rect x={84} y={32} width={18} height={72} fill={color} rx={2} />
      </Svg>
    );
  }
  if (kind === 'notif') {
    return (
      <Svg width={120} height={120} viewBox="0 0 120 120">
        <Path d="M60 24 C44 24 38 36 38 52 C38 74 30 80 30 86 L90 86 C90 80 82 74 82 52 C82 36 76 24 60 24 Z" stroke={color} strokeWidth={3} fill="none" strokeLinejoin="round" />
        <Line x1={52} y1={96} x2={68} y2={96} stroke={color} strokeWidth={3} strokeLinecap="round" />
      </Svg>
    );
  }
  return (
    <Svg width={120} height={120} viewBox="0 0 120 120">
      <Circle cx={60} cy={60} r={56} stroke={color} strokeWidth={3} fill="none" />
      <Path d="M50 40 L80 60 L50 80 Z" fill={color} />
    </Svg>
  );
}

export default function Onboarding({ onDone }: Props) {
  const { colors } = useTheme();
  const { role } = useRole();
  const { width } = useWindowDimensions();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const ref = useRef<ScrollView>(null);
  const [page, setPage] = useState(0);

  const slides = [
    { kind: 'welcome', title: 'Welcome to NotaryFinder', body: 'The fastest way to connect notaries and customers.' },
    {
      kind: 'bidding',
      title: 'How bidding works',
      body: role === 'customer'
        ? 'Post your job and verified notaries compete with their best price. You pick the winner.'
        : 'Browse open jobs near you and place competitive bids. Win the work that fits your schedule.',
    },
    { kind: 'notif', title: 'Stay in the loop', body: 'Turn on notifications so you never miss a new bid or job.' },
    { kind: 'start', title: 'You\'re all set', body: 'Let\'s get started.' },
  ];

  function go(p: number) {
    const next = Math.max(0, Math.min(slides.length - 1, p));
    setPage(next);
    ref.current?.scrollTo({ x: next * width, animated: true });
  }

  return (
    <View style={styles.fill}>
      <TouchableOpacity style={styles.skip} onPress={onDone}><Text style={styles.skipText}>Skip</Text></TouchableOpacity>
      <ScrollView
        ref={ref}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={e => setPage(Math.round(e.nativeEvent.contentOffset.x / width))}
      >
        {slides.map((s, i) => (
          <View key={i} style={[styles.slide, { width }]}>
            <Art kind={s.kind} color={colors.text} />
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.body}>{s.body}</Text>
            {s.kind === 'notif' && (
              <TouchableOpacity style={styles.secondary} onPress={() => go(i + 1)}>
                <Text style={styles.secondaryText}>Enable notifications</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </ScrollView>

      <View style={styles.dots}>
        {slides.map((_, i) => <View key={i} style={[styles.dot, i === page && styles.dotOn]} />)}
      </View>

      <TouchableOpacity style={styles.cta} onPress={() => (page === slides.length - 1 ? onDone() : go(page + 1))}>
        <Text style={styles.ctaText}>{page === slides.length - 1 ? 'Get started' : 'Next'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject, backgroundColor: colors.bg, zIndex: 500 },
  skip: { position: 'absolute', top: 50, right: 22, zIndex: 10, padding: 8 },
  skipText: { color: colors.muted, fontSize: 13, fontFamily: FONT },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 36 },
  title: { fontSize: 22, fontWeight: '700', color: colors.text, marginTop: 28, textAlign: 'center', fontFamily: FONT },
  body: { fontSize: 14, color: colors.muted, marginTop: 12, textAlign: 'center', lineHeight: 21, fontFamily: FONT },
  secondary: { marginTop: 20, borderWidth: 1, borderColor: colors.line, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 11 },
  secondaryText: { color: colors.text, fontSize: 13, fontWeight: '600', fontFamily: FONT },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 7, marginBottom: 18 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.text, width: 18 },
  cta: { marginHorizontal: 28, marginBottom: 40, backgroundColor: colors.primary, borderRadius: 12, paddingVertical: 15, alignItems: 'center' },
  ctaText: { color: colors.primaryText, fontSize: 15, fontWeight: '600', fontFamily: FONT },
});
