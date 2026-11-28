import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, Reminder } from '../api';
import { hourLabel, MONTHS, ordinal, shortDate, WEEKDAYS } from '../format';
import { reminderState, sortReminders, ymd } from '../reminders';
import { getCache, setCache } from '../store';
import { colors, fonts } from '../theme';
import { Button, Card, Empty, Eyebrow, Field, Icon, Notice, Scale, Select, Serif, Sheet } from '../ui';

const KINDS = ['Every month', 'Every week', 'Every day', 'One time'] as const;
const KIND_VALUE: Record<(typeof KINDS)[number], Reminder['kind']> = {
  'Every month': 'monthly',
  'Every week': 'weekly',
  'Every day': 'daily',
  'One time': 'once',
};
const DAYS_OF_MONTH = Array.from({ length: 31 }, (_, i) => `${ordinal(i + 1)} of the month`);
const HOURS = Array.from({ length: 24 }, (_, i) => hourLabel(i));

function nextDates(count: number): { label: string; value: string }[] {
  const out: { label: string; value: string }[] = [];
  const base = new Date();
  for (let i = 0; i < count; i++) {
    const d = new Date(base.getFullYear(), base.getMonth(), base.getDate() + i);
    const label = i === 0 ? `Today · ${shortDate(d)}` : i === 1 ? `Tomorrow · ${shortDate(d)}` : `${shortDate(d)} ${d.getFullYear()}`;
    out.push({ label, value: ymd(d) });
  }
  return out;
}

function AddSheet(props: { visible: boolean; onClose: () => void; onSaved: (list: Reminder[]) => void }) {
  const [text, setText] = useState('');
  const [kind, setKind] = useState<(typeof KINDS)[number]>('Every month');
  const [dom, setDom] = useState(DAYS_OF_MONTH[0]);
  const [weekday, setWeekday] = useState(WEEKDAYS[0]);
  const dates = useMemo(() => nextDates(180), [props.visible]);
  const [date, setDate] = useState(dates[1]?.label || dates[0].label);
  const [hour, setHour] = useState(hourLabel(9));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (props.visible) {
      setText('');
      setError(null);
    }
  }, [props.visible]);

  const save = async () => {
    const k = KIND_VALUE[kind];
    if (!text.trim()) {
      setError('Write what to remind you about.');
      return;
    }
    const day = k === 'monthly' ? DAYS_OF_MONTH.indexOf(dom) + 1 : k === 'weekly' ? WEEKDAYS.indexOf(weekday) : 0;
    const dateValue = k === 'once' ? dates.find((d) => d.label === date)?.value || '' : '';
    setBusy(true);
    setError(null);
    try {
      const list = await api.addReminder({ text: text.trim(), kind: k, day, date: dateValue, hour: HOURS.indexOf(hour) });
      props.onSaved(list);
      props.onClose();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not save the reminder.');
    } finally {
      setBusy(false);
    }
  };

  const k = KIND_VALUE[kind];
  return (
    <Sheet visible={props.visible} title="New reminder" onClose={props.onClose}>
      <ScrollView keyboardShouldPersistTaps="handled">
        <Field label="Remind me to" value={text} onChangeText={setText} placeholder="Pay 300 EGP Sohoola installment" multiline />
        <Select label="Repeat" icon="repeat" value={kind} options={KINDS} onChange={(v) => setKind(v as (typeof KINDS)[number])} />
        {k === 'monthly' && <Select label="Day" icon="calendar" value={dom} options={DAYS_OF_MONTH} onChange={setDom} hint="Short months use their last day." />}
        {k === 'weekly' && <Select label="Day" icon="calendar" value={weekday} options={WEEKDAYS} onChange={setWeekday} />}
        {k === 'once' && <Select label="Date" icon="calendar" value={date} options={dates.map((d) => d.label)} onChange={setDate} />}
        <Select
          label="Time (Cairo)"
          icon="clock"
          value={hour}
          options={HOURS}
          onChange={setHour}
          hint={k === 'monthly' || k === 'once' ? 'If you do not tap Paid / Done, it reminds you again for 2 more days.' : undefined}
        />
        {error && <Notice text={error} />}
        <Button label="Save reminder" icon="check" onPress={save} busy={busy} />
      </ScrollView>
    </Sheet>
  );
}

