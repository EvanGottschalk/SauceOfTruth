// Picture content for generated images (next/og ImageResponse): app icons and the link-preview
// card. ImageResponse supports only a subset of CSS (flexbox, no classes), so these use inline
// styles, with every value coming from config.
import { OG_IMAGE, ICON_FILL, SITE_NAME } from '@config/site_metadata';
import {
  CAULDRON_ICON,
  GOLDEN_CAULDRON_PALETTE,
  WIZARD_ART,
  wizardStillLayers,
  type SpriteLayer,
  type SpritePalette,
} from '@config/sprites';
import { TEMPLE_TEXT } from '@config/ui_text';
import { SPRITE_VERSIONS, THEME_COLORS } from '@config/ui_config';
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

function GoldenCauldron({ scale }: { scale: number }) {
  return (
    <Sprite
      width={CAULDRON_ICON.width}
      height={CAULDRON_ICON.height}
      palette={GOLDEN_CAULDRON_PALETTE}
      layers={CAULDRON_ICON.layers}
      scale={scale}
    />
  );
}

// The cauldron of golden sauce, centered and scaled by whole pixels so it stays crisp. With
// `background`, it sits on the cave color; without, the rest of the icon is transparent.
export function CauldronIcon({ size, background }: { size: number; background: boolean }) {
  const scale = Math.max(1, Math.floor((size * ICON_FILL) / CAULDRON_ICON.width));
  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...(background && { background: THEME_COLORS.bg }),
      }}
    >
      <GoldenCauldron scale={scale} />
    </div>
  );
}

// The link-preview card: title, tagline, and the cauldron between the council's wizards.
// With an odd number of wizards, the middle one stands behind the cauldron.
export function TempleCard({ wizardColors }: { wizardColors: readonly string[] }) {
  const sideCount = Math.floor(wizardColors.length / 2);
  const middle = wizardColors.length % 2 === 1 ? wizardColors[sideCount] : undefined;
  const art = WIZARD_ART[SPRITE_VERSIONS.wizards];
  const wizard = (color: string, i: number) => (
    <Sprite
      key={i}
      width={art.size.width}
      height={art.size.height}
      palette={art.palette(color)}
      layers={wizardStillLayers(art)}
      scale={OG_IMAGE.scales[SPRITE_VERSIONS.wizards].wizard}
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
        {wizardColors.slice(0, sideCount).map(wizard)}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            margin: `0 ${OG_IMAGE.cauldronMarginPx}px`,
          }}
        >
          {middle && wizard(middle, sideCount)}
          <GoldenCauldron scale={OG_IMAGE.scales[SPRITE_VERSIONS.cauldron].cauldron} />
        </div>
        {wizardColors
          .slice(wizardColors.length - sideCount)
          .map((c, i) => wizard(c, i + wizardColors.length - sideCount))}
      </div>
    </div>
  );
}
