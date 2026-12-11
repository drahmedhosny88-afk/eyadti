import { Tabs } from 'expo-router';
import { CalendarDays, FolderHeart, Home, Search, User } from 'lucide-react-native';
import { colors, useUi } from '@eyadti/ui-mobile';
import { useT } from '@/lib/app';

export default function TabsLayout() {
  const t = useT(); const { locale } = useUi();
  const font = locale === 'ar' ? 'Cairo_600SemiBold' : 'PlusJakartaSans_600SemiBold';
  const icon = (I: typeof Home) => ({ color, focused }: { color: unknown; focused: boolean }) => <I size={22} color={String(color)} strokeWidth={focused ? 2.4 : 2} />;
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: colors.primary[700], tabBarInactiveTintColor: colors.ink[500],
      tabBarLabelStyle: { fontFamily: font, fontSize: 11 }, tabBarStyle: { minHeight: 60, paddingTop: 4 },
    }}>
      <Tabs.Screen name="index" options={{ title: t('nav.home'), tabBarIcon: icon(Home) }} />
      <Tabs.Screen name="doctors" options={{ title: t('nav.doctors'), tabBarIcon: icon(Search) }} />
      <Tabs.Screen name="appointments" options={{ title: t('nav.appointments'), tabBarIcon: icon(CalendarDays) }} />
      <Tabs.Screen name="records" options={{ title: t('nav.records'), tabBarIcon: icon(FolderHeart) }} />
      <Tabs.Screen name="account" options={{ title: t('nav.account'), tabBarIcon: icon(User) }} />
    </Tabs>
  );
}
