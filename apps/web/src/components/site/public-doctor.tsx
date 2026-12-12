'use client';
import { useState } from 'react';
import Link from 'next/link';
import { Video, Stethoscope } from 'lucide-react';
import type { Doctor, VisitType } from '@eyadti/types';
import { useApp } from '@eyadti/core';
import { useHref } from '@/lib/hooks';
import { useT } from '@/lib/providers';
import { Card } from '@/components/ui/primitives';
import { PolicyBlock, SlotPicker } from '@/components/domain';
import { DoctorProfileView } from '@/screens/discover';

export function PublicDoctor({ d }: { d: Doctor }) {
  const t = useT(); const href = useHref();
  const [type, setType] = useState<VisitType>(d.fees.virtual != null ? 'virtual' : 'physical'); const [slot, setSlot] = useState<string>();
  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <DoctorProfileView d={d} bookHref={(ty) => href(`/app/book/${d.id}/slot?type=${ty}`)} slotsPreview={false} />
      {d.acceptingBookings && <aside className="lg:sticky lg:top-24 lg:self-start">
        <Card className="space-y-4">
          <div className="grid grid-cols-2 gap-2" role="radiogroup">
            {(['virtual', 'physical'] as const).map((ty) => d.fees[ty] != null && (
              <button key={ty} role="radio" aria-checked={type === ty} onClick={() => { setType(ty); setSlot(undefined); }} className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border text-sm font-bold ${type === ty ? 'border-primary-600 bg-primary-50 text-primary-700' : 'border-border'}`}>
                {ty === 'virtual' ? <Video className="h-4 w-4" aria-hidden /> : <Stethoscope className="h-4 w-4" aria-hidden />}{t(`visitType.${ty}Short`)}
              </button>
            ))}
          </div>
          <SlotPicker doctor={d} type={type} value={slot} onChange={setSlot} />
          <Link aria-disabled={!slot} onClick={() => useApp.getState().resetBooking({ doctorId: d.id, type, slotStart: slot })} href={slot ? href(`/app/book/${d.id}/summary?type=${type}&slot=${encodeURIComponent(slot)}`) : '#'}
            className={`flex min-h-[52px] items-center justify-center rounded-button bg-gradient-brand font-bold text-white ${!slot ? 'pointer-events-none opacity-50' : ''}`}>{type === 'virtual' ? t('doctor.bookVirtual') : t('doctor.bookPhysical')}</Link>
          <PolicyBlock compact />
        </Card>
      </aside>}
    </div>
  );
}
