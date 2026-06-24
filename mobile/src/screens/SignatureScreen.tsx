import React, { useMemo, useRef, useState } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import SignatureCanvas from 'react-native-signature-canvas';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../../App';
import { useTheme } from '../ThemeContext';
import { uploadSignature } from '../lib/supabase';
import { hapticLight, hapticHeavy } from '../lib/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'Signature'>;

export default function SignatureScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const { jobId } = route.params;
  const ref = useRef<any>(null);
  const [busy, setBusy] = useState(false);

  // Fires with the base64 PNG once the canvas reads the signature out.
  async function handleOK(base64: string) {
    setBusy(true);
    try {
      await uploadSignature(jobId, base64);
      hapticLight();
      Alert.alert(t('signature.savedTitle'), t('signature.savedBody'));
      navigation.goBack();
    } catch (e: any) {
      hapticHeavy();
      Alert.alert(t('signature.failed'), e?.message || t('auth.tryAgain'));
    } finally { setBusy(false); }
  }

  function handleEmpty() {
    hapticHeavy();
    Alert.alert(t('signature.empty'), t('signature.emptyBody'));
  }

  // Match the app's minimal black/white aesthetic inside the canvas webview.
  const webStyle = `
    .m-signature-pad { box-shadow: none; border: none; }
    .m-signature-pad--body { border: 1px solid ${colors.line}; border-radius: 12px; }
    .m-signature-pad--footer { display: none; }
    body, html { background-color: ${colors.bg}; }
  `;

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.canvasWrap}>
        <SignatureCanvas
          ref={ref}
          onOK={handleOK}
          onEmpty={handleEmpty}
          descriptionText={t('signature.hint')}
          clearText={t('signature.clear')}
          confirmText={busy ? t('signature.saving') : t('signature.save')}
          webStyle={webStyle}
          penColor={colors.text}
          backgroundColor={colors.bg}
        />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  canvasWrap: { flex: 1, padding: 14 },
});
