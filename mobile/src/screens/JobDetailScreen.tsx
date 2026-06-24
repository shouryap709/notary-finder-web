import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Image, Alert, Platform, Linking, TouchableOpacity, LayoutAnimation, UIManager } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect } from '@react-navigation/native';
import MapView, { Marker, PROVIDER_DEFAULT } from 'react-native-maps';
import { launchCamera } from 'react-native-image-picker';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { useTranslation } from 'react-i18next';
import { RootStackParamList } from '../../App';
import Button from '../components/Button';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { fetchJob, Job, supabase, uploadProofPhoto, fetchBidsForJob, acceptBidCustomer, Bid } from '../lib/supabase';
import { useRole } from '../RoleContext';
import { hapticLight, hapticHeavy } from '../lib/haptics';

type Props = NativeStackScreenProps<RootStackParamList, 'JobDetail'>;

export default function JobDetailScreen({ navigation, route }: Props) {
  const { t } = useTranslation();
  const { colors, radius } = useTheme();
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const { jobId } = route.params;
  const { role } = useRole();
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [bids, setBids] = useState<Bid[]>([]);
  const [highlight, setHighlight] = useState(false);

  // 117: live bid updates while the customer is viewing the job.
  useFocusEffect(useCallback(() => {
    if (role !== 'customer') return;
    if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
      UIManager.setLayoutAnimationEnabledExperimental(true);
    }
    const ch = supabase
      .channel('job:' + jobId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'bids', filter: 'job_id=eq.' + jobId }, async () => {
        LayoutAnimation.easeInEaseOut();
        try { setBids(await fetchBidsForJob(jobId)); } catch {}
        setHighlight(true);
        setTimeout(() => setHighlight(false), 1500);
      })
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'bids', filter: 'job_id=eq.' + jobId }, async () => {
        try { setBids(await fetchBidsForJob(jobId)); } catch {}
      })
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [jobId, role]));

  async function load() {
    const j = await fetchJob(jobId);
    setJob(j);
    setLoading(false);
    if (j?.proof_photo_path) {
      const { data } = await supabase.storage.from('job-documents').createSignedUrl(j.proof_photo_path, 120);
      if (data?.signedUrl) setProofUrl(data.signedUrl);
    }
    if (role === 'customer') {
      try { setBids(await fetchBidsForJob(jobId)); } catch {}
    }
  }
  useEffect(() => { load(); }, [jobId]);

  function confirmAccept(bid: Bid) {
    Alert.alert('Accept bid', `Accept ${bid.notary_name}'s $${bid.price} bid?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Accept', onPress: async () => {
        try { await acceptBidCustomer(jobId, bid.id); hapticLight(); load(); }
        catch (e: any) { hapticHeavy(); Alert.alert('Failed', e?.message || t('auth.tryAgain')); }
      } },
    ]);
  }

  async function addProofPhoto() {
    const result = await launchCamera({ mediaType: 'photo', includeBase64: true, quality: 0.7 });
    if (result.didCancel) return;
    const asset = result.assets?.[0];
    if (!asset?.base64) { Alert.alert('No photo', 'Could not capture a photo.'); return; }
    const ext = (asset.fileName?.split('.').pop() || (asset.type?.includes('png') ? 'png' : 'jpg')).toLowerCase();
    setUploading(true);
    try {
      await uploadProofPhoto(jobId, asset.base64, ext, asset.type || 'image/jpeg');
      if (asset.uri) setProofUrl(asset.uri);
      Alert.alert('Uploaded', 'Proof photo added to this job.');
    } catch (e: any) {
      Alert.alert('Upload failed', e?.message || 'Please try again.');
    } finally { setUploading(false); }
  }

  const Row = ({ label, value }: { label: string; value?: string | number | null }) => (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <Text style={styles.value}>{value != null && value !== '' ? String(value) : '—'}</Text>
    </View>
  );

  if (loading) {
    return <SafeAreaView style={[styles.safe, styles.center]} edges={['bottom']}><ActivityIndicator color={colors.primary} /></SafeAreaView>;
  }
  if (!job) {
    return <SafeAreaView style={[styles.safe, styles.center]} edges={['bottom']}><Text style={styles.muted}>{t('job.notFound')}</Text></SafeAreaView>;
  }

  const service = job.services?.length ? job.services.join(', ') : job.service_type || 'Notary job';
  const when = job.date_time ? new Date(job.date_time).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) : t('job.flexible');

  const hasCoords = job.location_lat != null && job.location_lng != null;
  function openDirections() {
    if (!hasCoords) return;
    const lat = job.location_lat, lng = job.location_lng;
    const url = Platform.OS === 'ios' ? `maps://?q=${lat},${lng}` : `geo:${lat},${lng}?q=${lat},${lng}`;
    Linking.openURL(url).catch(() => {
      Linking.openURL(`https://www.google.com/maps/search/?api=1&query=${lat},${lng}`);
    });
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <ScrollView contentContainerStyle={styles.body}>
        <Text style={styles.title}>{service}</Text>
        <Row label={t('job.when')} value={when} />
        <Row label={t('job.location')} value={job.location_address} />
        <Row label={t('job.preference')} value={job.notary_preference} />
        <Row label={t('job.signatures')} value={job.signatures} />
        <Row label={t('job.customerMax')} value={job.starting_price != null ? `$${job.starting_price}` : null} />
        <Row label={t('job.notes')} value={job.notes} />
        {hasCoords && (
          <>
            <MapView
              provider={PROVIDER_DEFAULT}
              style={styles.map}
              pointerEvents="none"
              initialRegion={{
                latitude: job.location_lat as number,
                longitude: job.location_lng as number,
                latitudeDelta: 0.02,
                longitudeDelta: 0.02,
              }}
            >
              <Marker coordinate={{ latitude: job.location_lat as number, longitude: job.location_lng as number }} />
            </MapView>
            <TouchableOpacity style={styles.directionsBtn} onPress={openDirections} activeOpacity={0.8}>
              <Text style={styles.directionsText}>{t('job.getDirections')}</Text>
            </TouchableOpacity>
          </>
        )}
        {role === 'customer' && (
          <View style={{ marginTop: 18 }}>
            <Text style={styles.sectionLabel}>Bids ({bids.length})</Text>
            {bids.length === 0 && <Text style={styles.muted}>No bids yet — sit tight.</Text>}
            {bids.map((b, i) => (
              <View key={b.id} style={[styles.bidCard, i === 0 && b.status !== 'lost' && styles.bidBest, i === 0 && highlight && styles.bidNew]}>
                <View style={styles.bidTop}>
                  <View style={styles.avatar}><Text style={styles.avatarText}>{(b.notary_name || 'N').split(' ').map(s => s[0]).slice(0, 2).join('')}</Text></View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.bidName}>{b.notary_name}</Text>
                    <Text style={styles.muted}>★ {Number(b.notary_rating).toFixed(1)} · {b.notary_reviews} reviews</Text>
                  </View>
                  <Text style={styles.bidPrice}>${b.price}</Text>
                </View>
                {!!b.message && <Text style={styles.bidMsg}>"{b.message}"</Text>}
                {b.status === 'accepted'
                  ? <Text style={styles.acceptedTag}>Accepted</Text>
                  : job.status === 'open'
                    ? <TouchableOpacity style={styles.acceptBtn} onPress={() => confirmAccept(b)}><Text style={styles.acceptText}>Accept</Text></TouchableOpacity>
                    : null}
              </View>
            ))}
          </View>
        )}
        {proofUrl && (
          <>
            <Text style={[styles.label, { marginTop: 16 }]}>{t('job.proofPhoto')}</Text>
            <Image source={{ uri: proofUrl }} style={styles.proof} resizeMode="cover" />
          </>
        )}
        {job.status === 'completed' && (
          <Button title={uploading ? t('job.uploading') : proofUrl ? t('job.replaceProof') : t('job.addProof')} variant="secondary" disabled={uploading} onPress={addProofPhoto} style={{ marginTop: 16 }} />
        )}
        {job.status === 'completed' && (
          <Button title={t('signature.captureBtn')} variant="secondary" onPress={() => navigation.navigate('Signature', { jobId: job.id })} style={{ marginTop: 12 }} />
        )}
      </ScrollView>
      {role === 'notary' && (
        <View style={styles.footer}>
          <Button title={t('job.placeBid')} onPress={() => navigation.navigate('BidPlacement', { jobId: job.id })} />
        </View>
      )}
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  center: { justifyContent: 'center', alignItems: 'center' },
  body: { padding: 22 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 12, fontFamily: FONT },
  row: { borderBottomWidth: 1, borderBottomColor: colors.line, paddingVertical: 12 },
  label: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5, color: colors.muted, fontWeight: '600', fontFamily: FONT },
  value: { fontSize: 14, color: colors.text, marginTop: 3, fontFamily: FONT },
  muted: { color: colors.muted, fontSize: 13, fontFamily: FONT },
  proof: { width: '100%', height: 200, borderRadius: radius.md, marginTop: 8 },
  map: { width: '100%', height: 200, borderRadius: radius.md, marginTop: 16 },
  directionsBtn: { marginTop: 10, borderWidth: 1, borderColor: colors.line, borderRadius: radius.sm, paddingVertical: 11, alignItems: 'center' },
  directionsText: { color: colors.text, fontSize: 13, fontWeight: '600', fontFamily: FONT },
  footer: { padding: 18, borderTopWidth: 1, borderTopColor: colors.line },
  sectionLabel: { fontSize: 9, textTransform: 'uppercase', letterSpacing: 0.5, color: colors.muted, fontWeight: '700', marginBottom: 10, fontFamily: FONT },
  bidCard: { borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, padding: 14, marginBottom: 10, backgroundColor: colors.card },
  bidBest: { borderColor: colors.text },
  bidNew: { borderColor: colors.accent, backgroundColor: colors.card },
  bidTop: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 34, height: 34, borderRadius: 17, backgroundColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  avatarText: { fontSize: 12, fontWeight: '700', color: colors.text, fontFamily: FONT },
  bidName: { fontSize: 14, fontWeight: '600', color: colors.text, fontFamily: FONT },
  bidPrice: { fontSize: 16, fontWeight: '700', color: colors.text, fontFamily: FONT },
  bidMsg: { fontSize: 12, color: colors.muted, marginTop: 8, fontStyle: 'italic', fontFamily: FONT },
  acceptBtn: { marginTop: 10, backgroundColor: colors.primary, borderRadius: radius.sm, paddingVertical: 9, alignItems: 'center' },
  acceptText: { color: colors.primaryText, fontSize: 13, fontWeight: '600', fontFamily: FONT },
  acceptedTag: { marginTop: 10, color: colors.accent, fontSize: 12, fontWeight: '600', fontFamily: FONT },
});
