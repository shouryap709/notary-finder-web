import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

/** Same Supabase project the web marketplace uses. */
export const SUPABASE_URL = 'https://yjjrrenthbflammjqpva.supabase.co';
export const SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlqanJyZW50aGJmbGFtbWpxcHZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODAxOTYzOTEsImV4cCI6MjA5NTc3MjM5MX0.YSQ6NasbhdcSB5jXUJSxDZxTKmSGMpx3CdphqRNnUdw';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

export type NotaryProfile = {
  id: string;
  full_name?: string;
  business_name?: string | null;
  email?: string;
  phone?: string | null;
  license_number?: string | null;
  state?: string | null;
  services?: string[] | null;
  home_address?: string | null;
  home_lat?: number | null;
  home_lng?: number | null;
  rating?: number;
  reviews_count?: number;
  verification_status?: string | null;
  notifications_enabled?: boolean | null;
  notification_prefs?: Record<string, boolean> | null;
  proof_photo_path?: string | null;
};

export type Job = {
  id: string;
  service_type?: string;
  services?: string[] | null;
  signatures?: number;
  notary_preference?: string;
  location_address?: string;
  location_lat?: number | null;
  location_lng?: number | null;
  date_time?: string | null;
  notes?: string | null;
  starting_price?: number;
  suggested_price?: number;
  status?: string;
  accepted_bid_id?: string | null;
  proof_photo_path?: string | null;
  signature_file_path?: string | null;
};

export async function getSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function signInNotary(email: string, password: string) {
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data.user;
}

export async function signUpOrIn(email: string, password: string, name: string, role: 'notary' | 'customer' = 'notary') {
  const { data: up, error: upErr } = await supabase.auth.signUp({ email, password });
  if (!upErr && up.user) {
    if (!up.session) return { pendingVerification: true as const, email };
    await supabase.from('profiles').upsert({ id: up.user.id, role, full_name: name, email });
    return { user: up.user };
  }
  const { data: inData, error: inErr } = await supabase.auth.signInWithPassword({ email, password });
  if (inErr) throw inErr;
  return { user: inData.user };
}

// Back-compat wrapper.
export async function signUpOrInNotary(email: string, password: string, name: string) {
  return signUpOrIn(email, password, name, 'notary');
}

