import React, { useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import DateTimePicker from '@react-native-community/datetimepicker';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { useNavigation } from '@react-navigation/native';
import Button from '../../components/Button';
import { FONT } from '../../theme';
import { useTheme } from '../../ThemeContext';
import { createJob, calculateSuggestedPrice } from '../../lib/supabase';
import { hapticLight, hapticHeavy } from '../../lib/haptics';

const SERVICES = ['Acknowledgment', 'Jurat', 'Loan Signing', 'Power of Attorney', 'Apostille', 'Real Estate', 'Other'];
const TOTAL = 5;

export default function PostJobScreen() {
  const { colors, radius } = useTheme();
  const nav = useNavigation<any>();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);

  const [step, setStep] = useState(1);
  const [services, setServices] = useState<string[]>([]);
  const [signatures, setSignatures] = useState('1');
  const [preference, setPreference] = useState<'Mobile' | 'In-Office'>('Mobile');
  const [address, setAddress] = useState('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [when, setWhen] = useState(new Date(Date.now() + 24 * 3600 * 1000));
  const [showPicker, setShowPicker] = useState(false);
  const [notes, setNotes] = useState('');
  const [price, setPrice] = useState('');
  const [busy, setBusy] = useState(false);

  const suggested = calculateSuggestedPrice(services, parseInt(signatures, 10) || 0, preference);

  function toggleService(s: string) {
    setServices(prev => prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]);
  }

  async function geocode() {
    if (!address.trim()) return;
    try {
      const res = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&q=' + encodeURIComponent(address), { headers: { 'Accept-Language': 'en' } });
      const data = await res.json();
      if (data?.length) setCoords({ lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) });
    } catch {}
  }

  function next() {
    if (step === 1 && services.length === 0) { hapticHeavy(); Alert.alert('Pick a service', 'Select at least one service type.'); return; }
    if (step === 3 && !address.trim()) { hapticHeavy(); Alert.alert('Location', 'Enter an address.'); return; }
    if (step === TOTAL) { submit(); return; }
    hapticLight();
    setStep(s => Math.min(TOTAL, s + 1));
  }
  function back() { setStep(s => Math.max(1, s - 1)); }

  async function submit() {
    setBusy(true);
    try {
      await createJob({
        services,
        signatures: parseInt(signatures, 10) || 1,
        notary_preference: preference,
        location_address: address.trim(),
        location_lat: coords?.lat ?? null,
        location_lng: coords?.lng ?? null,
        date_time: when.toISOString(),
        notes: notes.trim() || null,
        starting_price: parseInt(price, 10) || suggested,
        suggested_price: suggested,
      });
      hapticLight();
      nav.navigate('MyJobs');
    } catch (e: any) {
      hapticHeavy();
      Alert.alert('Could not post', e?.message || 'Please try again.');
    } finally { setBusy(false); }
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <View style={styles.stepper}>
        {Array.from({ length: TOTAL }).map((_, i) => (
          <View key={i} style={[styles.dot, i + 1 <= step && styles.dotOn]} />
        ))}
      </View>
      <ScrollView contentContainerStyle={styles.body}>
        {step === 1 && (
          <>
            <Text style={styles.h}>What do you need notarized?</Text>
            <View style={styles.grid}>
              {SERVICES.map(s => (
                <TouchableOpacity key={s} style={[styles.svc, services.includes(s) && styles.svcOn]} onPress={() => toggleService(s)} activeOpacity={0.8}>
                  <Text style={[styles.svcText, services.includes(s) && styles.svcTextOn]}>{s}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
        {step === 2 && (
          <>
            <Text style={styles.h}>Signers & preference</Text>
            <Text style={styles.label}>Number of signatures</Text>
            <TextInput style={styles.input} value={signatures} onChangeText={setSignatures} keyboardType="numeric" />
            <Text style={styles.label}>Notary preference</Text>
            <View style={styles.row}>
              {(['Mobile', 'In-Office'] as const).map(p => (
                <TouchableOpacity key={p} style={[styles.pill, preference === p && styles.pillOn]} onPress={() => setPreference(p)} activeOpacity={0.8}>
                  <Text style={[styles.pillText, preference === p && styles.pillTextOn]}>{p}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </>
        )}
        {step === 3 && (
          <>
            <Text style={styles.h}>Location</Text>
            <TextInput style={styles.input} value={address} onChangeText={setAddress} onEndEditing={geocode} placeholder="123 Main St, San Jose, CA" placeholderTextColor={colors.muted} />
            <Button title="Locate on map" variant="secondary" onPress={geocode} style={{ marginTop: 10 }} />
            {coords && (
              <MapView provider={PROVIDER_DEFAULT} style={styles.map} pointerEvents="none"
                initialRegion={{ latitude: coords.lat, longitude: coords.lng, latitudeDelta: 0.02, longitudeDelta: 0.02 }}>
                <Marker coordinate={{ latitude: coords.lat, longitude: coords.lng }} />
              </MapView>
            )}
          </>
        )}
        {step === 4 && (
          <>
            <Text style={styles.h}>When do you need it?</Text>
            <TouchableOpacity style={styles.input} onPress={() => setShowPicker(true)}>
              <Text style={styles.value}>{when.toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</Text>
            </TouchableOpacity>
            {showPicker && (
              <DateTimePicker
                value={when}
                mode="datetime"
                display={Platform.OS === 'ios' ? 'inline' : 'default'}
                onChange={(_e, d) => { setShowPicker(Platform.OS === 'ios'); if (d) setWhen(d); }}
              />
            )}
          </>
        )}
        {step === 5 && (
          <>
            <Text style={styles.h}>Notes & price</Text>
            <Text style={styles.label}>Notes (optional)</Text>
            <TextInput style={[styles.input, styles.textarea]} value={notes} onChangeText={setNotes} multiline placeholder="Parking, building access, witnesses…" placeholderTextColor={colors.muted} />
            <Text style={styles.label}>Your starting price (suggested ${suggested})</Text>
            <TextInput style={styles.input} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder={`${suggested}`} placeholderTextColor={colors.muted} />
          </>
        )}
      </ScrollView>
      <View style={styles.footer}>
        {step > 1 && <Button title="Back" variant="secondary" onPress={back} style={{ flex: 1, marginRight: 8 }} />}
        <Button title={step === TOTAL ? (busy ? 'Posting…' : 'Post job') : 'Continue'} onPress={next} disabled={busy} style={{ flex: 2 }} />
      </View>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  stepper: { flexDirection: 'row', justifyContent: 'center', gap: 6, paddingVertical: 14 },
  dot: { width: 22, height: 4, borderRadius: 2, backgroundColor: colors.line },
  dotOn: { backgroundColor: colors.primary },
  body: { padding: 22 },
  h: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 16, fontFamily: FONT },
  label: { fontSize: 11, color: colors.muted, fontWeight: '600', marginTop: 12, marginBottom: 6, fontFamily: FONT },
  input: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 12, fontSize: 14, color: colors.text, fontFamily: FONT },
  textarea: { height: 90, textAlignVertical: 'top' },
  value: { fontSize: 14, color: colors.text, fontFamily: FONT },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  svc: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingHorizontal: 14, paddingVertical: 12 },
  svcOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  svcText: { fontSize: 12, color: colors.text, fontFamily: FONT },
  svcTextOn: { color: colors.primaryText, fontWeight: '600' },
  row: { flexDirection: 'row', gap: 8 },
  pill: { flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingVertical: 11, alignItems: 'center' },
  pillOn: { backgroundColor: colors.primary, borderColor: colors.primary },
  pillText: { fontSize: 13, color: colors.muted, fontFamily: FONT },
  pillTextOn: { color: colors.primaryText, fontWeight: '600' },
  map: { width: '100%', height: 180, borderRadius: radius.md, marginTop: 12 },
  footer: { flexDirection: 'row', padding: 18, borderTopWidth: 1, borderTopColor: colors.line },
});
