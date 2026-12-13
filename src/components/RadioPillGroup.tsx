import { Platform, View, type KeyDownEvent, type StyleProp, type ViewStyle } from 'react-native';
import { RadioPill } from './RadioPill';

type RadioPillGroupProps<Value extends string> = {
  label: string;
  options: readonly { value: Value; label: string }[];
  value: string;
  onChange: (value: Value) => void;
  style?: StyleProp<ViewStyle>;
  disabled?: boolean;
};

export function RadioPillGroup<Value extends string>({
  label,
  options,
  value,
  onChange,
  style,
  disabled,
}: RadioPillGroupProps<Value>) {
  const isWeb = Platform.OS === 'web';
  const tabStop = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

  function onKeyDown(event: KeyDownEvent) {
    const { target, currentTarget, nativeEvent } = event;
    const { altKey, ctrlKey, metaKey, key } = nativeEvent;
    if (altKey || ctrlKey || metaKey) return;
    if (!(target instanceof Element) || !(currentTarget instanceof HTMLElement)) return;

    const radio = target.closest('[role="radio"]');
    const optionsInGroup = Array.from(
      currentTarget.querySelectorAll<HTMLElement>('[role="radio"]'),
    );
    const currentIndex = optionsInGroup.findIndex((option) => option === radio);
    if (currentIndex === -1) return;

    let nextIndex = currentIndex;
    switch (key) {
      case 'ArrowDown':
      case 'ArrowRight':
        nextIndex = (currentIndex + 1) % options.length;
        break;
      case 'ArrowLeft':
      case 'ArrowUp':
        nextIndex = (currentIndex + options.length - 1) % options.length;
        break;
      case ' ':
        break;
      default:
        return;
    }

    event.preventDefault();
    optionsInGroup[nextIndex]?.focus();
    const nextValue = options[nextIndex]?.value;
    if (nextValue !== undefined && nextValue !== value) onChange(nextValue);
  }

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={style}
      onKeyDown={isWeb && !disabled ? onKeyDown : undefined}
    >
      {options.map((option, index) => (
        <RadioPill
          key={option.value}
          label={option.label}
          selected={value === option.value}
          onPress={() => onChange(option.value)}
          tabIndex={isWeb ? (!disabled && index === tabStop ? 0 : -1) : undefined}
          disabled={disabled}
        />
      ))}
    </View>
  );
}
