'use client';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { CheckCircle2 } from 'lucide-react';
import { api, areaIds, countryOf, specialtyIds } from '@eyadti/mocks';
import { countryIds, isValidEgMobile } from '@eyadti/core';
import { useT } from '@/lib/providers';
import { Button } from '@/components/ui/primitives';

export function LeadForm() {
  const t = useT();
  const schema = z.object({ name: z.string().trim().min(2, t('profile.nameRequired')), specialty: z.string().min(1, t('profile.genderRequired')), area: z.string().min(1, t('profile.genderRequired')), phone: z.string().refine(isValidEgMobile, t('auth.phoneInvalid')) });
  type V = z.infer<typeof schema>;
  const { register, handleSubmit, formState: { errors } } = useForm<V>({ resolver: zodResolver(schema) });
  const m = useMutation({ mutationFn: (v: V) => api.submitLead(v) });
  if (m.isSuccess) return <p role="status" className="flex items-center gap-2 rounded-xl bg-white/10 p-4 font-semibold"><CheckCircle2 className="h-5 w-5 text-primary-300" aria-hidden />{t('web.forDoctors.thanks')}</p>;
  const field = 'mt-1 min-h-[48px] w-full rounded-input border border-white/15 bg-white/95 px-3 text-ink-900 outline-none focus:ring-4 focus:ring-primary-300/50';
  const Err = ({ m: msg }: { m?: string }) => (msg ? <span role="alert" className="mt-1 block text-xs font-semibold text-[#FDA4AF]">{msg}</span> : null);
  return (
    <form onSubmit={handleSubmit((v) => m.mutate(v))} className="space-y-3" noValidate>
      <label className="block text-sm font-semibold">{t('web.forDoctors.name')}<input className={field} {...register('name')} autoComplete="name" /><Err m={errors.name?.message} /></label>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-semibold">{t('web.forDoctors.specialty')}<select className={field} {...register('specialty')}><option value="" />{specialtyIds.map((s) => <option key={s} value={s}>{t(`specialty.${s}`)}</option>)}</select><Err m={errors.specialty?.message} /></label>
        <label className="block text-sm font-semibold">{t('web.forDoctors.area')}<select className={field} {...register('area')}><option value="" />{countryIds.map((c) => <optgroup key={c} label={t(`country.${c}`)}>{areaIds.filter((a) => countryOf(a) === c).map((a) => <option key={a} value={a}>{t(`area.${a}`)}</option>)}</optgroup>)}</select><Err m={errors.area?.message} /></label>
      </div>
      <label className="block text-sm font-semibold">{t('web.forDoctors.phone')}<div dir="ltr" className="mt-1 flex overflow-hidden rounded-input bg-white/95 text-ink-900"><span className="flex items-center border-e border-border px-3 font-semibold">+20</span><input type="tel" inputMode="numeric" className="min-h-[48px] flex-1 bg-transparent px-3 outline-none" placeholder="10 1234 5678" {...register('phone')} /></div><Err m={errors.phone?.message} /></label>
      <Button block size="lg" type="submit" loading={m.isPending} variant="white">{t('web.forDoctors.submit')}</Button>
    </form>
  );
}
