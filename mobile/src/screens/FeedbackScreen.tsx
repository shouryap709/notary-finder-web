import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ToastAndroid, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../../App';
import Button from '../components/Button';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { submitAppFeedback } from '../lib/supabase';
import { hapticLight, hapticHeavy } from '../lib/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Feedback'>;

export default function FeedbackScreen({ navigation }: Props) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);

  function notify(msg: string) {
    if (Platform.OS === 'android') ToastAndroid.show(msg, ToastAndroid.SHORT);
    else Alert.alert(msg);
  }

  async function submit() {
    if (!rating) { hapticHeavy(); Alert.alert(t('feedback.pickRating')); return; }
    setBusy(true);
    try {
      await submitAppFeedback(rating, comment.trim());
      hapticLight();
      notify(t('feedback.thanks'));
      navigation.goBack();
    } catch (e: any) {
      hapticHeavy();
      Alert.alert('', e?.message || t('auth.tryAgain'));
    } finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.body}>
        <Text style={styles.label}>{t('feedback.rate')}</Text>
        <View style={styles.stars}>
          {[1, 2, 3, 4, 5].map(v => (
            <TouchableOpacity key={v} onPress={() => { setRating(v); hapticLight(); }} activeOpacity={0.7}>
              <Text style={[styles.star, v <= rating && styles.starOn]}>★</Text>
            </TouchableOpacity>
          ))}
        </View>
        <Text style={styles.label}>{t('feedback.comment')}</Text>
        <TextInput
          style={[styles.input, styles.textarea]}
          placeholder="…"
          placeholderTextColor={colors.muted}
          value={comment}
          onChangeText={setComment}
          multiline
        />
        <Button title={busy ? t('feedback.submitting') : t('feedback.submit')} onPress={submit} disabled={busy} style={styles.btn} />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, padding: 22 },
  label: { fontSize: 11, color: colors.muted, fontWeight: '600', marginBottom: 8, marginTop: 10, fontFamily: FONT },
  stars: { flexDirection: 'row', gap: 6, marginBottom: 8 },
  star: { fontSize: 34, color: colors.line },
  starOn: { color: colors.text },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: colors.text, fontFamily: FONT },
  textarea: { height: 120, textAlignVertical: 'top' },
  btn: { marginTop: 'auto' },
});