/** Read the signed-in user's role from their profile (falls back to notary). */
export async function fetchMyRole(): Promise<'notary' | 'customer'> {
  const session = await getSession();
  if (!session) return 'notary';
  const { data } = await supabase.from('profiles').select('role').eq('id', session.user.id).maybeSingle();
  return data?.role === 'customer' ? 'customer' : 'notary';
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function fetchMyProfile(): Promise<NotaryProfile | null> {
  const session = await getSession();
  if (!session) return null;
  const { data } = await supabase
    .from('profiles')
    .select('id,full_name,business_name,email,phone,license_number,state,services,home_address,home_lat,home_lng,rating,reviews_count,verification_status,notifications_enabled,notification_prefs')
    .eq('id', session.user.id)
    .maybeSingle();
  return data ?? null;
}

export async function updateMyProfile(patch: Partial<NotaryProfile>) {
  const session = await getSession();
  if (!session) throw new Error('Not signed in');
  const { error } = await supabase.from('profiles').update(patch).eq('id', session.user.id);
  if (error) throw error;
}

const JOBS_CACHE_KEY = 'cachedOpenJobs';

export async function fetchOpenJobs(): Promise<Job[]> {
  try {
    const { data, error } = await supabase
      .from('jobs')
      .select('id,service_type,services,signatures,notary_preference,location_address,location_lat,location_lng,date_time,notes,starting_price,suggested_price,status,proof_photo_path')
      .eq('status', 'open')
      .order('created_at', { ascending: false });
    if (error) throw error;
    const jobs = data ?? [];
    // Cache the feed so it still renders when offline (feature 127).
    AsyncStorage.setItem(JOBS_CACHE_KEY, JSON.stringify(jobs)).catch(() => {});
    return jobs;
  } catch (e) {
    const cached = await AsyncStorage.getItem(JOBS_CACHE_KEY);
    if (cached) return JSON.parse(cached);
    throw e;
  }
}

export async function fetchJob(id: string): Promise<Job | null> {
  const { data } = await supabase
    .from('jobs')
    .select('id,service_type,services,signatures,notary_preference,location_address,location_lat,location_lng,date_time,notes,starting_price,suggested_price,status,proof_photo_path')
    .eq('id', id)
    .maybeSingle();
  return data ?? null;
}

/** Minimal base64 → Uint8Array (no atob/Buffer dependency in Hermes). */
function base64ToBytes(b64: string): Uint8Array {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Uint8Array(256);
  for (let i = 0; i < chars.length; i++) lookup[chars.charCodeAt(i)] = i;
  const clean = b64.replace(/[^A-Za-z0-9+/]/g, '');
  const len = clean.length;
  const bytesLen = Math.floor((len * 3) / 4);
  const bytes = new Uint8Array(bytesLen);
  let p = 0;
  for (let i = 0; i < len; i += 4) {
    const e1 = lookup[clean.charCodeAt(i)];
    const e2 = lookup[clean.charCodeAt(i + 1)];
    const e3 = lookup[clean.charCodeAt(i + 2)];
    const e4 = lookup[clean.charCodeAt(i + 3)];
    bytes[p++] = (e1 << 2) | (e2 >> 4);
    if (p < bytesLen) bytes[p++] = ((e2 & 15) << 4) | (e3 >> 2);
    if (p < bytesLen) bytes[p++] = ((e3 & 3) << 6) | e4;
  }
  return bytes;
}

/** Upload a captured proof photo and record its path on the job. */
export async function uploadProofPhoto(jobId: string, base64: string, ext: string, contentType: string) {
  const path = `${jobId}/proof.${ext}`;
  const bytes = base64ToBytes(base64);
  const { error: upErr } = await supabase.storage.from('job-documents').upload(path, bytes, { contentType, upsert: true });
  if (upErr) throw upErr;
  const { error } = await supabase.from('jobs').update({ proof_photo_path: path }).eq('id', jobId);
  if (error) throw error;
  return path;
}

/** Upload a captured signature (base64 PNG) and record its path on the job. */
export async function uploadSignature(jobId: string, base64Png: string) {
  const clean = base64Png.replace(/^data:image\/\w+;base64,/, '');
  const path = `${jobId}/signature.png`;
  const bytes = base64ToBytes(clean);
  const { error: upErr } = await supabase.storage.from('job-documents').upload(path, bytes, { contentType: 'image/png', upsert: true });
  if (upErr) throw upErr;
  const { error } = await supabase.from('jobs').update({ signature_file_path: path }).eq('id', jobId);
  if (error) throw error;
  return path;
}

/** Submit in-app feedback (feature 110) into the shared feedback_responses table. */
export async function submitAppFeedback(score: number, comment: string) {
  const session = await getSession();
  const { error } = await supabase.from('feedback_responses').insert({
    user_id: session?.user.id ?? null,
    score,
    comment: comment || null,
    page_url: 'mobile-app',
  });
  if (error) throw error;
}

/** Suggested price formula — mirrors the web marketplace. */
const SERVICE_ADDONS: Record<string, number> = { Apostille: 30, 'Loan Signing': 50, 'Real Estate': 40 };
export function calculateSuggestedPrice(services: string[], signatures: number, preference: string) {
  let price = 15;
  price += (Number(signatures) || 0) * 5;
  if (preference === 'Mobile') price += 25;
  services.forEach(s => { price += SERVICE_ADDONS[s] || 0; });
  return price;
}

export type NewJob = {
  services: string[];
  signatures: number;
  notary_preference: string;
  location_address: string;
  location_lat?: number | null;
  location_lng?: number | null;
  date_time?: string | null;
  notes?: string | null;
  starting_price: number;
  suggested_price: number;
};

/** Insert a new customer job. Returns the created row id. */
export async function createJob(job: NewJob): Promise<string> {
  const session = await getSession();
  const { data, error } = await supabase.from('jobs').insert({
    customer_id: session?.user.id ?? null,
    service_type: job.services[0] || 'Other',
    services: job.services,
    signatures: job.signatures,
    notary_preference: job.notary_preference,
    location_address: job.location_address,
    location_lat: job.location_lat ?? null,
    location_lng: job.location_lng ?? null,
    date_time: job.date_time ?? null,
    notes: job.notes ?? null,
    starting_price: job.starting_price,
    suggested_price: job.suggested_price,
    status: 'open',
  }).select('id').single();
  if (error) throw error;
  return data.id;
}

/** Jobs posted by the current customer. */
export async function fetchMyJobs(): Promise<Job[]> {
  const session = await getSession();
  if (!session) return [];
  const { data, error } = await supabase
    .from('jobs')
    .select('id,service_type,services,signatures,notary_preference,location_address,location_lat,location_lng,date_time,notes,starting_price,suggested_price,status,accepted_bid_id,proof_photo_path')
    .eq('customer_id', session.user.id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

/** Count bids per job id (one query). */
export async function fetchBidCounts(jobIds: string[]): Promise<Record<string, number>> {
  if (!jobIds.length) return {};
  const { data } = await supabase.from('bids').select('job_id').in('job_id', jobIds);
  const counts: Record<string, number> = {};
  (data ?? []).forEach((b: any) => { counts[b.job_id] = (counts[b.job_id] || 0) + 1; });
  return counts;
}

export type Bid = {
  id: string;
  job_id: string;
  notary_id: string;
  price: number;
  message?: string | null;
  status?: string;
  created_at?: string;
  notary_name?: string;
  notary_rating?: number;
  notary_reviews?: number;
};

/** All bids on a job, joined with notary profile, cheapest first. */
export async function fetchBidsForJob(jobId: string): Promise<Bid[]> {
  const { data, error } = await supabase
    .from('bids')
    .select('id,job_id,notary_id,price,message,status,created_at, profiles:notary_id(full_name,rating,reviews_count)')
    .eq('job_id', jobId)
    .order('price', { ascending: true });
  if (error) throw error;
  return (data ?? []).map((b: any) => ({
    id: b.id, job_id: b.job_id, notary_id: b.notary_id, price: b.price,
    message: b.message, status: b.status, created_at: b.created_at,
    notary_name: b.profiles?.full_name || 'Notary',
    notary_rating: b.profiles?.rating ?? 5.0,
    notary_reviews: b.profiles?.reviews_count ?? 0,
  }));
}

/** Customer accepts a bid: mark it accepted, others lost, link on the job. */
export async function acceptBidCustomer(jobId: string, bidId: string) {
  await supabase.from('jobs').update({ status: 'accepted', accepted_bid_id: bidId }).eq('id', jobId);
  await supabase.from('bids').update({ status: 'accepted' }).eq('id', bidId);
  await supabase.from('bids').update({ status: 'lost' }).eq('job_id', jobId).neq('id', bidId);
}

/** Notary withdraws their pending bid. */
export async function withdrawBid(bidId: string) {
  const { error } = await supabase.from('bids').update({ status: 'cancelled' }).eq('id', bidId);
  if (error) throw error;
}

/** The current notary's bids, joined with the job summary. */
export async function fetchMyBids(): Promise<Array<Bid & { job?: Job }>> {
  const session = await getSession();
  if (!session) return [];
  const { data, error } = await supabase
    .from('bids')
    .select('id,job_id,notary_id,price,message,status,created_at, jobs:job_id(id,service_type,services,location_address,date_time,status,starting_price,accepted_bid_id)')
    .eq('notary_id', session.user.id)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return (data ?? []).map((b: any) => ({
    id: b.id, job_id: b.job_id, notary_id: b.notary_id, price: b.price,
    message: b.message, status: b.status, created_at: b.created_at,
    job: b.jobs || undefined,
  }));
}

export type ChatMessage = {
  id: string;
  job_id: string;
  sender_id: string;
  recipient_id: string;
  content: string;
  read_at?: string | null;
  created_at: string;
};

export type Thread = {
  jobId: string;
  otherId: string | null;
  otherName: string;
  last: string;
  lastAt: string | null;
  unread: number;
};

/** Build message threads (one per job) from the current user's messages. */
export async function fetchThreads(): Promise<Thread[]> {
  const session = await getSession();
  if (!session) return [];
  const me = session.user.id;
  const { data, error } = await supabase
    .from('messages')
    .select('id,job_id,sender_id,recipient_id,content,read_at,created_at')
    .or(`sender_id.eq.${me},recipient_id.eq.${me}`)
    .order('created_at', { ascending: true });
  if (error) throw error;
  const byJob = new Map<string, Thread>();
  (data ?? []).forEach((m: any) => {
    const otherId = m.sender_id === me ? m.recipient_id : m.sender_id;
    const cur = byJob.get(m.job_id) || { jobId: m.job_id, otherId, otherName: 'Conversation', last: '', lastAt: null, unread: 0 };
    cur.last = m.content;
    cur.lastAt = m.created_at;
    cur.otherId = otherId;
    if (m.recipient_id === me && !m.read_at) cur.unread += 1;
    byJob.set(m.job_id, cur);
  });
  const threads = Array.from(byJob.values());
  // Resolve display names in one query.
  const ids = Array.from(new Set(threads.map(t => t.otherId).filter(Boolean))) as string[];
  if (ids.length) {
    const { data: profs } = await supabase.from('profiles').select('id,full_name,business_name').in('id', ids);
    const nameById = new Map((profs ?? []).map((p: any) => [p.id, p.business_name || p.full_name || 'Conversation']));
    threads.forEach(t => { if (t.otherId) t.otherName = nameById.get(t.otherId) || t.otherName; });
  }
  return threads.sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || ''));
}

export async function fetchMessages(jobId: string): Promise<ChatMessage[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id,job_id,sender_id,recipient_id,content,read_at,created_at')
    .eq('job_id', jobId)
    .order('created_at', { ascending: true });
  if (error) throw error;
  return data ?? [];
}

export async function sendMessage(jobId: string, recipientId: string, content: string) {
  const session = await getSession();
  if (!session) throw new Error('Not signed in');
  const { error } = await supabase.from('messages').insert({
    job_id: jobId, sender_id: session.user.id, recipient_id: recipientId, content,
  });
  if (error) throw error;
}

export async function markThreadRead(jobId: string) {
  const session = await getSession();
  if (!session) return;
  await supabase.from('messages').update({ read_at: new Date().toISOString() })
    .eq('job_id', jobId).eq('recipient_id', session.user.id).is('read_at', null);
}

export async function currentUserId(): Promise<string | null> {
  const session = await getSession();
  return session?.user.id ?? null;
}

export type Notification = {
  id: string;
  user_id: string;
  type?: string;
  title: string;
  body?: string | null;
  link_target?: string | null;
  is_read?: boolean;
  created_at: string;
};

export async function fetchNotifications(): Promise<Notification[]> {
  const session = await getSession();
  if (!session) return [];
  const { data, error } = await supabase
    .from('notifications')
    .select('id,user_id,type,title,body,link_target,is_read,created_at')
    .eq('user_id', session.user.id)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function unreadNotifCount(): Promise<number> {
  const session = await getSession();
  if (!session) return 0;
  const { count } = await supabase
    .from('notifications')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', session.user.id)
    .eq('is_read', false);
  return count ?? 0;
}

export async function markNotifRead(id: string) {
  await supabase.from('notifications').update({ is_read: true }).eq('id', id);
}

export async function markAllNotifRead() {
  const session = await getSession();
  if (!session) return;
  await supabase.from('notifications').update({ is_read: true }).eq('user_id', session.user.id).eq('is_read', false);
}

export async function placeBid(jobId: string, price: number, message: string) {
  const session = await getSession();
  if (!session) throw new Error('Not signed in');
  const { error } = await supabase.from('bids').insert({
    job_id: jobId, notary_id: session.user.id, price, message: message || null, status: 'pending',
  });
  if (error) throw error;
}
