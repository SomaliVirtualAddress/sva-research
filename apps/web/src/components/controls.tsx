'use client';

/** Labelled controls the screens repeat, composed only from shadcn/ui components. */
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Field, FieldLabel } from '@/components/ui/field';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

export function SwitchField({ label, checked, onCheckedChange }: { label: string; checked: boolean; onCheckedChange: (v: boolean) => void }) {
  const id = useId();
  return (
    <Field orientation="horizontal" className="min-h-11">
      <FieldLabel htmlFor={id} className="font-normal">{label}</FieldLabel>
      <Switch id={id} checked={checked} onCheckedChange={onCheckedChange} />
    </Field>
  );
}

export function SliderField({ label, value, min, max, step, format, onValueChange }: {
  label: string; value: number; min: number; max: number; step: number; format: (v: number) => string; onValueChange: (v: number) => void;
}) {
  const id = useId();
  return (
    <Field className="py-2">
      <div className="flex justify-between gap-3">
        <FieldLabel id={id} className="font-normal">{label}</FieldLabel>
        <span className="font-mono text-sm font-semibold whitespace-nowrap tabular-nums">{format(value)}</span>
      </div>
      <Slider
        aria-labelledby={id}
        value={[value]}
        min={min}
        max={max}
        step={step}
        onValueChange={(v) => onValueChange((v as number[])[0]!)}
      />
    </Field>
  );
}

export type Option<T> = { value: T; label: ReactNode; disabled?: boolean; title?: string };

/** Single-choice ToggleGroup for string or number values. Pressing the active item keeps it selected. */
export function OptionGroup<T extends string | number>({ label, value, onValueChange, options, mono, className }: {
  label: string; value: T; onValueChange: (v: T) => void; options: Option<T>[]; mono?: boolean; className?: string;
}) {
  return (
    <ToggleGroup
      aria-label={label}
      variant="outline"
      value={[String(value)]}
      onValueChange={(v) => {
        const next = options.find((o) => String(o.value) === v[0]);
        if (next) onValueChange(next.value);
      }}
      className={cn('flex-wrap', className)}
    >
      {options.map((o) => (
        <ToggleGroupItem key={String(o.value)} value={String(o.value)} disabled={o.disabled} title={o.title} className={cn(mono && 'font-mono')}>
          {o.label}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
