'use client';

/**
 * shadcn/ui-style primitives on Base UI, styled with the SVA design system tokens.
 */
import { Switch as BaseSwitch } from '@base-ui/react/switch';
import { Slider as BaseSlider } from '@base-ui/react/slider';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary';
export function Button({ variant = 'secondary', className = '', ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: Variant }) {
  const base = 'inline-flex min-h-11 items-center justify-center gap-2 rounded px-4 font-heading text-[15px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-50';
  const look = variant === 'primary'
    ? 'bg-primary text-on-primary hover:bg-primary-hover'
    : 'border border-border-strong bg-surface text-ink hover:bg-surface-soft';
  return <button type="button" className={`${base} ${look} ${className}`} {...p} />;
}

export function Switch({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <label className="flex min-h-11 items-center justify-between gap-3 text-[15px]">
      <span>{label}</span>
      <BaseSwitch.Root
        checked={checked}
        onCheckedChange={onChange}
        className="relative flex h-[26px] w-11 shrink-0 cursor-pointer rounded-full bg-border-strong p-[3px] transition-colors data-[checked]:bg-primary"
      >
        <BaseSwitch.Thumb className="block size-5 rounded-full bg-white shadow transition-transform data-[checked]:translate-x-[18px]" />
      </BaseSwitch.Root>
    </label>
  );
}

export function Slider({ label, value, min, max, step, format, onChange }: {
  label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onChange: (v: number) => void;
}) {
  return (
    <div className="py-2">
      <div className="flex justify-between gap-3 text-[15px]">
        <span>{label}</span>
        <span className="font-mono font-semibold whitespace-nowrap">{format(value)}</span>
      </div>
      <BaseSlider.Root value={value} min={min} max={max} step={step} onValueChange={(v) => onChange(v as number)}>
        <BaseSlider.Control className="flex h-7 w-full touch-none items-center">
          <BaseSlider.Track className="h-1.5 w-full rounded bg-hairline">
            <BaseSlider.Indicator className="rounded bg-primary" />
            <BaseSlider.Thumb aria-label={label} className="size-5 rounded-full border-2 border-primary bg-surface shadow" />
          </BaseSlider.Track>
        </BaseSlider.Control>
      </BaseSlider.Root>
    </div>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange, label, mono }: {
  options: { value: T; label: ReactNode; disabled?: boolean; title?: string }[]; value: T; onChange: (v: T) => void; label: string; mono?: boolean;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={on}
            disabled={o.disabled}
            title={o.title}
            onClick={() => onChange(o.value)}
            className={`min-h-10 min-w-11 rounded border px-3 text-[15px] font-bold disabled:cursor-not-allowed disabled:text-ink-faint ${mono ? 'font-mono' : 'font-heading'} ${on ? 'border-primary bg-primary text-on-primary' : 'border-border-strong bg-surface text-ink hover:bg-surface-soft'}`}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

export function Panel({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-[14px] border border-hairline bg-surface p-5 ${className}`}>
      {title && <h2 className="mb-3 font-heading text-[22px] leading-[30px] font-bold">{title}</h2>}
      {children}
    </section>
  );
}

export function useCopy() {
  return async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };
}

export const fmtM = (m: number) =>
  m >= 1000 ? `${(m / 1000).toLocaleString('en', { maximumFractionDigits: m >= 1e5 ? 0 : 1 })} km` : `${m.toLocaleString('en', { maximumFractionDigits: m < 10 ? 2 : 1 })} m`;
