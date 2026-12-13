import { Image } from 'expo-image';
import { StyleSheet, View } from 'react-native';
import { themeColors, useThemeColors } from '../theme/colors';

const logo = require('../../assets/logo.svg');
const darkLogoColors = { '--logo-purple': themeColors.dark.accent };

export function BrandLogo({ label }: { label?: string }) {
  const { scheme } = useThemeColors();

  return (
    <View style={styles.surface}>
      <Image
        source={logo}
        contentFit="contain"
        svgVariables={scheme === 'dark' ? darkLogoColors : undefined}
        accessible={!!label}
        accessibilityLabel={label}
        style={styles.image}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  surface: {
    padding: 4,
  },
  image: {
    width: 34,
    height: 36,
  },
});
