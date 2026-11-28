import { InstrumentSerif_400Regular } from '@expo-google-fonts/instrument-serif';
import { Manrope_400Regular, Manrope_500Medium, Manrope_600SemiBold, Manrope_700Bold, Manrope_800ExtraBold } from '@expo-google-fonts/manrope';
import { useFonts } from 'expo-font';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Keyboard, KeyboardAvoidingView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ChatScreen } from './src/screens/ChatScreen';
import { HomeScreen } from './src/screens/HomeScreen';
import { MemoryScreen } from './src/screens/MemoryScreen';
import { RemindersScreen } from './src/screens/RemindersScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { getKey } from './src/store';
import { colors, fonts } from './src/theme';
import { Icon, IconName, Scale } from './src/ui';

SplashScreen.preventAutoHideAsync().catch(() => undefined);
SplashScreen.setOptions({ fade: true, duration: 300 });

type Tab = 'home' | 'chat' | 'reminders' | 'memory' | 'settings';

const TABS: { id: Tab; label: string; icon: IconName }[] = [
  { id: 'home', label: 'Today', icon: 'sun' },
  { id: 'chat', label: 'Chat', icon: 'message-circle' },
  { id: 'reminders', label: 'Reminders', icon: 'bell' },
  { id: 'memory', label: 'Memory', icon: 'cpu' },
  { id: 'settings', label: 'Settings', icon: 'settings' },
];

function Shell() {
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<Tab>('home');
  const [seen, setSeen] = useState<Set<Tab>>(new Set(['home']));
  const [draft, setDraft] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  const [keyboard, setKeyboard] = useState(false);

  useEffect(() => {
    getKey().then((k) => {
      if (!k) go('settings');
    });
    const a = Keyboard.addListener('keyboardDidShow', () => setKeyboard(true));
    const b = Keyboard.addListener('keyboardDidHide', () => setKeyboard(false));
    return () => {
      a.remove();
      b.remove();
    };
  }, []);

  const fade = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    fade.setValue(0);
    const anim = Animated.timing(fade, { toValue: 1, duration: 260, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    anim.start();
    return () => anim.stop();
  }, [tab, fade]);

  const go = useCallback((t: Tab) => {
    setTab(t);
    setSeen((prev) => (prev.has(t) ? prev : new Set(prev).add(t)));
  }, []);

  const ask = useCallback(
    (text: string) => {
      setDraft(text);
      go('chat');
    },
    [go],
  );

  const clearDraft = useCallback(() => setDraft(null), []);

  const screen = (t: Tab) => {
    if (t === 'home') return <HomeScreen onOpenReminders={() => go('reminders')} onAsk={ask} refreshKey={refreshKey} />;
    if (t === 'chat') return <ChatScreen draft={draft} onDraftUsed={clearDraft} />;
    if (t === 'reminders') return <RemindersScreen refreshKey={refreshKey} />;
    if (t === 'memory') return <MemoryScreen refreshKey={refreshKey} />;
    return (
      <SettingsScreen
        onSaved={() => {
          setRefreshKey((k) => k + 1);
        }}
      />
    );
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={[st.root, { paddingTop: insets.top }]}>
      <View style={{ flex: 1 }}>
        {TABS.filter((t) => seen.has(t.id)).map((t) => (
          <Animated.View
            key={t.id}
            style={[
              StyleSheet.absoluteFill,
              { display: t.id === tab ? 'flex' : 'none' },
              t.id === tab && { opacity: fade, transform: [{ translateY: fade.interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) }] },
            ]}
          >
            {screen(t.id)}
          </Animated.View>
        ))}
      </View>
      {!keyboard && (
        <View style={[st.bar, { paddingBottom: Math.max(insets.bottom, 10) }]}>
          {TABS.map((t) => {
            const active = t.id === tab;
            return (
              <Scale key={t.id} onPress={() => go(t.id)} style={st.tab}>
                <View style={[st.tabIcon, active && st.tabIconActive]}>
                  <Icon name={t.icon} size={19} color={active ? colors.text : colors.muted} />
                </View>
                <Text style={[st.tabText, active && { color: colors.text, fontFamily: fonts.bold }]}>{t.label}</Text>
                <View style={[st.tabMark, active && st.tabMarkActive]} />
              </Scale>
            );
          })}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    InstrumentSerif_400Regular,
    Manrope_400Regular,
    Manrope_500Medium,
    Manrope_600SemiBold,
    Manrope_700Bold,
    Manrope_800ExtraBold,
  });

  useEffect(() => {
    if (fontsLoaded) SplashScreen.hideAsync().catch(() => undefined);
  }, [fontsLoaded]);

  if (!fontsLoaded) return null;

  return (
    <SafeAreaProvider>
      <StatusBar style="light" />
      <Shell />
    </SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  bar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: colors.line, backgroundColor: colors.bg, paddingTop: 10 },
  tab: { flex: 1, alignItems: 'center' },
  tabIcon: { width: 46, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabIconActive: { backgroundColor: 'rgba(255,246,230,0.07)' },
  tabMark: { width: 4, height: 4, borderRadius: 2, marginTop: 4, backgroundColor: 'transparent' },
  tabMarkActive: { backgroundColor: colors.accent },
  tabText: { color: colors.muted, fontFamily: fonts.semibold, fontSize: 11, marginTop: 3 },
});