export function RemindersScreen(props: { refreshKey: number }) {
  const [list, setList] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [working, setWorking] = useState<number | null>(null);

  const apply = (l: Reminder[]) => {
    setList(l);
    setCache('reminders', l).catch(() => undefined);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      apply(await api.reminders());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load reminders.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    getCache<Reminder[]>('reminders').then((c) => c && setList(c.value));
    load();
  }, [load, props.refreshKey]);

  const markDone = async (r: Reminder) => {
    const s = reminderState(r);
    setWorking(r.id);
    try {
      apply(await api.doneReminder(r.id, s.period));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not mark it done.');
    } finally {
      setWorking(null);
    }
  };

  const remove = (r: Reminder) => {
    Alert.alert('Delete reminder?', r.text, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setWorking(r.id);
          try {
            apply(await api.deleteReminder(r.id));
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not delete it.');
          } finally {
            setWorking(null);
          }
        },
      },
    ]);
  };

  const sorted = sortReminders(list);

  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={st.scroll}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}
      >
        <Eyebrow>Sent to your Telegram on schedule</Eyebrow>
        <View style={st.head}>
          <Serif size={40}>Reminders</Serif>
          <Scale onPress={() => setAdding(true)} style={st.add}>
            <Icon name="plus" size={20} color={colors.bg} />
          </Scale>
        </View>
        {error && <Notice text={error} onRetry={load} />}
        {sorted.length === 0 && !loading ? (
          <Empty icon="bell" title="No reminders yet" text="Add one here, or tell the agent: remind me to pay X every 1st of the month." />
        ) : (
          sorted.map((r) => {
            const s = reminderState(r);
            const tone = s.done ? colors.up : s.expired ? colors.muted : s.late > 0 ? colors.down : s.late === 0 ? colors.accent : colors.textDim;
            return (
              <Card key={r.id} style={[s.expired && { opacity: 0.55 }]}>
                <View style={st.cardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={st.title}>{r.text}</Text>
                    <Text style={st.schedule}>{s.schedule}</Text>
                  </View>
                  <Scale onPress={() => remove(r)} style={st.trash} disabled={working === r.id}>
                    <Icon name="trash-2" size={16} color={colors.muted} />
                  </Scale>
                </View>
                <View style={st.cardBottom}>
                  <View style={[st.status, { borderColor: `${tone}44`, backgroundColor: `${tone}14` }]}>
                    <Icon name={s.done ? 'check-circle' : s.late > 0 ? 'alert-circle' : 'clock'} size={13} color={tone} />
                    <Text style={[st.statusText, { color: tone }]}>{s.status}</Text>
                  </View>
                  {s.canMark && (
                    <Button
                      label={r.kind === 'monthly' ? `Paid for ${MONTHS[s.due.getMonth()]}` : 'Done'}
                      kind="ghost"
                      icon="check"
                      busy={working === r.id}
                      onPress={() => markDone(r)}
                      style={st.doneButton}
                    />
                  )}
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
      <AddSheet visible={adding} onClose={() => setAdding(false)} onSaved={apply} />
    </View>
  );
}

const st = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 120 },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 6, marginBottom: 20 },
  add: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.accent, alignItems: 'center', justifyContent: 'center' },
  cardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  title: { color: colors.text, fontFamily: fonts.bold, fontSize: 16, lineHeight: 22 },
  schedule: { color: colors.muted, fontFamily: fonts.medium, fontSize: 13, marginTop: 4 },
  trash: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHi },
  cardBottom: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 14, gap: 10 },
  status: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: 12, paddingHorizontal: 10, paddingVertical: 6, flexShrink: 1 },
  statusText: { fontFamily: fonts.bold, fontSize: 12 },
  doneButton: { height: 38, paddingHorizontal: 14 },
});
