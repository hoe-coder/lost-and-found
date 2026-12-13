import { photoOverlayColors, useThemeColors } from '../theme/colors';
import { Pressable, StyleSheet, Text } from 'react-native';

type ItemActionProps = {
  label: string;
  symbol: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
};

export function ItemAction({ label, symbol, onPress, active, disabled }: ItemActionProps) {
  const { accent, onAccent } = useThemeColors();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ selected: active, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.button, active && { backgroundColor: accent }, { opacity: disabled || pressed ? 0.75 : 1 }]}
    >
      <Text aria-hidden style={[styles.symbol, { color: active ? onAccent : photoOverlayColors.text }]}>{symbol}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 22,
    backgroundColor: photoOverlayColors.background,
  },
  symbol: {
    fontSize: 24,
    fontWeight: '500',
  },
});
