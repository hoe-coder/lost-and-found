import AsyncStorage from '@react-native-async-storage/async-storage';
import Ionicons from '@react-native-vector-icons/ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useThemeColors } from '../theme/colors';
import { useStorageLoad } from '../state/useStorageLoad';

const storageKey = 'campus-lost-and-found:onboarding';

async function loadCompletion() {
  return (await AsyncStorage.getItem(storageKey)) === 'done';
}

export function useOnboarding() {
  const { value, setValue, initialLoading } = useStorageLoad(false, loadCompletion, 'Could not load tour status.');

  async function finish() {
    setValue(true);
    try {
      await AsyncStorage.setItem(storageKey, 'done');
    } catch (error) {
      console.warn('Could not save tour status.', error);
    }
  }

  return { completed: value, loading: initialLoading, finish };
}

const steps = [
  {
    icon: 'search-outline',
    title: 'Lost something? We’ll help you find it.',
    body: 'Browse found items or let the campus know what you’re looking for.',
  },
  {
    icon: 'megaphone-outline',
    title: 'Found something? Pass it on.',
    body: 'Post it in under a minute with a photo and the place where it turned up.',
  },
  {
    icon: 'heart-outline',
    title: 'Get it back',
    body: 'Claim it with a detail only the owner would know. Your message stays on this device.',
  },
] as const;

export function Onboarding({ onFinish }: { onFinish: () => void }) {
  const colors = useThemeColors();
  const [index, setIndex] = useState(0);
  const step = steps[index] ?? steps[0];
  const last = index === steps.length - 1;

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.page}>
        <Pressable accessibilityRole="button" onPress={onFinish} style={styles.skip}>
          <Text style={[styles.skipText, { color: colors.textMuted }]}>Skip</Text>
        </Pressable>

        <View style={styles.content}>
          <View style={[styles.tile, { backgroundColor: colors.surfaceAlt }]}>
            <Ionicons accessible={false} name={step.icon} size={38} color={colors.accent} />
          </View>
          <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.title, { color: colors.text }]}>
            {step.title}
          </Text>
          <Text style={[styles.body, { color: colors.textMuted }]}>{step.body}</Text>
        </View>

        <View style={styles.progress} accessible accessibilityLabel={`Step ${index + 1} of ${steps.length}`}>
          {steps.map(({ icon }, i) => (
            <View key={icon} style={[styles.dot, { backgroundColor: i === index ? colors.accent : colors.border }, i === index && styles.active]} />
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={last ? onFinish : () => setIndex(index + 1)}
          style={({ pressed }) => [styles.button, { backgroundColor: colors.accent }, pressed && styles.pressed]}>
          <Text style={[styles.label, { color: colors.onAccent }]}>{last ? 'Start using Campus Lost & Found' : 'Next'}</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  page: { flexGrow: 1, width: '100%', maxWidth: 480, alignSelf: 'center', padding: 24 },
  skip: { alignSelf: 'flex-end', minHeight: 48, minWidth: 48, justifyContent: 'center', alignItems: 'flex-end' },
  skipText: { fontSize: 13, fontWeight: '600' },
  content: { flexGrow: 1, justifyContent: 'center', alignItems: 'center', paddingVertical: 32 },
  tile: { width: 96, height: 96, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: 28 },
  title: { textAlign: 'center', fontSize: 24, lineHeight: 30, fontWeight: '800', letterSpacing: -0.7 },
  body: { maxWidth: 288, textAlign: 'center', marginTop: 12, fontSize: 14, lineHeight: 23 },
  progress: { flexDirection: 'row', justifyContent: 'center', gap: 8, marginBottom: 24 },
  dot: { width: 6, height: 6, borderRadius: 3 },
  active: { width: 22 },
  button: { minHeight: 48, padding: 12, borderRadius: 40, justifyContent: 'center' },
  label: { fontSize: 14, fontWeight: '600', textAlign: 'center' },
  pressed: { opacity: 0.75 },
});
