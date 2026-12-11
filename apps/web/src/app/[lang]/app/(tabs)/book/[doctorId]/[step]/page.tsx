'use client';
import { useParams } from 'next/navigation';
import { BookingScreen, ConfirmationScreen, FawryScreen, PaymentFailedScreen } from '@/screens/booking';
export default function Page() {
  const { step } = useParams<{ step: string }>();
  if (step === 'confirmed') return <ConfirmationScreen />;
  if (step === 'fawry') return <FawryScreen />;
  if (step === 'failed') return <PaymentFailedScreen />;
  return <BookingScreen />;
}
