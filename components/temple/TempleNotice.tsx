// A full-page notice in the temple's style, with the simmering cauldron of golden sauce: used
// by the 404 and error pages.
import type { ReactNode } from 'react';
import { Cauldron } from '@/components/sauce/Cauldron';
import { GOLDEN_SAUCE } from '@/lib/temple/sauce';

interface TempleNoticeProps {
  heading: string;
  body: string;
  children: ReactNode; // The actions (links / buttons)
}

export function TempleNotice({ heading, body, children }: TempleNoticeProps) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <div className="pixel-frame flex max-w-lg flex-col items-center gap-5 bg-temple-stone p-8 text-center">
        <Cauldron mood="idle" look={GOLDEN_SAUCE} />
        <h1 className="font-display text-base leading-relaxed text-temple-gold sm:text-lg">
          {heading}
        </h1>
        <p className="text-lg">{body}</p>
        <div className="flex flex-wrap justify-center gap-3">{children}</div>
      </div>
    </main>
  );
}

// Link styled like a primary PixelButton.
export const NOTICE_LINK_CLASSES =
  'pixel-button inline-flex min-h-11 items-center border-2 border-temple-torch-glow bg-temple-torch px-4 py-2 font-display text-xs leading-relaxed text-temple-bg hover:bg-temple-torch-glow';
