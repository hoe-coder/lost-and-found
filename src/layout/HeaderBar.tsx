import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import {
  I18nManager,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BrandLogo } from '../components/BrandLogo';
import { useThemeColors } from '../theme/colors';

type HeaderBarProps = {
  title: string;
  onBack?: () => void;
  action?: ReactNode;
};

export function HeaderBar({ title, onBack, action }: HeaderBarProps) {
  const { surface, border, text } = useThemeColors();

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.header,
        {
          backgroundColor: surface,
          borderBottomColor: border,
          borderBottomWidth: 1,
        },
      ]}
    >
      <View style={styles.row}>
        {onBack && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Go back"
            onPress={onBack}
            style={({ pressed }) => [
              styles.backButton,
              pressed && { opacity: 0.6 },
            ]}
          >
            <Text accessible={false} style={[styles.arrow, { color: text }]}>
              {I18nManager.isRTL ? '→' : '←'}
            </Text>
          </Pressable>
        )}

        <View style={styles.brand}>
          <Link href="/" asChild>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={title + ', home'}
              style={styles.brandLink}
            >
              <BrandLogo />
            </Pressable>
          </Link>
        </View>

        {action}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  backButton: {
    width: 48,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    marginStart: -8,
  },
  arrow: {
    fontSize: 24,
  },
  brand: {
    flex: 1,
    alignItems: 'flex-start',
    paddingEnd: 8,
  },
  brandLink: {
    minHeight: 44,
    maxWidth: '100%',
    justifyContent: 'center',
  },
});
