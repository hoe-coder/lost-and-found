import Ionicons from '@react-native-vector-icons/ionicons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Image, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { LoadNotice } from '../../components/LoadNotice';
import { RadioPillGroup } from '../../components/RadioPillGroup';
import { currentUser } from '../../state/currentUser';
import { useUserProfile } from '../../state/UserProfile';
import { useThemePreference, type ThemePreference } from '../../theme/AppThemeProvider';
import { useThemeColors } from '../../theme/colors';

const links = [
  { label: 'Edit profile', href: '/profile/edit', icon: 'create-outline' },
  { label: 'My Reports', href: '/my-reports', icon: 'clipboard-outline' },
  { label: 'Inbox', href: '/inbox', icon: 'chatbubbles-outline' },
] as const;

const appearanceOptions = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
] as const;

export default function ProfilePage() {
  const { displayName, loadStatus, retryLoad } = useUserProfile();
  const { preference, loadStatus: appearanceStatus, retryLoad: retryAppearance, saving, savePreference } = useThemePreference();
  const [appearanceError, setAppearanceError] = useState(false);
  const { accent, text: color, surface, surfaceAlt, border, danger } = useThemeColors();
  const card = { backgroundColor: surface, borderColor: border };

  async function changeAppearance(next: ThemePreference) {
    setAppearanceError(false);
    try {
      await savePreference(next);
    } catch {
      setAppearanceError(true);
    }
  }

  return (
    <ScrollView contentContainerStyle={styles.screen}>
      <Text accessibilityRole="header" style={[styles.heading, { color }]}>Profile</Text>
      {loadStatus === 'ready' ? (
        <View style={[styles.card, styles.row, card]}>
          <Image src={currentUser.avatar} accessible={false} style={[styles.avatar, { backgroundColor: surfaceAlt }]} />
          <Text style={[styles.label, { color }]}>{displayName}</Text>
        </View>
      ) : <LoadNotice resource="your profile" status={loadStatus} onRetry={retryLoad} />}
      <View style={[styles.card, card]}>
        {links.map(({ label, href, icon }, index) => (
          <Link key={href} href={href} asChild>
            <Pressable
              accessibilityRole="link"
              style={index === 0 ? styles.row : {
                ...styles.row,
                borderTopWidth: StyleSheet.hairlineWidth,
                borderTopColor: border,
              }}
            >
              <Ionicons name={icon} size={22} color={accent} accessible={false} />
              <Text style={[styles.label, { color }]}>{label}</Text>
              <Ionicons name="chevron-forward" size={18} color={color} accessible={false} />
            </Pressable>
          </Link>
        ))}
      </View>
      <View style={[styles.card, styles.appearance, card]}>
        <Text style={[styles.appearanceLabel, { color }]}>Appearance</Text>
        <RadioPillGroup
          label="Appearance"
          options={appearanceOptions}
          value={preference}
          onChange={changeAppearance}
          style={styles.appearanceOptions}
          disabled={appearanceStatus !== 'ready' || saving}
        />
        <LoadNotice resource="your appearance preference" status={appearanceStatus} onRetry={retryAppearance} />
        {appearanceError && (
          <Text accessibilityRole="alert" style={{ color: danger }}>
            Could not save your appearance preference. Try again.
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: { gap: 16, padding: 16 },
  heading: { fontSize: 24, fontWeight: '700' },
  card: { borderWidth: 1, borderRadius: 12, overflow: 'hidden' },
  row: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 },
  label: { flex: 1, fontSize: 16, fontWeight: '600' },
  avatar: { width: 48, height: 48, borderRadius: 24 },
  appearance: { gap: 12, padding: 14 },
  appearanceLabel: { fontSize: 16, fontWeight: '600' },
  appearanceOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
