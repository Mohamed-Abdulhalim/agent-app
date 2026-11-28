import { LinearGradient } from 'expo-linear-gradient';
import { useCallback, useEffect, useState } from 'react';
import { Linking, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, Home, Reminder } from '../api';
import { ago, egp, num, pct } from '../format';
import { reminderState, sortReminders } from '../reminders';
import { getCache, setCache } from '../store';
import { colors, fonts } from '../theme';
import { Card, Eyebrow, FadeIn, Icon, IconName, Notice, Scale, Serif, Skeleton } from '../ui';

function greeting(): string {
  const h = new Date().getHours();
  if (h < 5) return 'Late night';
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function Stat(props: { label: string; value: string; sub?: string; subTone?: string }) {
  return (
    <View style={st.stat}>
      <Text style={st.statLabel}>{props.label}</Text>
      <Text style={st.statValue} numberOfLines={1} adjustsFontSizeToFit>
        {props.value}
      </Text>
      {props.sub ? <Text style={[st.statSub, props.subTone ? { color: props.subTone } : null]}>{props.sub}</Text> : null}
    </View>
  );
}

function Row(props: { icon: IconName; label: string; value: string; tone?: string }) {
  return (
    <View style={st.row}>
      <Icon name={props.icon} size={15} color={colors.muted} />
      <Text style={st.rowLabel}>{props.label}</Text>
      <Text style={[st.rowValue, props.tone ? { color: props.tone } : null]}>{props.value}</Text>
    </View>
  );
}

export function HomeScreen(props: { onOpenReminders: () => void; onAsk: (text: string) => void; refreshKey: number }) {
  const [home, setHome] = useState<Home | null>(null);
  const [at, setAt] = useState<number | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [h, r] = await Promise.allSettled([api.home(), api.reminders()]);
    if (h.status === 'fulfilled') {
      setHome(h.value);
      setAt(Date.now());
      setCache('home', h.value).catch(() => undefined);
    } else {
      setError(h.reason instanceof Error ? h.reason.message : 'Could not load your day.');
    }
    if (r.status === 'fulfilled') {
      setReminders(r.value);
      setCache('reminders', r.value).catch(() => undefined);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    (async () => {
      const [ch, cr] = await Promise.all([getCache<Home>('home'), getCache<Reminder[]>('reminders')]);
      if (ch) {
        setHome(ch.value);
        setAt(ch.at);
      }
      if (cr) setReminders(cr.value);
      load();
    })();
  }, [load, props.refreshKey]);

  const d = home?.data;
  const m = d?.money;
  const w = d?.weather;
  const salaryEgp = m?.gbpEgp && home ? m.gbpEgp * home.salaryGbp : null;
  const slcUsd = m?.slc && home ? m.slc.usd * home.slcHolding : null;
  const slcEgp = slcUsd != null && m?.usdEgp ? slcUsd * m.usdEgp : null;
  const upcoming = sortReminders(reminders).filter((r) => {
    const s = reminderState(r);
    return !s.expired && !s.done;
  }).slice(0, 3);
  const important = (d?.inbox?.emails || []).filter((e) => e.unread || e.important).slice(0, 3);
  const jobs = (d?.jobs || []).slice(0, 3);

  return (
    <ScrollView
      contentContainerStyle={st.scroll}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={colors.accent} colors={[colors.accent]} progressBackgroundColor={colors.surface} />}
    >
      <LinearGradient colors={['rgba(200,180,138,0.08)', 'rgba(11,11,12,0)']} style={st.glow} pointerEvents="none" />
      <Eyebrow>{d?.day ? `${d.day.label} · ${d.day.type}` : 'Your day'}</Eyebrow>
      <Serif size={40} style={{ marginTop: 6 }}>{greeting()}, Mohamed</Serif>
      <Text style={st.updated}>{at ? `Updated ${ago(at)}${loading ? ' · refreshing' : ''}` : loading ? 'Loading your day…' : 'Pull down to load'}</Text>

      {error && <Notice text={error} onRetry={load} />}
      {d?.errors?.length ? <Notice kind="info" text={`Some sources did not answer: ${d.errors.join(', ')}`} /> : null}

      {!home ? (
        <Card>
          <Skeleton width={70} height={10} />
          <Skeleton width={150} height={12} style={{ marginTop: 18 }} />
          <Skeleton width={200} height={34} radius={10} style={{ marginTop: 10 }} />
          <Skeleton width={'80%'} height={12} style={{ marginTop: 12 }} />
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 22 }}>
            <Skeleton width={'45%'} height={40} radius={10} />
            <Skeleton width={'45%'} height={40} radius={10} />
          </View>
          <View style={{ flexDirection: 'row', gap: 12, marginTop: 12 }}>
            <Skeleton width={'45%'} height={40} radius={10} />
            <Skeleton width={'45%'} height={40} radius={10} />
          </View>
        </Card>
      ) : (
      <FadeIn index={0}>
      <Card>
        <View style={st.cardHead}>
          <Eyebrow>Money</Eyebrow>
          <Scale onPress={() => props.onAsk('Is now a good time to buy USDT on P2P?')}>
            <Text style={st.link}>Ask about it</Text>
          </Scale>
        </View>
        <Text style={st.heroLabel}>USDT on Binance P2P</Text>
        <Text style={st.hero}>{num(m?.p2pBest)} <Text style={st.heroUnit}>EGP</Text></Text>
        <Text style={st.heroSub}>
          Median {num(m?.p2pMedian)} · Official {num(m?.usdEgp)} · Premium {pct(m?.p2pPremiumPct)}
        </Text>
        <View style={st.statGrid}>
          <Stat label={`Salary £${home?.salaryGbp ?? 280}`} value={egp(salaryEgp)} sub={m?.gbpEgp ? `1 GBP = ${num(m.gbpEgp)}` : undefined} />
          <Stat
            label="Your SLC"
            value={egp(slcEgp)}
            sub={m?.slc ? `$${num(slcUsd, 0)} · ${pct(m.slc.change24h)}` : undefined}
            subTone={m?.slc?.change24h == null ? undefined : m.slc.change24h >= 0 ? colors.up : colors.down}
          />
          <Stat label="Gold 24K / g" value={egp(m?.gold?.g24)} />
          <Stat label="Gold 21K / g" value={egp(m?.gold?.g21)} />
        </View>
      </Card>
      </FadeIn>
      )}

      {w && (
        <FadeIn index={1}>
        <Card>
          <View style={st.cardHead}>
            <Eyebrow>{`Weather · ${w.place}`}</Eyebrow>
            <Text style={[st.pill, { color: w.dress.startsWith('heavier') ? colors.info : w.dress.startsWith('lighter') ? colors.accent : colors.textDim }]}>
              {w.dress === 'unknown' ? 'No comparison' : `Dress ${w.dress}`}
            </Text>
          </View>
          <Text style={st.hero}>
            {w.max}° <Text style={st.heroUnit}>/ {w.min}°</Text>
          </Text>
          <Text style={st.heroSub}>Feels {w.feelsMin}° to {w.feelsMax}°</Text>
          <Row icon="sunrise" label="Morning feels" value={w.morningFeels == null ? '–' : `${w.morningFeels}°`} />
          <Row icon="sunset" label="Evening feels" value={w.eveningFeels == null ? '–' : `${w.eveningFeels}°`} />
          <Row icon="cloud-rain" label="Rain chance" value={w.rainPct == null ? '–' : `${w.rainPct}%`} />
          <Row icon="wind" label="Wind" value={w.windMax == null ? '–' : `${w.windMax} km/h`} />
          {w.tomorrow && <Row icon="calendar" label="Tomorrow" value={`${w.tomorrow.max}° / ${w.tomorrow.min}°${w.tomorrow.rainPct ? ` · rain ${w.tomorrow.rainPct}%` : ''}`} />}
        </Card>
        </FadeIn>
      )}

      <FadeIn index={2}>
      <Card>
        <View style={st.cardHead}>
          <Eyebrow>Coming up</Eyebrow>
          <Scale onPress={props.onOpenReminders}>
            <Text style={st.link}>All reminders</Text>
          </Scale>
        </View>
        {upcoming.length === 0 ? (
          <Text style={st.muted}>Nothing due. Add reminders from the Reminders tab or just ask the agent.</Text>
        ) : (
          upcoming.map((r) => {
            const s = reminderState(r);
            return (
              <View key={r.id} style={st.item}>
                <View style={[st.dot, { backgroundColor: s.late >= 0 ? colors.accent : colors.lineStrong }]} />
                <View style={{ flex: 1 }}>
                  <Text style={st.itemTitle}>{r.text}</Text>
                  <Text style={[st.itemSub, s.late > 0 && { color: colors.down }]}>{s.status}</Text>
                </View>
              </View>
            );
          })
        )}
      </Card>
      </FadeIn>

      {d?.inbox && (
        <FadeIn index={3}>
        <Card>
          <View style={st.cardHead}>
            <Eyebrow>{`Inbox · ${d.inbox.unread} unread`}</Eyebrow>
            <Scale onPress={() => props.onAsk('What in my inbox needs me today?')}>
              <Text style={st.link}>Triage it</Text>
            </Scale>
          </View>
          {important.length === 0 ? (
            <Text style={st.muted}>Nothing unread or important in the last 24 hours.</Text>
          ) : (
            important.map((e) => (
              <View key={e.id} style={st.item}>
                <View style={[st.dot, { backgroundColor: e.important ? colors.accent : colors.info }]} />
                <View style={{ flex: 1 }}>
                  <Text style={st.itemTitle} numberOfLines={1}>{e.subject}</Text>
                  <Text style={st.itemSub} numberOfLines={1}>{e.from}</Text>
                </View>
              </View>
            ))
          )}
        </Card>
        </FadeIn>
      )}

      {jobs.length > 0 && (
        <FadeIn index={4}>
        <Card>
          <Eyebrow style={{ marginBottom: 12 }}>Fresh roles</Eyebrow>
          {jobs.map((j) => (
            <Scale key={j.url} onPress={() => Linking.openURL(j.url).catch(() => undefined)} style={st.item}>
              <View style={[st.dot, { backgroundColor: j.isNew ? colors.up : colors.lineStrong }]} />
              <View style={{ flex: 1 }}>
                <Text style={st.itemTitle} numberOfLines={1}>{j.title}</Text>
                <Text style={st.itemSub} numberOfLines={1}>
                  {[j.company, j.location, j.salary].filter(Boolean).join(' · ')}
                </Text>
              </View>
              <Icon name="arrow-up-right" size={16} color={colors.muted} />
            </Scale>
          ))}
        </Card>
        </FadeIn>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 120 },
  glow: { position: 'absolute', top: 0, left: 0, right: 0, height: 320 },
  updated: { color: colors.muted, fontFamily: fonts.medium, fontSize: 13, marginTop: 8, marginBottom: 20 },
  cardHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 },
  link: { color: colors.accent, fontFamily: fonts.bold, fontSize: 13 },
  pill: { fontFamily: fonts.bold, fontSize: 12 },
  heroLabel: { color: colors.textDim, fontFamily: fonts.semibold, fontSize: 13, marginBottom: 4 },
  hero: { color: colors.text, fontFamily: fonts.heavy, fontSize: 38, letterSpacing: -1, fontVariant: ['tabular-nums'] },
  heroUnit: { color: colors.muted, fontFamily: fonts.bold, fontSize: 18 },
  heroSub: { color: colors.textDim, fontFamily: fonts.medium, fontSize: 13, marginTop: 4, marginBottom: 14 },
  statGrid: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -5 },
  stat: { width: '50%', padding: 5 },
  statLabel: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 12, marginBottom: 4 },
  statValue: { color: colors.text, fontFamily: fonts.bold, fontSize: 17, letterSpacing: -0.2, fontVariant: ['tabular-nums'] },
  statSub: { color: colors.muted, fontFamily: fonts.medium, fontSize: 11, marginTop: 2 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 9, borderTopWidth: 1, borderTopColor: colors.line },
  rowLabel: { flex: 1, color: colors.textDim, fontFamily: fonts.medium, fontSize: 14, marginLeft: 10 },
  rowValue: { color: colors.text, fontFamily: fonts.bold, fontSize: 14, fontVariant: ['tabular-nums'] },
  item: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 9 },
  dot: { width: 8, height: 8, borderRadius: 4 },
  itemTitle: { color: colors.text, fontFamily: fonts.semibold, fontSize: 15 },
  itemSub: { color: colors.muted, fontFamily: fonts.medium, fontSize: 12, marginTop: 2 },
  muted: { color: colors.muted, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20 },
});
