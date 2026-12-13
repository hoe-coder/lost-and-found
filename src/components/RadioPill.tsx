import { useThemeColors } from '../theme/colors';
import { Pressable, StyleSheet, Text } from 'react-native';

type RadioPillProps = {
  label: string;
  selected: boolean;
  onPress: () => void;
  tabIndex?: 0 | -1;
  disabled?: boolean;
};

export function RadioPill({ label, selected, onPress, tabIndex, disabled }: RadioPillProps) {
  const { accent, onAccent, surface, border, text } = useThemeColors();

  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityLabel={label}
      aria-checked={selected}
      tabIndex={tabIndex}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        {
          backgroundColor: selected ? accent : surface,
          borderColor: selected ? accent : border,
          opacity: disabled ? 0.6 : pressed ? 0.75 : 1,
        },
      ]}
    >
      <Text style={{ color: selected ? onAccent : text }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 44,
    justifyContent: 'center',
    borderRadius: 22,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
});
