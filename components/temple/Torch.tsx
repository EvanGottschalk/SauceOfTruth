// A wall torch whose flame flickers. The flame holds still under prefers-reduced-motion.
import { TORCH_FLAME_LAYER, TORCH_PALETTE, TORCH_SIZE, TORCH_STICK_LAYER } from '@config/sprites';
import { PixelSprite } from '@/components/ui/PixelSprite';

export function Torch({ className = '' }: { className?: string }) {
  return (
    <PixelSprite
      width={TORCH_SIZE.width}
      height={TORCH_SIZE.height}
      palette={TORCH_PALETTE}
      layers={[{ ...TORCH_FLAME_LAYER, className: 'anim-flicker' }, TORCH_STICK_LAYER]}
      className={`torch-glow ${className}`}
    />
  );
}
