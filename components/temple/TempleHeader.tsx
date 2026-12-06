// The page's top-right corner (a round sound button, then Sign Up and Log In pills), and the
// header: the title and tagline with the About and Past Prophecies buttons.
import { SPEAKER_LAYER, SPEAKER_PALETTE, SPEAKER_SIZE, SPEAKER_SLASH_LAYER } from '@config/sprites';
import { TEMPLE_TEXT } from '@config/ui_text';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelSprite } from '@/components/ui/PixelSprite';

interface TempleCornerProps {
  soundOn: boolean;
  onToggleSound: () => void;
  onSignUp: () => void;
  onLogIn: () => void;
}

// Pinned to the top-right corner of the page itself (not the centered content column).
// On narrow screens the header leaves room beneath it (see TempleHeader).
export function TempleCorner({ soundOn, onToggleSound, onSignUp, onLogIn }: TempleCornerProps) {
  return (
    <div
      role="group"
      aria-label={TEMPLE_TEXT.accountBarLabel}
      className="absolute top-3 right-3 z-30 flex items-center gap-2 sm:top-4 sm:right-4"
    >
      <PixelButton
        variant="quiet"
        shape="circle"
        aria-label={TEMPLE_TEXT.soundLabel}
        aria-pressed={soundOn}
        title={TEMPLE_TEXT.soundTooltip(soundOn)}
        onClick={onToggleSound}
      >
        {/* A speaker; a slash is drawn through it while sound is off */}
        <PixelSprite
          width={SPEAKER_SIZE.width}
          height={SPEAKER_SIZE.height}
          palette={SPEAKER_PALETTE}
          layers={soundOn ? [SPEAKER_LAYER] : [SPEAKER_LAYER, SPEAKER_SLASH_LAYER]}
          className="w-5"
        />
      </PixelButton>
      <PixelButton shape="pill" aria-haspopup="dialog" onClick={onSignUp}>
        {TEMPLE_TEXT.signUp}
      </PixelButton>
      <PixelButton variant="quiet" shape="pill" aria-haspopup="dialog" onClick={onLogIn}>
        {TEMPLE_TEXT.logIn}
      </PixelButton>
    </div>
  );
}

interface TempleHeaderProps {
  savedCount: number;
  onOpenAbout: () => void;
  onOpenHistory: () => void;
}

export function TempleHeader({ savedCount, onOpenAbout, onOpenHistory }: TempleHeaderProps) {
  return (
    // pt-12 on narrow screens keeps the centered title clear of the corner buttons
    <header className="flex flex-col items-center gap-3 pt-12 pb-2 text-center md:flex-row md:items-end md:justify-between md:pt-2 md:pb-4 md:text-left">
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
    </header>
  );
}
