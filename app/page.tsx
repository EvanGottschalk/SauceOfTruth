import { TEMPLE_TEXT } from '@config/ui_text';

// Phase 0 placeholder for the Temple. The real scene is built in Phase 4.
export default function TemplePage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6 py-16 text-center">
      <h1 className="font-display text-xl leading-relaxed text-temple-gold sm:text-3xl">
        {TEMPLE_TEXT.title}
      </h1>
      <p className="text-lg text-temple-text sm:text-xl">{TEMPLE_TEXT.tagline}</p>
      <p className="max-w-md text-base text-temple-text-dim">{TEMPLE_TEXT.underConstruction}</p>
    </main>
  );
}
