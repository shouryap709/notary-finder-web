import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

/**
 * JS-level splash overlay — black background with the white NotaryFinder
 * wordmark. Rendered on top of the app until the first frame is ready, then
 * faded out by the root. Works even before the native splash module is linked.
 */
export default function Splash() {
  return (
    <View style={styles.fill}>
      <Text style={styles.logo}>Notary<Text style={styles.em}>Finder</Text></Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { ...StyleSheet.absoluteFillObject, backgroundColor: '#000000', alignItems: 'center', justifyContent: 'center', zIndex: 9999 },
  logo: { fontSize: 30, fontWeight: '700', color: '#ffffff', fontFamily: 'System' },
  em: { color: '#888888' },
});
