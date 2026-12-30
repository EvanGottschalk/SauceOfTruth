// The page's top-right corner (a round sound button, then Sign Up and Log In pills while logged
// out, or one pill with the questions left that opens the Account drawer while logged in, with
// Past Prophecies beneath it), and the header: the title, and the tagline with a small round "?"
// that opens "About the Temple".
import type { CSSProperties } from 'react';
import { SPEAKER_LAYER, SPEAKER_PALETTE, SPEAKER_SIZE, SPEAKER_SLASH_LAYER } from '@config/sprites';
import { PAGE_TITLE } from '@config/ui_config';
import { ACCOUNT_TEXT, TEMPLE_TEXT } from '@config/ui_text';
import { PixelButton } from '@/components/ui/PixelButton';
import { PixelSprite } from '@/components/ui/PixelSprite';
import type { AccountState } from '@/hooks/useAccount';
import { LOGO_CLEARANCE_PX } from './SiteLogo';

interface TempleCornerProps {
  soundOn: boolean;
  onToggleSound: () => void;
  account: AccountState; // Past Prophecies shows only while logged in
  onOpenAccount: () => void;
  savedCount: number;
  onOpenHistory: () => void;
}

// Pinned to the top-right corner of the page itself (not the centered content column).
// On narrow screens the header leaves room beneath it (see TempleHeader).
export function TempleCorner({
  soundOn,
  onToggleSound,
  account,
  onOpenAccount,
  savedCount,
  onOpenHistory,
}: TempleCornerProps) {
  const { loggedIn, me } = account;
  // Disabled until Privy is ready, and with a note when accounts aren't set up on the server
  const loginDisabled = !account.available || !account.ready;
  const loginTitle = account.available ? undefined : ACCOUNT_TEXT.unavailable;
  const summary = me ? ACCOUNT_TEXT.questionsLeft(me.balance.total) : ACCOUNT_TEXT.questionsLoading;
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
        {loggedIn ? (
          <PixelButton
            variant="quiet"
            shape="pill"
            aria-haspopup="dialog"
            aria-label={ACCOUNT_TEXT.accountButtonLabel(summary)}
            onClick={onOpenAccount}
          >
            {summary}
          </PixelButton>
        ) : (
          <>
            <PixelButton
              shape="pill"
              aria-haspopup="dialog"
              disabled={loginDisabled}
              title={loginTitle}
              onClick={account.logIn}
            >
              {TEMPLE_TEXT.signUp}
            </PixelButton>
            <PixelButton
              variant="quiet"
              shape="pill"
              aria-haspopup="dialog"
              disabled={loginDisabled}
              title={loginTitle}
              onClick={account.logIn}
            >
              {TEMPLE_TEXT.logIn}
            </PixelButton>
          </>
        )}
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

// Everything about the title comes from PAGE_TITLE. Responsive values go through CSS variables.
const FONT_CLASSES = { display: 'font-display', body: 'font-body' } as const;

function headerStyle(loggedIn: boolean): CSSProperties {
  const { spaceAbovePx, loggedInExtraSpacePx, spaceBelowPx } = PAGE_TITLE;
  const extra = loggedIn ? loggedInExtraSpacePx : 0;
  return {
    '--logo-clearance': `${LOGO_CLEARANCE_PX}px`,
    '--title-space-above': `${spaceAbovePx.base + extra}px`,
    '--title-space-above-md': `${spaceAbovePx.md + extra}px`,
    '--title-space-above-lg': `${spaceAbovePx.lg}px`,
    '--title-space-below': `${spaceBelowPx}px`,
  } as CSSProperties;
}

const TITLE_STYLE = {
  '--title-size': `${PAGE_TITLE.fontSizePx.base}px`,
  '--title-size-sm': `${PAGE_TITLE.fontSizePx.sm}px`,
  color: PAGE_TITLE.color,
  lineHeight: PAGE_TITLE.lineHeight,
  letterSpacing: PAGE_TITLE.letterSpacingPx,
  fontWeight: PAGE_TITLE.fontWeight,
  textShadow: PAGE_TITLE.textShadow,
  textTransform: PAGE_TITLE.uppercase ? 'uppercase' : 'none',
} as CSSProperties;

export function TempleHeader({ onOpenAbout, loggedIn }: TempleHeaderProps) {
  return (
    // Below lg the centered title starts below the logo and the corner buttons (more so while
    // logged in, when the corner has two rows). (Below lg there's no room for all three on one
    // line.) From lg up, the title sits between them instead, shifted right so it clears the logo
    // until the page is wide enough (xl) to clear it anyway.
    <header
      style={headerStyle(loggedIn)}
      className="flex flex-col items-center gap-(--title-space-below) pt-(--title-space-above) pb-2 text-center md:pt-(--title-space-above-md) lg:items-start lg:pt-(--title-space-above-lg) lg:pb-4 lg:pl-(--logo-clearance) lg:text-left xl:pl-0"
    >
      <h1
        style={TITLE_STYLE}
        className={`text-(length:--title-size) sm:text-(length:--title-size-sm) ${FONT_CLASSES[PAGE_TITLE.font]}`}
      >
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
