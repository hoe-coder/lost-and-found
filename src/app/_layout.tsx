import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router, useSegments, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Onboarding, useOnboarding } from '../components/Onboarding';
import { RetryNotice } from '../components/LoadNotice';
import { UserInfo } from '../components/UserInfo';
import { HeaderBar } from '../layout/HeaderBar';
import { ItemReportsProvider } from '../state/ItemReports';
import { ItemActivityProvider } from '../state/ItemActivity';
import { currentUser } from '../state/currentUser';
import { UserProfileProvider, useUserProfile } from '../state/UserProfile';
import { AppThemeProvider, useThemePreference } from '../theme/AppThemeProvider';
import { themeColors, ThemeColorsContext, useThemeColors } from '../theme/colors';

void SplashScreen.preventAutoHideAsync();

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  const colors = useColorScheme() === 'dark' ? themeColors.dark : themeColors.light;

  useEffect(() => {
    SplashScreen.hide();
  }, []);

  return (
    <ThemeColorsContext.Provider value={colors}>
      <SafeAreaProvider>
        <SafeAreaView style={[styles.fallback, { backgroundColor: colors.background }]}>
          <RetryNotice message="This screen couldn’t be displayed." onRetry={retry} />
        </SafeAreaView>
      </SafeAreaProvider>
    </ThemeColorsContext.Provider>
  );
}

export default function RootLayout() {
  return (
    <AppThemeProvider>
      <ItemActivityProvider>
        <ItemReportsProvider>
          <UserProfileProvider>
            <AppNavigation />
          </UserProfileProvider>
        </ItemReportsProvider>
      </ItemActivityProvider>
    </AppThemeProvider>
  );
}

function AppNavigation() {
  const [section, tab] = useSegments();

  function goBack() {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  }

  const showHeader = section !== 'items' && section !== 'messages' && section !== 'profile';
  const { scheme, background: backgroundColor } = useThemeColors();
  const { restoring } = useThemePreference();
  const tour = useOnboarding();
  const loading = restoring || tour.loading;

  useEffect(() => {
    if (!loading) SplashScreen.hide();
  }, [loading]);

  if (loading) return null;

  if (!tour.completed) {
    return (
      <SafeAreaProvider>
        <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
        <Onboarding onFinish={tour.finish} />
      </SafeAreaProvider>
    );
  }

  return (
    <SafeAreaProvider>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />

      <View style={[styles.fill, { backgroundColor }]}>
        {showHeader && (
          <HeaderBar
            title="Lost&Found"
            onBack={tab ? goBack : undefined}
            action={<HeaderProfile />}
          />
        )}

        <View style={styles.fill}>
          <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
            <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor } }} />
          </ThemeProvider>
        </View>
      </View>
    </SafeAreaProvider>
  );
}

function HeaderProfile() {
  const { displayName, loadStatus } = useUserProfile();

  return (
    <View style={styles.profile}>
      <UserInfo firstName={loadStatus === 'ready' ? displayName : undefined} image={currentUser.avatar} />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  fallback: { flex: 1, justifyContent: 'center', padding: 24 },
  profile: { flexDirection: 'row', alignItems: 'center', maxWidth: '65%' },
});
