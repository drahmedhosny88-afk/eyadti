import { useLocalSearchParams } from 'expo-router';
import { BookingScreen, ConfirmationScreen, FawryScreen, PaymentFailedScreen } from '@/screens/booking';

export default function BookStep() {
  const { step } = useLocalSearchParams<{ step: string }>();
  if (step === 'confirmed') return <ConfirmationScreen />;
  if (step === 'fawry') return <FawryScreen />;
  if (step === 'failed') return <PaymentFailedScreen />;
  return <BookingScreen />;
}
