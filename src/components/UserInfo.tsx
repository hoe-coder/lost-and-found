import { Link } from 'expo-router';
import {
  Image,
  Pressable,
  StyleSheet,
  Text,
} from 'react-native';
import { useThemeColors } from '../theme/colors';

type UserInfoProps = {
  firstName?: string;
  image: string;
};

export function UserInfo({ firstName, image }: UserInfoProps) {
  const { text, surfaceAlt } = useThemeColors();

  return (
    <Link href="/profile" asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={firstName ? 'View profile for ' + firstName : 'View profile'}
        style={styles.row}
      >
        <Image src={image} accessible={false} style={[styles.avatar, { backgroundColor: surfaceAlt }]} resizeMode="cover" />
        <Text numberOfLines={1} style={[styles.name, { color: text }]}>
          {firstName ?? 'Profile'}
        </Text>
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    flexShrink: 1,
    minHeight: 44,
    alignItems: 'center',
    gap: 10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  name: {
    flexShrink: 1,
    fontSize: 16,
    fontWeight: '600',
  },
});
