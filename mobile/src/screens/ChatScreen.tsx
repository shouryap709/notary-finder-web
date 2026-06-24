import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useNavigation, useRoute } from '@react-navigation/native';
import { FONT } from '../theme';
import { useTheme } from '../ThemeContext';
import { fetchMessages, sendMessage, markThreadRead, currentUserId, supabase, ChatMessage } from '../lib/supabase';

export default function ChatScreen() {
  const { colors, radius } = useTheme();
  const nav = useNavigation<any>();
  const route = useRoute<any>();
  const { jobId, otherId, otherName } = route.params;
  const styles = useMemo(() => makeStyles(colors, radius), [colors, radius]);
  const [me, setMe] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState('');
  const listRef = useRef<FlatList>(null);

  useEffect(() => { nav.setOptions({ title: otherName || 'Chat' }); }, [nav, otherName]);
  useEffect(() => { currentUserId().then(setMe); }, []);

  const load = useCallback(async () => {
    try { setMessages(await fetchMessages(jobId)); markThreadRead(jobId); } catch {}
  }, [jobId]);

  // Realtime subscribe for new messages in this thread.
  useFocusEffect(useCallback(() => {
    load();
    const ch = supabase
      .channel('chat:' + jobId)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages', filter: 'job_id=eq.' + jobId }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [jobId, load]));

  useEffect(() => {
    if (messages.length) setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 80);
  }, [messages.length]);

  async function send() {
    const body = text.trim();
    if (!body || !otherId) return;
    setText('');
    try { await sendMessage(jobId, otherId, body); await load(); } catch {}
  }

  return (
    <SafeAreaView style={styles.safe} edges={['bottom']}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={i => i.id}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const mine = item.sender_id === me;
            return (
              <View style={[styles.bubbleRow, mine ? styles.rowRight : styles.rowLeft]}>
                <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleOther]}>
                  <Text style={[styles.bubbleText, mine ? styles.textMine : styles.textOther]}>{item.content}</Text>
                </View>
              </View>
            );
          }}
        />
        <View style={styles.inputBar}>
          <TextInput style={styles.input} value={text} onChangeText={setText} placeholder="Message…" placeholderTextColor={colors.muted} multiline />
          <TouchableOpacity style={styles.sendBtn} onPress={send} activeOpacity={0.8}>
            <Text style={styles.sendText}>Send</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const makeStyles = (colors: any, radius: any) => StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.bg },
  list: { padding: 14 },
  bubbleRow: { marginBottom: 8, flexDirection: 'row' },
  rowRight: { justifyContent: 'flex-end' },
  rowLeft: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '78%', paddingHorizontal: 13, paddingVertical: 9, borderRadius: 16 },
  bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleOther: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderBottomLeftRadius: 4 },
  bubbleText: { fontSize: 14, fontFamily: FONT },
  textMine: { color: colors.primaryText },
  textOther: { color: colors.text },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', padding: 10, borderTopWidth: 1, borderTopColor: colors.line, gap: 8 },
  input: { flex: 1, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, paddingHorizontal: 14, paddingVertical: 10, maxHeight: 100, fontSize: 14, color: colors.text, fontFamily: FONT },
  sendBtn: { backgroundColor: colors.primary, borderRadius: radius.md, paddingHorizontal: 16, paddingVertical: 11 },
  sendText: { color: colors.primaryText, fontWeight: '600', fontSize: 13, fontFamily: FONT },
});
