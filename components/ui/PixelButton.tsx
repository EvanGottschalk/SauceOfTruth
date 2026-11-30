// The Temple's chunky pixel button. 'primary' glows like torchlight; 'quiet' is stone.
import type { ButtonHTMLAttributes } from 'react';

interface PixelButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'quiet';
}

const VARIANT_CLASSES = {
  primary:
    'border-temple-torch-glow bg-temple-torch text-temple-bg hover:bg-temple-torch-glow disabled:opacity-50',
  quiet:
    'border-temple-stone-light bg-temple-stone text-temple-text hover:border-temple-gold hover:text-temple-gold',
} as const;

export function PixelButton({
  variant = 'primary',
  className = '',
  type = 'button',
  ...props
}: PixelButtonProps) {
  return (
    <button
      type={type}
      className={`pixel-button min-h-11 border-2 px-4 py-2 font-display text-xs leading-relaxed disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
}
