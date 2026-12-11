import '../../global.css';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { AppProviders } from '@/lib/app';

export default function RootLayout() {
  return (
    <AppProviders>
      <StatusBar style="dark" />
      <Stack screenOptions={{ headerShown: false, animation: 'slide_from_right', contentStyle: { backgroundColor: 'transparent' } }}>
        <Stack.Screen name="visit/[id]/call" options={{ animation: 'fade', gestureEnabled: false }} />
        <Stack.Screen name="book/[doctorId]/[step]" />
      </Stack>
    </AppProviders>
  );
}
