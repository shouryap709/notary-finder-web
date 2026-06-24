import React, { useEffect, useMemo, useState } from 'react';
import { Text, View, StyleSheet, TextInput, ActivityIndicator, Alert, KeyboardAvoidingView, Platform, TouchableOpacity } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../../App';
import Button from '../components/Button';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { useRole, Role } from '../RoleContext';
import { getSession, signInNotary, signUpOrIn, fetchMyRole } from '../lib/supabase';

type Props = NativeStackScreenProps<RootStackParamList, 'Auth'>;

export default function AuthScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const { role, setRole } = useRole();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    getSession().then(async s => {
      if (s) { setRole(await fetchMyRole()); navigation.replace('Main'); }
    }).finally(() => setChecking(false));
  }, [navigation]);

  async function submit() {
    if (!email || !password || (mode === 'up' && !name)) { Alert.alert(t('auth.missingInfo'), t('auth.fillAll')); return; }
    setBusy(true);
    try {
      if (mode === 'up') {
        const res = await signUpOrIn(email.trim(), password, name.trim(), role);
        if ('pendingVerification' in res) { Alert.alert(t('auth.checkEmail'), `${res.email}`); return; }
        if (role === 'notary') { navigation.replace('ServicesChecklist'); }
        else { navigation.replace('Main'); }
      } else {
        await signInNotary(email.trim(), password);
        setRole(await fetchMyRole());
        navigation.replace('Main');
      }
    } catch (e: any) {
      Alert.alert(t('auth.failed'), e?.message || t('auth.tryAgain'));
    } finally { setBusy(false); }
  }

  if (checking) {
    return <SafeAreaView style={[styles.safe, styles.center]}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }

  const RoleBtn = ({ value, label }: { value: Role; label: string }) => (
    <TouchableOpacity style={[styles.roleBtn, role === value && styles.roleBtnOn]} onPress={() => setRole(value)} activeOpacity={0.8}>
      <Text style={[styles.roleText, role === value && styles.roleTextOn]}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.center}>
        <Text style={styles.logo}>Notary<Text style={styles.logoEm}>Finder</Text></Text>
        <Text style={styles.tagline}>{mode === 'up' ? t('auth.signUpTitle') : t('auth.signInTitle')}</Text>

        <View style={styles.roleRow}>
          <RoleBtn value="customer" label={t('auth.imCustomer')} />
          <RoleBtn value="notary" label={t('auth.imNotary')} />
        </View>

        {mode === 'up' && <TextInput style={styles.input} placeholder={t('auth.fullName')} placeholderTextColor={colors.muted} value={name} onChangeText={setName} autoCapitalize="words" />}
        <TextInput style={styles.input} placeholder={t('auth.email')} placeholderTextColor={colors.muted} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
        <TextInput style={styles.input} placeholder={t('auth.password')} placeholderTextColor={colors.muted} value={password} onChangeText={setPassword} secureTextEntry />
        <Button title={busy ? t('auth.pleaseWait') : mode === 'up' ? t('auth.signUp') : t('auth.signIn')} onPress={submit} disabled={busy} style={styles.btn} />
        <Text style={styles.switch} onPress={() => setMode(mode === 'in' ? 'up' : 'in')}>
          {mode === 'in' ? t('auth.toSignUp') : t('auth.toSignIn')}
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  logo: { fontSize: 26, fontWeight: '700', textAlign: 'center', color: colors.text, fontFamily: FONT },
  logoEm: { color: colors.muted },
  tagline: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 8, marginBottom: 18, fontFamily: FONT },
  roleRow: { flexDirection: 'row', gap: 8, marginBottom: 18 },
  roleBtn: { flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingVertical: 10, alignItems: 'center' },
  roleBtnOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  roleText: { fontSize: 12, color: colors.muted, fontFamily: FONT, fontWeight: '600' },
  roleTextOn: { color: colors.primaryText },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, marginBottom: 12, color: colors.text, fontFamily: FONT },
  btn: { marginTop: 4 },
  switch: { textAlign: 'center', color: colors.muted, fontSize: 12, marginTop: 18, fontFamily: FONT },
});
