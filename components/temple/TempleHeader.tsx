// The top-right corner (the sound icon, Sign Up and Log In), then the title and tagline with
// the About and Past Prophecies buttons.
import { SPEAKER_LAYER, SPEAKER_PALETTE, SPEAKER_SIZE, SPEAKER_SLASH_LAYER } from '@config/sprites';
import { TEMPLE_TEXT } from '@config/ui_text';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelSprite } from '@/components/ui/PixelSprite';

interface TempleHeaderProps {
  savedCount: number;
  soundOn: boolean;
  onToggleSound: () => void;
  onSignUp: () => void;
  onLogIn: () => void;
  onOpenAbout: () => void;
  onOpenHistory: () => void;
}

// A speaker icon; a slash is drawn through it while sound is off.
function SoundToggle({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <PixelButton
      variant="quiet"
      aria-label={TEMPLE_TEXT.soundLabel}
      aria-pressed={on}
      title={TEMPLE_TEXT.soundTooltip(on)}
      onClick={onToggle}
      className="flex min-w-11 items-center justify-center"
    >
      <PixelSprite
        width={SPEAKER_SIZE.width}
        height={SPEAKER_SIZE.height}
        palette={SPEAKER_PALETTE}
        layers={on ? [SPEAKER_LAYER] : [SPEAKER_LAYER, SPEAKER_SLASH_LAYER]}
        className="w-6"
      />
    </PixelButton>
  );
}

export function TempleHeader({
  savedCount,
  soundOn,
  onToggleSound,
  onSignUp,
  onLogIn,
  onOpenAbout,
  onOpenHistory,
}: TempleHeaderProps) {
  return (
    <header className="flex flex-col gap-3 py-2 md:pb-4">
      <div
        role="group"
        aria-label={TEMPLE_TEXT.accountBarLabel}
        className="flex items-center justify-end gap-2"
      >
        <SoundToggle on={soundOn} onToggle={onToggleSound} />
        <PixelButton aria-haspopup="dialog" onClick={onSignUp}>
          {TEMPLE_TEXT.signUp}
        </PixelButton>
        <PixelButton variant="quiet" aria-haspopup="dialog" onClick={onLogIn}>
          {TEMPLE_TEXT.logIn}
        </PixelButton>
      </div>
      <div className="flex flex-col items-center gap-3 text-center md:flex-row md:items-end md:justify-between md:text-left">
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
          <PixelButton variant="quiet" aria-haspopup="dialog" onClick={onOpenHistory}>
            {TEMPLE_TEXT.pastPropheciesButton(savedCount)}
          </PixelButton>
        </div>
      </div>
    </header>
  );
}
