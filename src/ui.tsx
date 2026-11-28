import Feather from '@expo/vector-icons/Feather';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { ComponentProps, ReactNode, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  FlatList,
  Modal,
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  TextStyle,
  View,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, fonts } from './theme';

export type IconName = ComponentProps<typeof Feather>['name'];

export function Icon(props: { name: IconName; size?: number; color?: string }) {
  return <Feather name={props.name} size={props.size ?? 18} color={props.color ?? colors.textDim} />;
}

export function tap() {
  Haptics.selectionAsync().catch(() => undefined);
}

export function Scale(props: { children: ReactNode; onPress?: () => void; onLongPress?: () => void; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable
      disabled={props.disabled}
      onLongPress={props.onLongPress}
      onPress={
        props.onPress
          ? () => {
              tap();
              props.onPress?.();
            }
          : undefined
      }
      style={({ pressed }) => [props.style, { transform: [{ scale: pressed ? 0.97 : 1 }], opacity: props.disabled ? 0.45 : pressed ? 0.9 : 1 }]}
    >
      {props.children}
    </Pressable>
  );
}

export function Eyebrow({ children, style }: { children: ReactNode; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.eyebrow, style]}>{children}</Text>;
}

export function Serif({ children, size = 34, style }: { children: ReactNode; size?: number; style?: StyleProp<TextStyle> }) {
  return <Text style={[s.serif, { fontSize: size, lineHeight: size * 1.12 }, style]}>{children}</Text>;
}

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.card, style]}>
      <LinearGradient colors={[colors.surfaceTop, colors.surface]} start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }} style={StyleSheet.absoluteFill} pointerEvents="none" />
      <View style={s.cardHighlight} pointerEvents="none" />
      {children}
    </View>
  );
}

export function FadeIn(props: { children: ReactNode; index?: number; style?: StyleProp<ViewStyle>; distance?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 420,
      delay: Math.min(props.index ?? 0, 8) * 70,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [v, props.index]);
  const d = props.distance ?? 14;
  return (
    <Animated.View style={[props.style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [d, 0] }) }] }]}>
      {props.children}
    </Animated.View>
  );
}

function usePulse() {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 1, duration: 750, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
        Animated.timing(v, { toValue: 0, duration: 750, easing: Easing.inOut(Easing.ease), useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [v]);
  return v;
}

export function Skeleton(props: { width?: number | `${number}%`; height: number; radius?: number; style?: StyleProp<ViewStyle> }) {
  const v = usePulse();
  return (
    <Animated.View
      style={[
        { width: props.width ?? '100%', height: props.height, borderRadius: props.radius ?? 8, backgroundColor: colors.skeleton },
        { opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.45, 1] }) },
        props.style,
      ]}
    />
  );
}

export function TypingDots() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  useEffect(() => {
    const anims = dots.map((d, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 160),
          Animated.timing(d, { toValue: 1, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(d, { toValue: 0, duration: 320, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          Animated.delay((2 - i) * 160 + 200),
        ]),
      ),
    );
    anims.forEach((a) => a.start());
    return () => anims.forEach((a) => a.stop());
  }, []);
  return (
    <View style={s.dots}>
      {dots.map((d, i) => (
        <Animated.View
          key={i}
          style={[
            s.dot,
            {
              opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
              transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
            },
          ]}
        />
      ))}
    </View>
  );
}

export function Fab(props: { icon: IconName; onPress: () => void }) {
  return (
    <Scale onPress={props.onPress} style={s.fab}>
      <Icon name={props.icon} size={20} color={colors.onPrimary} />
    </Scale>
  );
}

