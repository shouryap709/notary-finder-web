import React, { useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, Linking, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import pkg from '../../package.json';
import fallbackManifest from '../../version-manifest.json';

// Where the live manifest is hosted. Falls back to the bundled copy on failure.
const MANIFEST_URL = 'https://raw.githubusercontent.com/shouryap709/notary-finder-web/main/mobile/version-manifest.json';

type Manifest = { current_version: string; min_supported: string; ios_url: string; android_url: string };

// Returns negative if a < b, 0 if equal, positive if a > b.
function cmp(a: string, b: string) {
  const pa = a.split('.').map(Number), pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

export default function UpdateGate() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  const [manifest, setManifest] = useState<Manifest | null>(null);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    fetch(MANIFEST_URL)
      .then(r => r.json())
      .then(setManifest)
      .catch(() => setManifest(fallbackManifest as Manifest));
  }, []);

  if (!manifest) return null;
  const installed = pkg.version;
  const needsUpdate = cmp(installed, manifest.current_version) < 0;
  const forced = cmp(installed, manifest.min_supported) < 0;
  if (!needsUpdate) return null;

  const storeUrl = Platform.OS === 'ios' ? manifest.ios_url : manifest.android_url;
  const openStore = () => Linking.openURL(storeUrl).catch(() => {});

  if (forced) {
    return (
      <Modal visible transparent animationType="fade">
        <View style={styles.modalWrap}>
          <View style={styles.modal}>
            <Text style={styles.modalTitle}>Update required</Text>
            <Text style={styles.modalBody}>This version is no longer supported. Please update to keep using NotaryFinder.</Text>
            <TouchableOpacity style={styles.cta} onPress={openStore}><Text style={styles.ctaText}>Update now</Text></TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  }

  if (dismissed) return null;
  return (
    <TouchableOpacity style={[styles.banner, { top: insets.top }]} onPress={openStore} activeOpacity={0.9}>
      <Text style={styles.bannerText}>Update available — tap to get the latest.</Text>
      <TouchableOpacity onPress={() => setDismissed(true)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
        <Text style={styles.bannerClose}>✕</Text>
      </TouchableOpacity>
    </TouchableOpacity>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  banner: { position: 'absolute', left: 12, right: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', backgroundColor: colors.primary, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 10, zIndex: 900 },
  bannerText: { color: colors.primaryText, fontSize: 12, fontWeight: '600', flex: 1, fontFamily: FONT },
  bannerClose: { color: colors.primaryText, fontSize: 13, marginLeft: 10 },
  modalWrap: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', alignItems: 'center', justifyContent: 'center', padding: 28 },
  modal: { backgroundColor: colors.bg, borderRadius: 16, padding: 22, width: '100%' },
  modalTitle: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 8, fontFamily: FONT },
  modalBody: { fontSize: 13, color: colors.muted, lineHeight: 20, marginBottom: 18, fontFamily: FONT },
  cta: { backgroundColor: colors.primary, borderRadius: 10, paddingVertical: 13, alignItems: 'center' },
  ctaText: { color: colors.primaryText, fontSize: 14, fontWeight: '600', fontFamily: FONT },
});
