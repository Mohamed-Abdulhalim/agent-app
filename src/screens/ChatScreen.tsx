import * as Clipboard from 'expo-clipboard';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
import { api, Message } from '../api';
import { getCache, setCache } from '../store';
import { colors, fonts } from '../theme';
import { Empty, FadeIn, Icon, Notice, Scale, tap, TypingDots } from '../ui';

const SUGGESTIONS = ['Rates now', 'Anything urgent in my inbox?', 'What are my reminders?', 'Should I dress heavier today?', 'Any new remote roles for me?'];

type Item = Message & { pending?: boolean; failed?: boolean };

export function ChatScreen(props: { draft: string | null; onDraftUsed: () => void }) {
  const [items, setItems] = useState<Item[]>([]);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<number | null>(null);
  const tempId = useRef(-1);

  const loadHistory = useCallback(async () => {
    try {
      const list = await api.history();
      setItems(list);
      setCache('chat', list).catch(() => undefined);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load the chat.');
    }
  }, []);

  useEffect(() => {
    getCache<Message[]>('chat').then((c) => c && setItems(c.value));
    loadHistory();
  }, [loadHistory]);

  const send = useCallback(
    async (raw: string) => {
      const msg = raw.trim();
      if (!msg || busy) return;
      tap();
      setText('');
      setError(null);
      setBusy(true);
      const now = new Date().toISOString();
      const mine: Item = { id: tempId.current--, role: 'user', text: msg, at: now };
      const wait: Item = { id: tempId.current--, role: 'assistant', text: '', at: now, pending: true };
      setItems((prev) => [...prev, mine, wait]);
      try {
        const res = await api.chat(msg);
        setItems((prev) => {
          const next = prev.map((i) => (i.id === wait.id ? { ...i, text: res.reply, pending: false } : i));
          setCache('chat', next.filter((i) => !i.pending && !i.failed)).catch(() => undefined);
          return next;
        });
      } catch (e) {
        const why = e instanceof Error ? e.message : 'Something went wrong.';
        setItems((prev) => prev.map((i) => (i.id === wait.id ? { ...i, text: why, pending: false, failed: true } : i)));
      } finally {
        setBusy(false);
      }
    },
    [busy],
  );

  useEffect(() => {
    if (props.draft) {
      const d = props.draft;
      props.onDraftUsed();
      send(d);
    }
  }, [props.draft, props.onDraftUsed, send]);

  const copy = (m: Item) => {
    Clipboard.setStringAsync(m.text).catch(() => undefined);
    setCopied(m.id);
    setTimeout(() => setCopied((c) => (c === m.id ? null : c)), 1500);
  };

  const data = [...items].reverse();

  return (
    <View style={{ flex: 1 }}>
      {error && (
        <View style={{ paddingHorizontal: 16, paddingTop: 8 }}>
          <Notice text={error} onRetry={loadHistory} />
        </View>
      )}
      {items.length === 0 ? (
        <View style={st.emptyWrap}>
          <Empty icon="message-circle" title="Ask your agent anything" text="Live rates, your inbox, reminders, memories. It uses the same brain as your Telegram bot." />
        </View>
      ) : (
      <FlatList
        style={{ flex: 1 }}
        inverted
        data={data}
        keyExtractor={(i) => String(i.id)}
        contentContainerStyle={st.list}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => {
          const mine = item.role === 'user';
          return (
            <FadeIn distance={8} style={[st.bubbleWrap, mine ? st.right : st.left]}>
              <Scale
                onLongPress={() => !item.pending && copy(item)}
                style={[st.bubble, mine ? st.mine : st.theirs, item.failed && st.failed]}
              >
                {item.pending ? (
                  <View style={st.thinking}>
                    <TypingDots />
                    <Text style={st.thinkingText}>Checking live data</Text>
                  </View>
                ) : (
                  <Text selectable style={[st.text, mine && st.textMine, item.failed && { color: colors.down }]}>{item.text}</Text>
                )}
              </Scale>
              {copied === item.id && <Text style={st.copied}>Copied</Text>}
              {item.failed && (
                <Scale onPress={() => {
                  const idx = items.findIndex((i) => i.id === item.id);
                  const q = idx > 0 ? items[idx - 1].text : '';
                  setItems((prev) => prev.filter((i) => i.id !== item.id && !(i.id === items[idx - 1]?.id)));
                  if (q) send(q);
                }}>
                  <Text style={st.retry}>Tap to retry</Text>
                </Scale>
              )}
            </FadeIn>
          );
        }}
      />
      )}
      {items.length < 3 && !busy && (
        <FlatList
          horizontal
          style={st.chipRow}
          data={SUGGESTIONS}
          keyExtractor={(s) => s}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={st.chips}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Scale onPress={() => send(item)} style={st.chip}>
              <Text style={st.chipText}>{item}</Text>
            </Scale>
          )}
        />
      )}
      <View style={st.composer}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Message your agent"
          placeholderTextColor={colors.muted}
          selectionColor={colors.accent}
          multiline
          style={st.input}
        />
        <Scale onPress={() => send(text)} disabled={!text.trim() || busy} style={st.send}>
          {busy ? <ActivityIndicator color={colors.onPrimary} /> : <Icon name="arrow-up" size={20} color={colors.onPrimary} />}
        </Scale>
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  list: { paddingHorizontal: 16, paddingVertical: 16, flexGrow: 1 },
  bubbleWrap: { marginVertical: 5, maxWidth: '86%' },
  left: { alignSelf: 'flex-start' },
  right: { alignSelf: 'flex-end', alignItems: 'flex-end' },
  bubble: { borderRadius: 20, paddingHorizontal: 15, paddingVertical: 11 },
  mine: { backgroundColor: colors.userBubble, borderBottomRightRadius: 6 },
  textMine: { color: colors.userText },
  theirs: { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderBottomLeftRadius: 6 },
  failed: { borderColor: `${colors.down}55` },
  text: { color: colors.text, fontFamily: fonts.medium, fontSize: 15, lineHeight: 22 },
  thinking: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  thinkingText: { color: colors.muted, fontFamily: fonts.medium, fontSize: 14 },
  copied: { color: colors.accent, fontFamily: fonts.bold, fontSize: 11, marginTop: 4, marginHorizontal: 6 },
  retry: { color: colors.down, fontFamily: fonts.bold, fontSize: 12, marginTop: 4, marginHorizontal: 6 },
  emptyWrap: { flex: 1, justifyContent: 'center' },
  chipRow: { flexGrow: 0, flexShrink: 0 },
  chips: { paddingHorizontal: 16, paddingBottom: 10, gap: 8, alignItems: 'center' },
  chip: { backgroundColor: colors.surfaceHi, borderWidth: 1, borderColor: colors.line, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 9 },
  chipText: { color: colors.textDim, fontFamily: fonts.semibold, fontSize: 13 },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 10, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 10, borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg },
  input: {
    flex: 1,
    maxHeight: 130,
    minHeight: 48,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 24,
    paddingHorizontal: 18,
    paddingTop: 13,
    paddingBottom: 13,
    color: colors.text,
    fontFamily: fonts.medium,
    fontSize: 15,
  },
  send: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
});
