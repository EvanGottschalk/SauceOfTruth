// The Temple's chunky pixel button. 'primary' glows like torchlight; 'quiet' is stone.
// Shape: 'square' (the default, pixel-sharp corners), 'pill' (fully rounded ends), 'circle'
// (a round icon button) or 'circleSmall' (a smaller round icon, set inline with text).
import type { ButtonHTMLAttributes } from 'react';

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'quiet';
  shape?: keyof typeof SHAPE_CLASSES;
}

const VARIANT_CLASSES = {
  primary:
    'border-temple-torch-glow bg-temple-torch text-temple-bg hover:bg-temple-torch-glow disabled:opacity-50',
  quiet:
    'border-temple-stone-light bg-temple-stone text-temple-text hover:border-temple-gold hover:text-temple-gold',
} as const;

const SHAPE_CLASSES = {
  square: 'min-h-11 px-4 py-2',
  pill: 'min-h-11 rounded-full px-5 py-2',
  circle: 'flex size-11 items-center justify-center rounded-full',
  circleSmall: 'flex size-7 shrink-0 items-center justify-center rounded-full',
} as const;

export function PixelButton({
  variant = 'primary',
  shape = 'square',
  className = '',
  type = 'button',
  ...props
}: PixelButtonProps) {
  return (
    <button
      type={type}
      className={`pixel-button border-2 font-display text-xs leading-relaxed disabled:cursor-not-allowed ${SHAPE_CLASSES[shape]} ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
