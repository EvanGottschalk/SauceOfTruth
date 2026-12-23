// The page's top-right corner (a round sound button, then Sign Up and Log In pills, with Past
// Prophecies beneath them while logged in), and the header: the title, and the tagline with a
// small round "?" that opens "About the Temple".
import type { CSSProperties } from 'react';
import { SPEAKER_LAYER, SPEAKER_PALETTE, SPEAKER_SIZE, SPEAKER_SLASH_LAYER } from '@config/sprites';
import { TEMPLE_TEXT } from '@config/ui_text';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelSprite } from '@/components/ui/PixelSprite';
import { LOGO_CLEARANCE_PX } from './SiteLogo';

interface TempleCornerProps {
  soundOn: boolean;
  onToggleSound: () => void;
  onSignUp: () => void;
  onLogIn: () => void;
  loggedIn: boolean; // Past Prophecies shows only while logged in
  savedCount: number;
  onOpenHistory: () => void;
}

// Pinned to the top-right corner of the page itself (not the centered content column).
// On narrow screens the header leaves room beneath it (see TempleHeader).
export function TempleCorner({
  soundOn,
  onToggleSound,
  onSignUp,
  onLogIn,
  loggedIn,
  savedCount,
  onOpenHistory,
}: TempleCornerProps) {
  return (
    <div className="absolute top-3 right-3 z-30 flex flex-col items-end gap-2 sm:top-4 sm:right-4">
      <div
        role="group"
        aria-label={TEMPLE_TEXT.accountBarLabel}
        className="flex items-center gap-2"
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
      {loggedIn && (
        <PixelButton variant="quiet" aria-haspopup="dialog" onClick={onOpenHistory}>
          {TEMPLE_TEXT.pastPropheciesButton(savedCount)}
        </PixelButton>
      )}
    </div>
  );
}

interface TempleHeaderProps {
  onOpenAbout: () => void;
  loggedIn: boolean; // The corner is two rows tall while logged in (Past Prophecies)
}

const HEADER_STYLE = { '--logo-clearance': `${LOGO_CLEARANCE_PX}px` } as CSSProperties;

export function TempleHeader({ onOpenAbout, loggedIn }: TempleHeaderProps) {
  return (
    // Below lg the centered title starts below the logo and the corner buttons: one row (pt-12),
    // or two while logged in (pt-28). (Below lg there's no room for all three on one line.) From
    // lg up, the title sits between them instead, shifted right so it clears the logo until the
    // page is wide enough (xl) to clear it anyway.
    <header
      style={HEADER_STYLE}
      className={`flex flex-col items-center gap-2 pb-2 text-center lg:items-start lg:pt-2 lg:pb-4 lg:pl-(--logo-clearance) lg:text-left xl:pl-0 ${loggedIn ? 'pt-28' : 'pt-12'}`}
    >
      <h1 className="font-display text-lg leading-relaxed text-temple-gold sm:text-2xl">
        {TEMPLE_TEXT.title}
      </h1>
      <div className="flex items-center gap-2">
        <p className="text-temple-text-dim sm:text-lg">{TEMPLE_TEXT.tagline}</p>
        <PixelButton
          variant="quiet"
          shape="circleSmall"
          aria-label={TEMPLE_TEXT.learnMore}
          aria-haspopup="dialog"
          title={TEMPLE_TEXT.learnMore}
          onClick={onOpenAbout}
        >
          {TEMPLE_TEXT.learnMoreIcon}
        </PixelButton>
      </div>
    </header>
  );
}
