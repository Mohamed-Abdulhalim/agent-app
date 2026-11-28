import { useCallback, useEffect, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, Memory } from '../api';
import { getCache, setCache } from '../store';
import { colors, fonts } from '../theme';
import { Button, Card, Empty, Eyebrow, Field, Icon, IconName, Notice, Scale, Select, Serif, Sheet } from '../ui';

const CATEGORIES = ['money', 'work', 'deadline', 'person', 'project', 'preference', 'other'] as const;
const LABEL: Record<string, string> = {
  money: 'Money',
  work: 'Work',
  deadline: 'Deadlines',
  person: 'People',
  project: 'Projects',
  preference: 'Preferences',
  other: 'Other',
};
const ICON: Record<string, IconName> = {
  money: 'dollar-sign',
  work: 'briefcase',
  deadline: 'flag',
  person: 'user',
  project: 'layers',
  preference: 'sliders',
  other: 'bookmark',
};

export function MemoryScreen(props: { refreshKey: number }) {
  const [list, setList] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [fact, setFact] = useState('');
  const [category, setCategory] = useState('Other');
  const [saving, setSaving] = useState(false);

  const apply = (l: Memory[]) => {
    setList(l);
    setCache('memories', l).catch(() => undefined);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      apply(await api.memories());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load memories.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getCache<Memory[]>('memories').then((c) => c && setList(c.value));
    load();
  }, [load, props.refreshKey]);

  const save = async () => {
    if (!fact.trim()) return;
    setSaving(true);
    try {
      const key = Object.keys(LABEL).find((k) => LABEL[k] === category) || 'other';
      apply(await api.addMemory(fact.trim(), key));
      setFact('');
      setAdding(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save it.');
    } finally {
      setSaving(false);
    }
  };

  const remove = (m: Memory) => {
    Alert.alert('Forget this?', m.fact, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Forget',
        style: 'destructive',
        onPress: async () => {
          try {
            apply(await api.deleteMemory(m.id));
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not delete it.');
          }
        },
      },
    ]);
  };

  const groups = CATEGORIES.map((c) => ({ c, items: list.filter((m) => (CATEGORIES as readonly string[]).includes(m.category || '') ? m.category === c : c === 'other') })).filter((g) => g.items.length);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={st.scroll}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}
      >
        <Eyebrow>{`${list.length} things your agent knows`}</Eyebrow>
        <View style={st.head}>
          <Serif size={40}>Memory</Serif>
          <Scale onPress={() => setAdding(true)} style={st.add}>
            <Icon name="plus" size={20} color={colors.bg} />
          </Scale>
        </View>
        {error && <Notice text={error} onRetry={load} />}
        {groups.length === 0 && !loading ? (
          <Empty icon="cpu" title="Nothing saved yet" text="Tell the agent something worth keeping, or add it here. Both the app and Telegram use these." />
        ) : (
          groups.map((g) => (
            <Card key={g.c}>
              <View style={st.groupHead}>
                <Icon name={ICON[g.c]} size={15} color={colors.accent} />
                <Eyebrow>{LABEL[g.c]}</Eyebrow>
              </View>
              {g.items.map((m, i) => (
                <View key={m.id} style={[st.item, i > 0 && st.itemLine]}>
                  <Text style={st.fact}>{m.fact}</Text>
                  <Scale onPress={() => remove(m)} style={st.x}>
                    <Icon name="x" size={14} color={colors.muted} />
                  </Scale>
                </View>
              ))}
            </Card>
          ))
        )}
      </ScrollView>
      <Sheet visible={adding} title="Remember this" onClose={() => setAdding(false)}>
        <Field label="Fact" value={fact} onChangeText={setFact} placeholder="Bishoy prefers WhatsApp over email" multiline />
        <Select label="Category" icon="tag" value={category} options={CATEGORIES.map((c) => LABEL[c])} onChange={setCategory} />
        <Button label="Save" icon="check" onPress={save} busy={saving} disabled={!fact.trim()} />
      </Sheet>
    </View>
  );
}

const st = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 120 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, marginBottom: 20 },
  add: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  groupHead: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  item: { flexDirection: 'row', alignItems: 'flex-start', gap: 10, paddingVertical: 10 },
  itemLine: { borderTopWidth: 1, borderTopColor: colors.line },
  fact: { flex: 1, color: colors.text, fontFamily: fonts.medium, fontSize: 15, lineHeight: 21 },
  x: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHi },
});