export function Button(props: { label: string; icon?: IconName; onPress: () => void; kind?: 'primary' | 'ghost' | 'danger'; busy?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const kind = props.kind ?? 'primary';
  const fg = kind === 'primary' ? colors.onPrimary : kind === 'danger' ? colors.down : colors.text;
  return (
    <Scale
      disabled={props.disabled || props.busy}
      onPress={props.onPress}
      style={[s.button, kind === 'primary' ? s.buttonPrimary : kind === 'danger' ? s.buttonDanger : s.buttonGhost, props.style]}
    >
      {props.busy ? <ActivityIndicator color={fg} /> : props.icon ? <Icon name={props.icon} size={16} color={fg} /> : null}
      <Text style={[s.buttonText, { color: fg }]}>{props.label}</Text>
    </Scale>
  );
}

export function Field(props: TextInputProps & { label: string; hint?: string }) {
  const { label, hint, style, ...rest } = props;
  return (
    <View style={{ marginBottom: 18 }}>
      <Eyebrow style={{ marginBottom: 8, marginLeft: 2 }}>{label}</Eyebrow>
      <TextInput placeholderTextColor={colors.muted} selectionColor={colors.accent} style={[s.input, style]} {...rest} />
      {hint && <Text style={s.hint}>{hint}</Text>}
    </View>
  );
}

export function Select(props: { label: string; hint?: string; value: string; options: readonly string[]; onChange: (v: string) => void; icon: IconName }) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  return (
    <View style={{ marginBottom: 18 }}>
      <Eyebrow style={{ marginBottom: 8, marginLeft: 2 }}>{props.label}</Eyebrow>
      <Scale onPress={() => setOpen(true)} style={s.field}>
        <Icon name={props.icon} size={16} color={colors.muted} />
        <Text style={s.fieldText}>{props.value}</Text>
        <Icon name="chevron-down" size={16} color={colors.muted} />
      </Scale>
      {props.hint && <Text style={s.hint}>{props.hint}</Text>}
      <Modal visible={open} transparent animationType="fade" statusBarTranslucent onRequestClose={() => setOpen(false)}>
        <Pressable style={s.backdrop} onPress={() => setOpen(false)}>
          <Pressable style={[s.sheet, { paddingBottom: insets.bottom + 16 }]}>
            <View style={s.handle} />
            <Eyebrow style={{ marginBottom: 12, marginLeft: 6 }}>{props.label}</Eyebrow>
            <FlatList
              data={props.options as string[]}
              keyExtractor={(o) => o}
              initialScrollIndex={Math.max(0, props.options.indexOf(props.value))}
              getItemLayout={(_, index) => ({ length: 52, offset: 52 * index, index })}
              renderItem={({ item }) => {
                const active = item === props.value;
                return (
                  <Scale
                    style={[s.option, active && s.optionActive]}
                    onPress={() => {
                      props.onChange(item);
                      setOpen(false);
                    }}
                  >
                    <Text style={[s.optionText, active && { color: colors.accent }]}>{item}</Text>
                    {active && <Icon name="check" size={18} color={colors.accent} />}
                  </Scale>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

export function Sheet(props: { visible: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={props.visible} transparent animationType="slide" statusBarTranslucent onRequestClose={props.onClose}>
      <Pressable style={s.backdrop} onPress={props.onClose}>
        <Pressable style={[s.sheet, s.sheetTall, { paddingBottom: insets.bottom + 20 }]}>
          <View style={s.handle} />
          <View style={s.sheetHead}>
            <Serif size={26}>{props.title}</Serif>
            <Scale onPress={props.onClose} style={s.iconButton}>
              <Icon name="x" size={18} />
            </Scale>
          </View>
          {props.children}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

export function Notice(props: { text: string; kind?: 'error' | 'info'; onRetry?: () => void }) {
  const tint = props.kind === 'info' ? colors.info : colors.down;
  return (
    <View style={[s.notice, { borderColor: `${tint}55`, backgroundColor: `${tint}14` }]}>
      <Icon name={props.kind === 'info' ? 'info' : 'alert-triangle'} size={16} color={tint} />
      <Text style={[s.noticeText, { color: tint }]}>{props.text}</Text>
      {props.onRetry && (
        <Scale onPress={props.onRetry}>
          <Text style={[s.noticeAction, { color: tint }]}>Retry</Text>
        </Scale>
      )}
    </View>
  );
}

export function Empty(props: { icon: IconName; title: string; text: string }) {
  return (
    <View style={s.empty}>
      <View style={s.emptyIcon}>
        <Icon name={props.icon} size={22} color={colors.accent} />
      </View>
      <Text style={s.emptyTitle}>{props.title}</Text>
      <Text style={s.emptyText}>{props.text}</Text>
    </View>
  );
}

export const s = StyleSheet.create({
  eyebrow: { color: colors.muted, fontFamily: fonts.bold, fontSize: 10.5, letterSpacing: 1.8, textTransform: 'uppercase' },
  serif: { color: colors.text, fontFamily: fonts.serif, letterSpacing: -0.3 },
  card: { backgroundColor: colors.surface, borderRadius: 22, borderWidth: 1, borderColor: colors.line, padding: 18, marginBottom: 14, overflow: 'hidden' },
  cardHighlight: { position: 'absolute', top: 0, left: 22, right: 22, height: 1, backgroundColor: colors.highlight },
  dots: { flexDirection: 'row', alignItems: 'center', gap: 5, height: 22, paddingHorizontal: 2 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.textDim },
  fab: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  button: { height: 50, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingHorizontal: 18 },
  buttonPrimary: { backgroundColor: colors.primary },
  buttonGhost: { backgroundColor: colors.surfaceHi, borderWidth: 1, borderColor: colors.line },
  buttonDanger: { backgroundColor: 'rgba(226,137,121,0.1)', borderWidth: 1, borderColor: 'rgba(226,137,121,0.3)' },
  buttonText: { fontFamily: fonts.bold, fontSize: 15 },
  input: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 14,
    paddingHorizontal: 14,
    minHeight: 52,
    color: colors.text,
    fontFamily: fonts.semibold,
    fontSize: 16,
  },
  field: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.line, borderRadius: 14, paddingHorizontal: 14, height: 52 },
  fieldText: { flex: 1, color: colors.text, fontFamily: fonts.semibold, fontSize: 16, marginLeft: 12 },
  hint: { color: colors.muted, fontFamily: fonts.medium, fontSize: 12, lineHeight: 17, marginTop: 8, marginLeft: 2 },
  backdrop: { flex: 1, backgroundColor: 'rgba(3,4,7,0.72)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 14, paddingTop: 10, maxHeight: '70%', borderWidth: 1, borderColor: colors.line },
  sheetTall: { maxHeight: '92%', paddingHorizontal: 20 },
  sheetHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 },
  iconButton: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.surfaceHi },
  handle: { alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: colors.lineStrong, marginBottom: 14 },
  option: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingHorizontal: 14, borderRadius: 14 },
  optionActive: { backgroundColor: colors.accentSoft },
  optionText: { color: colors.text, fontFamily: fonts.semibold, fontSize: 16 },
  notice: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 14 },
  noticeText: { flex: 1, fontFamily: fonts.semibold, fontSize: 13, lineHeight: 18 },
  noticeAction: { fontFamily: fonts.bold, fontSize: 13 },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: 24 },
  emptyIcon: { width: 54, height: 54, borderRadius: 27, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { color: colors.text, fontFamily: fonts.bold, fontSize: 17, marginBottom: 6 },
  emptyText: { color: colors.muted, fontFamily: fonts.medium, fontSize: 14, lineHeight: 20, textAlign: 'center' },
});
