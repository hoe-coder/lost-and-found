import Ionicons from '@react-native-vector-icons/ionicons';
import { I18nManager, Pressable, StyleSheet } from 'react-native';
import { photoOverlayColors, useThemeColors } from '../theme/colors';

type BackButtonProps = {
  onPress: () => void;
  disabled?: boolean;
  overlay?: boolean;
};

export function BackButton({ onPress, disabled, overlay }: BackButtonProps) {
  const { accent } = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Go back"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        overlay && styles.overlay,
        (disabled || pressed) && styles.dimmed,
      ]}
    >
      <Ionicons
        name={I18nManager.isRTL ? 'chevron-forward' : 'chevron-back'}
        size={24}
        color={overlay ? photoOverlayColors.text : accent}
        accessible={false}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  overlay: { borderRadius: 22, backgroundColor: photoOverlayColors.background },
  dimmed: { opacity: 0.55 },
});
