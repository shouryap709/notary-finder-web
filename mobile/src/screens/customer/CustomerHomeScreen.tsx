import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import Button from '../../components/Button';
import { FONT } from '../../theme';
import { useTheme } from '../../ThemeContext';

// Expanded in feature 113 (customer scaffold) / 114 (post job).
export default function CustomerHomeScreen() {
  const { colors } = useTheme();
  const nav = useNavigation<any>();
  const styles = useMemo(() => makeStyles(colors), [colors]);
  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.body}>
        <Text style={styles.logo}>Notary<Text style={styles.em}>Finder</Text></Text>
        <Text style={styles.tagline}>Let notaries compete for your job.</Text>
        <Button title="Post a Job" onPress={() => nav.navigate('PostJob')} style={{ marginTop: 18 }} />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  body: { flex: 1, justifyContent: 'center', paddingHorizontal: 28 },
  logo: { fontSize: 26, fontWeight: '700', textAlign: 'center', color: colors.text, fontFamily: FONT },
  em: { color: colors.muted },
  tagline: { fontSize: 13, color: colors.muted, textAlign: 'center', marginTop: 8, fontFamily: FONT },
});
