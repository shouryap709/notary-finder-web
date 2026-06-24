import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch, Linking, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../../App';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { setLanguage } from '../i18n';
import { signOut, fetchMyProfile, updateMyProfile } from '../lib/supabase';
import { isHapticsEnabled, setHapticsEnabled, hapticLight } from '../lib/haptics';
import { captureException } from '../lib/sentry';
import pkg from '../../package.json';

type Props = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const PRIVACY_URL = 'https://notaryfinder.com/privacy';
const FAQ_URL = 'https://notaryfinder.com/faq';

export default function SettingsScreen({ navigation }: Props) {
  const { t, i18n } = useTranslation();
  const { colors, mode, toggleMode } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [notif, setNotif] = useState(true);
  const [haptics, setHaptics] = useState(isHapticsEnabled());
  const isEs = i18n.language?.startsWith('es');

  const DEFAULT_PREFS = { new_bid: true, new_job_near: true, bid_accepted: true, job_reminders: true, marketing: false, weekly_digest: true };
  const [prefs, setPrefs] = useState<Record<string, boolean>>(DEFAULT_PREFS);

  function toggleHaptics(v: boolean) {
    setHaptics(v);
    setHapticsEnabled(v);
    if (v) hapticLight();
  }

  function togglePref(key: string, v: boolean) {
    const next = { ...prefs, [key]: v };
    setPrefs(next);
    updateMyProfile({ notification_prefs: next }).catch(() => {});
  }

  useEffect(() => {
    fetchMyProfile().then(p => {
      if (p?.notifications_enabled != null) setNotif(!!p.notifications_enabled);
      if (p?.notification_prefs) setPrefs({ ...DEFAULT_PREFS, ...p.notification_prefs });
    });
  }, []);

  function toggleNotif(v: boolean) {
    setNotif(v);
    updateMyProfile({ notifications_enabled: v }).catch(() => {});
  }

  async function handleSignOut() {
    try { await signOut(); } catch {}
    navigation.reset({ index: 0, routes: [{ name: 'Auth' }] });
  }

  const Row = ({ label, value, onPress, right }: { label: string; value?: string; onPress?: () => void; right?: React.ReactNode }) => (
    <TouchableOpacity style={styles.row} onPress={onPress} disabled={!onPress} activeOpacity={onPress ? 0.6 : 1}>
      <Text style={styles.rowLabel}>{label}</Text>
      <View style={styles.rowRight}>
        {value ? <Text style={styles.rowValue}>{value}</Text> : null}
        {right ?? (onPress ? <Text style={styles.chevron}>›</Text> : null)}
      </View>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.section}>{t('settings.account')}</Text>
        <Row label={t('settings.editProfile')} onPress={() => navigation.navigate('Profile')} />

        <Text style={styles.section}>{t('settings.preferences')}</Text>
        <Row label={t('settings.pushNotifications')} right={<Switch value={notif} onValueChange={toggleNotif} />} />
        <Row label={t('settings.darkMode')} right={<Switch value={mode === 'dark'} onValueChange={toggleMode} />} />
        <Row label={t('settings.haptics')} right={<Switch value={haptics} onValueChange={toggleHaptics} />} />
        <Row label={t('settings.language')} value={isEs ? 'Español' : 'English'} onPress={() => setLanguage(isEs ? 'en' : 'es')} />

        <Text style={styles.section}>{t('settings.notifications')}</Text>
        <Row label={t('settings.notifNewBid')} right={<Switch value={prefs.new_bid} onValueChange={v => togglePref('new_bid', v)} />} />
        <Row label={t('settings.notifNewJob')} right={<Switch value={prefs.new_job_near} onValueChange={v => togglePref('new_job_near', v)} />} />
        <Row label={t('settings.notifBidAccepted')} right={<Switch value={prefs.bid_accepted} onValueChange={v => togglePref('bid_accepted', v)} />} />
        <Row label={t('settings.notifJobReminders')} right={<Switch value={prefs.job_reminders} onValueChange={v => togglePref('job_reminders', v)} />} />
        <Row label={t('settings.notifMarketing')} right={<Switch value={prefs.marketing} onValueChange={v => togglePref('marketing', v)} />} />
        <Row label={t('settings.notifWeeklyDigest')} right={<Switch value={prefs.weekly_digest} onValueChange={v => togglePref('weekly_digest', v)} />} />

        <Text style={styles.section}>{t('settings.about')}</Text>
        <Row label={t('settings.privacy')} onPress={() => Linking.openURL(PRIVACY_URL)} />
        <Row label={t('settings.help')} onPress={() => Linking.openURL(FAQ_URL)} />
        <Row label={t('settings.version')} value={pkg.version} />
        <Row label={t('settings.sendFeedback')} onPress={() => navigation.navigate('Feedback')} />
        {__DEV__ && (
          <Row label="Test crash report" onPress={() => { captureException(new Error('Manual test crash from Settings')); }} />
        )}

        <TouchableOpacity style={styles.signOut} onPress={handleSignOut}>
          <Text style={styles.signOutText}>{t('settings.signOut')}</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { padding: 18 },
  section: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.6, color: colors.muted, fontWeight: '700', marginTop: 22, marginBottom: 6, fontFamily: FONT },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: colors.line },
  rowLabel: { fontSize: 14, color: colors.text, fontFamily: FONT },
  rowRight: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  rowValue: { fontSize: 13, color: colors.muted, fontFamily: FONT },
  chevron: { fontSize: 20, color: colors.muted, marginLeft: 4 },
  signOut: { marginTop: 30, alignItems: 'center', paddingVertical: 12 },
  signOutText: { color: colors.danger, fontSize: 14, fontWeight: '600', fontFamily: FONT },
});
