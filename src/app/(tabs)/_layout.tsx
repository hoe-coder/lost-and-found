import { Tabs } from 'expo-router/js-tabs';
import { BottomNavigation } from '../../layout/BottomNavigation';
import { useThemeColors } from '../../theme/colors';

export default function MainTabs() {
  const { background: backgroundColor } = useThemeColors();

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{ headerShown: false, sceneStyle: { backgroundColor } }}
      tabBar={(props) => <BottomNavigation {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Home' }} />
      <Tabs.Screen name="my-reports" options={{ title: 'My Reports' }} />
      <Tabs.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Tabs.Screen name="inbox" options={{ title: 'Inbox' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', href: null }} />
    </Tabs>
  );
}
