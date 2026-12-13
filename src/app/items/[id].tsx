import { useThemeColors } from '../../theme/colors';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ItemAction } from '../../components/ItemAction';
import { LoadNotice } from '../../components/LoadNotice';
import { useItemReports } from '../../state/ItemReports';
import { useItemActivity } from '../../state/ItemActivity';
import { getItemById, type ItemReport } from '../../utils';

export default function ItemDetailPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { background, text } = useThemeColors();
  const { reports, loadStatus, retryLoad } = useItemReports();
  const item = typeof id === 'string'
    ? reports.find((report) => report.id === id) ?? getItemById(id)
    : undefined;

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  if (!item) {
    return (
      <SafeAreaView style={[styles.empty, { backgroundColor: background }]}>
        {loadStatus === 'ready' ? (
          <Text accessibilityRole="header" style={[styles.title, { color: text }]}>
            Item not found
          </Text>
        ) : <LoadNotice resource="saved reports" status={loadStatus} onRetry={retryLoad} />}
        <ItemAction label="Back to items" symbol="‹" onPress={goBack} />
      </SafeAreaView>
    );
  }

  return <ItemDetail key={item.id} item={item} goBack={goBack} />;
}

function ItemDetail({ item, goBack }: { item: ItemReport; goBack: () => void }) {
  const { activity, loadStatus, retryLoad, toggleFavorite, markReported, saveClaim } = useItemActivity(item.id);
  const [editingMessage, setEditingMessage] = useState(false);
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const savingRef = useRef(false);
  const {
    accent, onAccent, background, surface, surfaceAlt, inputBackground, border, danger,
    text, textMuted: muted,
  } = useThemeColors();
  const savedMessage = activity.returnRequest?.body;
  const activityDisabled = loadStatus !== 'ready' || saving;
  const messageDisabled = activityDisabled || (editingMessage && !message.trim());
  const actionLabel = item.status === 'Lost' ? 'I found this' : 'This is mine';
  const postedAt = new Date(item.createdAt).toLocaleString(undefined, {
    weekday: 'short', year: 'numeric', month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit',
  });

  async function shareItem() {
    try {
      await Share.share({ message: [item.status + ': ' + item.title, item.description, item.location].join('\n') });
    } catch {
      Alert.alert('Unable to open sharing', 'Try again in a moment.');
    }
  }

  async function saveActivity(action: () => Promise<void>) {
    if (loadStatus !== 'ready' || savingRef.current) return false;
    savingRef.current = true;
    setSaving(true);
    setSaveError('');
    try {
      await action();
      return true;
    } catch {
      setSaveError('Could not save your activity. Try again.');
      return false;
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  }

  function reportItem() {
    if (activity.reported) {
      const saved = 'This item report is saved on this device.';
      if (Platform.OS === 'web') window.alert(saved);
      else Alert.alert('Report saved', saved);
      return;
    }

    const message = 'The item report will be saved on this device.';
    const confirmReport = () => { void saveActivity(markReported); };
    if (Platform.OS === 'web') {
      if (window.confirm('Report this item? ' + message)) confirmReport();
      return;
    }

    Alert.alert('Report this item?', message, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', style: 'destructive', onPress: confirmReport },
    ]);
  }

  async function editOrSaveMessage() {
    if (messageDisabled) return;
    if (!editingMessage) {
      setMessage(savedMessage ?? '');
      setEditingMessage(true);
      return;
    }
    if (await saveActivity(() => saveClaim(message))) setEditingMessage(false);
  }

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { backgroundColor: background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <SafeAreaView style={styles.screen}>
        <ScrollView keyboardShouldPersistTaps="handled" style={styles.screen}>
          <View style={[styles.hero, { backgroundColor: surfaceAlt }]}>
            {item.image ? (
              <Image
                source={{ uri: item.image }}
                style={styles.heroImage}
                resizeMode="contain"
                accessibilityLabel={item.title}
                accessible
              />
            ) : (
              <Text style={[styles.noPhoto, { color: muted }]}>No photo</Text>
            )}
            <View style={styles.toolbar}>
              <ItemAction label="Back to items" symbol="‹" onPress={goBack} />
              <View style={styles.toolbarActions}>
                <ItemAction
                  label={activity.favorite ? 'Remove from favorites' : 'Add to favorites'}
                  symbol={activity.favorite ? '♥' : '♡'}
                  active={!!activity.favorite}
                  disabled={activityDisabled}
                  onPress={() => { void saveActivity(toggleFavorite); }}
                />
                <ItemAction label="Share item" symbol="↗" onPress={shareItem} />
                <ItemAction
                  label={activity.reported ? 'Report saved' : 'Report item'}
                  symbol="⚑"
                  active={!!activity.reported}
                  disabled={activityDisabled}
                  onPress={reportItem}
                />
              </View>
            </View>
          </View>

          <View style={styles.content}>
            <View style={styles.metadata}>
              <Text style={[styles.badge, { borderColor: border, color: muted }]}>{item.status}</Text>
              <Text style={[styles.eyebrow, { color: muted }]}>{item.category}</Text>
            </View>
            <Text accessibilityRole="header" style={[styles.title, { color: text }]}>{item.title}</Text>

            <View style={[styles.info, { backgroundColor: surface, borderColor: border }]}>
              <View style={styles.place}>
                <Text style={[styles.location, { color: text }]}>{item.location}</Text>
                {!!item.locationDetail && <Text style={{ color: muted }}>{item.locationDetail}</Text>}
              </View>
              <Text style={[styles.body, { color: text }]}>{postedAt}</Text>
              <Text style={[styles.body, { color: text }]}>Posted by {item.postedBy}</Text>
            </View>

            <View style={styles.description}>
              <Text accessibilityRole="header" style={[styles.eyebrow, { color: muted }]}>Description</Text>
              <Text style={[styles.body, { color: text }]}>{item.description}</Text>
            </View>

            <Text style={[styles.note, { color: muted, borderColor: border }]}>
              {savedMessage ? 'Return message saved on this device.' : 'Return messages are saved on this device.'}
            </Text>
          </View>
        </ScrollView>

        <View style={[styles.footer, { borderColor: border }]}>
          <LoadNotice resource="saved activity" status={loadStatus} onRetry={retryLoad} />
          {!!saveError && <Text accessibilityRole="alert" style={{ color: danger }}>{saveError}</Text>}
          {editingMessage && (
            <View style={styles.description}>
              <Text style={[styles.eyebrow, { color: muted }]}>Message</Text>
              <TextInput
                accessibilityLabel="Claim message"
                editable={!saving}
                placeholder="Add details about the item"
                placeholderTextColor={muted}
                value={message}
                onChangeText={setMessage}
                multiline
                autoFocus
                style={[styles.input, { color: text, borderColor: border, backgroundColor: inputBackground }]}
              />
            </View>
          )}
          <View style={styles.footerActions}>
            {editingMessage && (
              <Pressable accessibilityRole="button" disabled={saving} onPress={() => setEditingMessage(false)} style={styles.cancel}>
                <Text style={[styles.buttonLabel, { color: text }]}>Cancel</Text>
              </Pressable>
            )}
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ disabled: messageDisabled, busy: saving }}
              disabled={messageDisabled}
              style={[
                styles.primary,
                { backgroundColor: accent },
                messageDisabled && styles.disabled,
              ]}
              onPress={editOrSaveMessage}
            >
              <Text style={[styles.buttonLabel, { color: onAccent }]}>
                {editingMessage ? 'Save message' : savedMessage ? 'Edit message' : actionLabel}
              </Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  empty: { flex: 1, padding: 24, gap: 20 },
  hero: { aspectRatio: 1.45, justifyContent: 'center', alignItems: 'center' },
  noPhoto: { fontSize: 15 },
  heroImage: { width: '100%', height: '100%' },
  toolbar: {
    position: 'absolute', top: 12, start: 12, end: 12,
    flexDirection: 'row', justifyContent: 'space-between',
  },
  toolbarActions: { flexDirection: 'row', gap: 8 },
  content: { padding: 18, gap: 16 },
  metadata: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  badge: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 8, fontSize: 12, textTransform: 'uppercase' },
  eyebrow: { fontSize: 12, letterSpacing: 1.1, fontWeight: '600', textTransform: 'uppercase' },
  title: { fontSize: 30, fontWeight: '800' },
  info: { gap: 11, padding: 15, borderWidth: 1, borderRadius: 18 },
  place: { gap: 3 },
  location: { fontSize: 17, fontWeight: '700' },
  body: { fontSize: 15, lineHeight: 22 },
  description: { gap: 8 },
  note: { borderWidth: 1, borderRadius: 14, padding: 12, fontSize: 14, lineHeight: 20 },
  input: { minHeight: 90, maxHeight: 120, textAlignVertical: 'top', padding: 10, borderWidth: 1, borderRadius: 12, fontSize: 16 },
  footer: { gap: 10, borderTopWidth: StyleSheet.hairlineWidth, paddingHorizontal: 18, paddingVertical: 10 },
  footerActions: { flexDirection: 'row', gap: 8 },
  primary: { flex: 1, minHeight: 48, justifyContent: 'center', alignItems: 'center', borderRadius: 24, paddingHorizontal: 12 },
  cancel: { minHeight: 48, justifyContent: 'center', paddingHorizontal: 12 },
  buttonLabel: { fontSize: 16, fontWeight: '700' },
  disabled: { opacity: 0.5 },
});
