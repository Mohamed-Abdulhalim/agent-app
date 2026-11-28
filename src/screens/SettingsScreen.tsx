import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { api } from '../api';
import { DEFAULT_URL, getKey, getUrl, KEY_HEADER, setKey, setUrl } from '../store';
import { colors, fonts } from '../theme';
import { Button, Card, Eyebrow, Field, Notice, Serif } from '../ui';

export function SettingsScreen(props: { onSaved: () => void }) {
  const [url, setUrlState] = useState('');
  const [key, setKeyState] = useState('');
  const [hasKey, setHasKey] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    getUrl().then(setUrlState);
    getKey().then((k) => setHasKey(!!k));
  }, []);

  const saveAndTest = async () => {
    setBusy(true);
    setResult(null);
    try {
      await setUrl(url);
      if (key.trim()) {
        await setKey(key);
        setHasKey(true);
        setKeyState('');
      }
      const list = await api.memories();
      setResult({ ok: true, text: `Connected. Your agent has ${list.length} memories saved.` });
      props.onSaved();
    } catch (e) {
      setResult({ ok: false, text: e instanceof Error ? e.message : 'Connection failed.' });
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={st.scroll} keyboardShouldPersistTaps="handled">
      <Eyebrow>Connection</Eyebrow>
      <Serif size={40} style={{ marginTop: 6, marginBottom: 20 }}>Settings</Serif>
      <Field label="App API URL" value={url} onChangeText={setUrlState} autoCapitalize="none" autoCorrect={false} keyboardType="url" hint={`Default: ${DEFAULT_URL}`} />
      <Field
        label="App key"
        value={key}
        onChangeText={setKeyState}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry
        placeholder={hasKey ? 'Saved. Type a new one to replace it' : 'Paste the value of your App Key credential'}
        hint={`Sent as the ${KEY_HEADER} header. Stored encrypted on this phone only.`}
      />
      {result && <Notice kind={result.ok ? 'info' : 'error'} text={result.text} />}
      <Button label="Save and test" icon="zap" onPress={saveAndTest} busy={busy} />
      <Card style={{ marginTop: 24 }}>
        <Eyebrow style={{ marginBottom: 10 }}>How it works</Eyebrow>
        <Text style={st.p}>This app talks to the App API workflow on your n8n. It uses the same memories, reminders and live data as your Telegram bot.</Text>
        <Text style={st.p}>Reminders and the morning brief still arrive on Telegram. Anything you change here shows up there too.</Text>
      </Card>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  scroll: { padding: 20, paddingBottom: 120 },
  p: { color: colors.textDim, fontFamily: fonts.medium, fontSize: 14, lineHeight: 21, marginBottom: 8 },
});
