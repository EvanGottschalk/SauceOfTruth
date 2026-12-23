'use client';
// "About the Temple": what the Temple is, who sits on the council, how the count works, a word
// of caution, and what happens to the visitor's questions.
import { ABOUT_TEXT } from '@config/ui_text';
import { Drawer } from '@/components/ui/Drawer';
import type { Seat } from '@/lib/temple/seats';

interface AboutTempleProps {
  open: boolean;
  onClose: () => void;
  seats: readonly Seat[];
  minQuorum: number;
}

function Heading({ children }: { children: string }) {
  return <h3 className="mt-2 font-display text-xs leading-relaxed text-temple-gold">{children}</h3>;
}

export function AboutTemple({ open, onClose, seats, minQuorum }: AboutTempleProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={ABOUT_TEXT.title}
      closeLabel={ABOUT_TEXT.close}
      closeStyle="icon"
      placement="center"
    >
      <p>{ABOUT_TEXT.intro}</p>
      <p>{ABOUT_TEXT.sauceColors}</p>

      <Heading>{ABOUT_TEXT.councilHeading}</Heading>
      <p>{ABOUT_TEXT.councilIntro}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-1">
        {seats.map((seat) => (
          <li key={seat.id} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="inline-block size-3"
              style={{ backgroundColor: seat.color }}
            />
            {seat.displayName}
          </li>
        ))}
      </ul>

      <Heading>{ABOUT_TEXT.countHeading}</Heading>
      <ul className="flex list-disc flex-col gap-2 pl-5">
        {ABOUT_TEXT.countRules(minQuorum).map((rule) => (
          <li key={rule}>{rule}</li>
        ))}
      </ul>

      <Heading>{ABOUT_TEXT.cautionHeading}</Heading>
      <p>{ABOUT_TEXT.caution}</p>

      <Heading>{ABOUT_TEXT.privacyHeading}</Heading>
      <p>{ABOUT_TEXT.privacy}</p>
    </Drawer>
  );
}
