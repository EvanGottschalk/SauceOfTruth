// The title and tagline, plus the About, Sound and Past Prophecies buttons.
import { TEMPLE_TEXT } from '@config/ui_text';
import { PixelButton } from '@/components/ui/PixelButton';

interface TempleHeaderProps {
  savedCount: number;
  soundOn: boolean;
  onOpenAbout: () => void;
  onToggleSound: () => void;
  onOpenHistory: () => void;
}

export function TempleHeader({
  savedCount,
  soundOn,
  onOpenAbout,
  onToggleSound,
  onOpenHistory,
}: TempleHeaderProps) {
  return (
    <header className="flex flex-col items-center gap-3 py-2 text-center md:flex-row md:items-end md:justify-between md:pb-4 md:text-left">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-lg leading-relaxed text-temple-gold sm:text-2xl">
          {TEMPLE_TEXT.title}
        </h1>
        <p className="text-temple-text-dim sm:text-lg">{TEMPLE_TEXT.tagline}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <PixelButton variant="quiet" aria-haspopup="dialog" onClick={onOpenAbout}>
          {TEMPLE_TEXT.about}
        </PixelButton>
        <PixelButton
          variant="quiet"
          aria-label={TEMPLE_TEXT.soundLabel}
          aria-pressed={soundOn}
          onClick={onToggleSound}
        >
          {soundOn ? TEMPLE_TEXT.soundOn : TEMPLE_TEXT.soundOff}
        </PixelButton>
        <PixelButton variant="quiet" aria-haspopup="dialog" onClick={onOpenHistory}>
          {TEMPLE_TEXT.pastPropheciesButton(savedCount)}
        </PixelButton>
      </div>
    </header>
  );
}
