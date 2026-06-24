import React, { useEffect, useState } from 'react';
import { Text, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

// Lazily required so the bundle still runs before the native module is linked.
let NetInfo: any = null;
try { NetInfo = require('@react-native-community/netinfo').default; } catch {}

export default function OfflineBanner() {
  const insets = useSafeAreaInsets();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    if (!NetInfo) return;
    const unsub = NetInfo.addEventListener((state: any) => {
      setOffline(!(state.isConnected && state.isInternetReachable !== false));
    });
    return () => unsub && unsub();
  }, []);

  if (!offline) return null;
  return (
    <View style={[styles.banner, { paddingTop: insets.top + 6 }]} pointerEvents="none">
      <Text style={styles.text}>No internet — some features may not work.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: { position: 'absolute', top: 0, left: 0, right: 0, backgroundColor: '#c0392b', paddingBottom: 6, paddingHorizontal: 12, zIndex: 1000, alignItems: 'center' },
  text: { color: '#fff', fontSize: 11, fontWeight: '600', fontFamily: 'System' },
});
