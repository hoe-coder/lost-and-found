import { useThemeColors } from '../theme/colors';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

type SearchBarProps = {
  action?: () => void;
  placeholder: string;
  value: string;
  onChangeText: (value: string) => void;
};

export function SearchBar({ action, placeholder, value, onChangeText }: SearchBarProps) {
  const { text, textMuted: hintColor, inputBackground, border, accent } = useThemeColors();

  return (
    <View
      style={[
        styles.field,
        {
          backgroundColor: inputBackground,
          borderColor: border,
        },
      ]}
    >
      <View pointerEvents="none" importantForAccessibility="no" style={styles.icon}>
        <View style={[styles.lens, { borderColor: hintColor }]} />
        <View style={[styles.handle, { backgroundColor: hintColor }]} />
      </View>
      <TextInput
        accessibilityLabel={placeholder}
        placeholder={placeholder}
        placeholderTextColor={hintColor}
        selectionColor={accent}
        value={value}
        onChangeText={onChangeText}
        onSubmitEditing={action}
        returnKeyType="search"
        autoCapitalize="none"
        autoCorrect={false}
        style={[styles.input, { color: text }]}
      />
      {value.length > 0 && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText('')}
          style={({ pressed }) => [styles.clear, pressed && { opacity: 0.6 }]}
        >
          <Text aria-hidden style={[styles.clearIcon, { color: hintColor }]}>×</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 25,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: 48,
    fontSize: 16,
  },
  clear: {
    width: 44,
    minHeight: 44,
    marginEnd: -10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearIcon: {
    fontSize: 24,
  },
  icon: {
    width: 18,
    height: 18,
  },
  lens: {
    width: 13,
    height: 13,
    borderRadius: 7,
    borderWidth: 1.5,
  },
  handle: {
    position: 'relative',
    left: 10,
    top: 12,
    width: 7,
    height: 1.5,
    borderRadius: 1,
    transform: [{ rotate: '45deg' }],
  },
});
