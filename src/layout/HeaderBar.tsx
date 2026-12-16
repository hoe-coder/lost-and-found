import { Link } from 'expo-router';
import type { ReactNode } from 'react';
import {
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BackButton } from '../components/BackButton';
import { BrandLogo } from '../components/BrandLogo';
import { useThemeColors } from '../theme/colors';

type HeaderBarProps = {
  title: string;
  onBack?: () => void;
  action?: ReactNode;
};

export function HeaderBar({ title, onBack, action }: HeaderBarProps) {
  const { surface, border } = useThemeColors();

  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.header,
        {
          backgroundColor: surface,
          borderBottomColor: border,
        },
      ]}
    >
      <View style={styles.row}>
        {onBack && <BackButton onPress={onBack} />}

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
    borderBottomWidth: 1,
  },
  row: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 4,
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
