import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ImageResponse } from 'next/og';
import { BALL, BRAND, MARK } from '@/lib/brand';
import type { PageEntry } from '@/lib/pages';

export const OG_SIZE = { width: 1200, height: 630 } as const;
// Google Sans Flex has no TTF available offline (next/font serves woff2, which Satori cannot read), so cards use Geist.
const FONT_DIR = join(process.cwd(), 'node_modules/geist/dist/fonts/geist-sans');
/** Night-blue to brand-blue sky: the hero gradient's upper stops, so white text stays readable everywhere on the card. */
const SKY = 'linear-gradient(180deg, #050a17 0%, #0a1733 30%, #0b2f86 72%, #1f5bff 100%)';

/** Social-card image URL for a page slug, relative to the site origin. */
export function ogImagePath(slug: string): string {
  return `/og/${slug}/`;
}

/** Renders the 1200×630 social card for a page: mark, title, tagline and domain on the night-to-blue sky. Returns an ImageResponse (PNG). */
export async function renderCard(page: PageEntry): Promise<ImageResponse> {
  const [semibold, regular] = await Promise.all([
    readFile(join(FONT_DIR, 'Geist-SemiBold.ttf')),
    readFile(join(FONT_DIR, 'Geist-Regular.ttf')),
  ]);
  const markPx = 60;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 72, backgroundImage: SKY, color: '#ffffff', fontFamily: 'Geist' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <svg width={markPx} height={markPx} viewBox={`0 0 ${MARK.size} ${MARK.size}`}>
            <rect width={MARK.size} height={MARK.size} rx={MARK.radius} fill={BRAND.blueOnDark} />
            <ellipse cx={BALL.cx} cy={BALL.cy} rx={BALL.rx} ry={BALL.ry} fill={BRAND.ball} />
          </svg>
          <div style={{ fontSize: 44, fontWeight: 600, letterSpacing: '-0.03em' }}>boing</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
          <div style={{ fontSize: 64, fontWeight: 600, lineHeight: 1.06, letterSpacing: '-0.04em', maxWidth: 1000 }}>{page.title}</div>
          <div style={{ fontSize: 32, color: 'rgba(255,255,255,0.78)' }}>{page.tagline}</div>
        </div>
        <div style={{ fontSize: 26, color: 'rgba(255,255,255,0.78)' }}>boing.aayushbharti.in</div>
      </div>
    ),
    {
      ...OG_SIZE,
      fonts: [
        { name: 'Geist', data: semibold, weight: 600, style: 'normal' },
        { name: 'Geist', data: regular, weight: 400, style: 'normal' },
      ],
    },
  );
}
