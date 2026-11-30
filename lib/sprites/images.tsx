// Picture content for generated images (next/og ImageResponse): app icons and the link-preview
// card. ImageResponse supports only a subset of CSS (flexbox, no classes), so these use inline
// styles, with every value coming from config.
import { OG_IMAGE, ICON_FILL, SITE_NAME } from '@config/site_metadata';
import {
  ALTAR_LAYERS,
  ALTAR_PALETTE,
  ALTAR_SIZE,
  FIGURE_SIZE,
  WIZARD_STILL_LAYERS,
  ZOT_PALETTE,
  ZOT_PORTRAIT,
  ZOT_STILL_LAYERS,
  wizardPalette,
  type SpriteLayer,
  type SpritePalette,
} from '@config/sprites';
import { TEMPLE_TEXT } from '@config/ui_text';
import { THEME_COLORS } from '@config/ui_config';
import { spriteSvg, svgDataUri } from './svg';

function Sprite(props: {
  width: number;
  height: number;
  palette: SpritePalette;
  layers: readonly SpriteLayer[];
  scale: number;
}) {
  const { width, height, palette, layers, scale } = props;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- ImageResponse renders plain <img> only
    <img
      alt=""
      width={width * scale}
      height={height * scale}
      src={svgDataUri(spriteSvg(width, height, palette, layers, scale))}
    />
  );
}

// Zot's portrait centered on the cave color, scaled by whole pixels so it stays crisp.
export function PortraitIcon({ size }: { size: number }) {
  const scale = Math.max(1, Math.floor((size * ICON_FILL) / ZOT_PORTRAIT.width));
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: THEME_COLORS.bg,
      }}
    >
      <Sprite
        width={ZOT_PORTRAIT.width}
        height={ZOT_PORTRAIT.height}
        palette={ZOT_PALETTE}
        layers={ZOT_PORTRAIT.layers}
        scale={scale}
      />
    </div>
  );
}

// The link-preview card: title, tagline, and Zot at his altar between the council's wizards.
export function TempleCard({ wizardColors }: { wizardColors: readonly string[] }) {
  const half = Math.ceil(wizardColors.length / 2);
  const wizard = (color: string, i: number) => (
    <Sprite
      key={i}
      width={FIGURE_SIZE.width}
      height={FIGURE_SIZE.height}
      palette={wizardPalette(color)}
      layers={WIZARD_STILL_LAYERS}
      scale={OG_IMAGE.wizardScale}
    />
  );
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: OG_IMAGE.paddingPx,
        color: THEME_COLORS.text,
        backgroundColor: THEME_COLORS.bg,
        backgroundImage: `radial-gradient(ellipse at 50% 85%, ${THEME_COLORS.torch}${OG_IMAGE.torchGlowAlpha}, transparent 60%), linear-gradient(to bottom, ${THEME_COLORS.bg}, ${THEME_COLORS.caveWall} 60%, ${THEME_COLORS.floor})`,
        border: `${OG_IMAGE.framePx}px solid ${THEME_COLORS.stoneLight}`,
      }}
    >
      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: OG_IMAGE.textGapPx,
        }}
      >
        <div
          style={{
            fontSize: OG_IMAGE.titleSize,
            color: THEME_COLORS.gold,
            letterSpacing: OG_IMAGE.titleSpacing,
          }}
        >
          {SITE_NAME}
        </div>
        <div style={{ fontSize: OG_IMAGE.taglineSize, color: THEME_COLORS.textDim }}>
          {TEMPLE_TEXT.tagline}
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: OG_IMAGE.figureGapPx }}>
        {wizardColors.slice(0, half).map(wizard)}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            margin: `0 ${OG_IMAGE.zotMarginPx}px`,
          }}
        >
          <Sprite
            width={FIGURE_SIZE.width}
            height={FIGURE_SIZE.height}
            palette={ZOT_PALETTE}
            layers={ZOT_STILL_LAYERS}
            scale={OG_IMAGE.zotScale}
          />
          <div
            style={{ display: 'flex', marginTop: -OG_IMAGE.altarOverlapRows * OG_IMAGE.zotScale }}
          >
            <Sprite
              width={ALTAR_SIZE.width}
              height={ALTAR_SIZE.height}
              palette={ALTAR_PALETTE}
              layers={ALTAR_LAYERS}
              scale={OG_IMAGE.zotScale}
            />
          </div>
        </div>
        {wizardColors.slice(half).map((c, i) => wizard(c, i + half))}
      </div>
    </div>
  );
}
