'use client';
// The Past Prophecies drawer: questions asked in this browser, newest first. Choosing one
// reopens its answer in the dialogue box.
import { useMemo } from 'react';
import { SITE_LANG } from '@config/site_metadata';
import { HISTORY_CONFIG } from '@config/ui_config';
import { HISTORY_TEXT } from '@config/ui_text';
import { Drawer } from '@/components/ui/Drawer';
import { PixelButton } from '@/components/ui/PixelButton';
import type { Prophecy } from '@/lib/temple/history';
import { describeTally } from '@/lib/temple/meter';

interface PastPropheciesProps {
  open: boolean;
  onClose: () => void;
  prophecies: readonly Prophecy[];
  onSelect: (prophecy: Prophecy) => void;
  onClear: () => void;
}

export function PastProphecies({
  open,
  onClose,
  prophecies,
  onSelect,
  onClear,
}: PastPropheciesProps) {
  const dateFormat = useMemo(
    () => new Intl.DateTimeFormat(SITE_LANG, HISTORY_CONFIG.dateFormat),
    [],
  );
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={HISTORY_TEXT.title}
      closeLabel={HISTORY_TEXT.close}
    >
      <p className="text-sm text-temple-text-dim">{HISTORY_TEXT.intro}</p>
      {prophecies.length === 0 ? (
        <p>{HISTORY_TEXT.empty}</p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {prophecies.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => onSelect(p)}
                  className="flex w-full flex-col gap-1 border-2 border-temple-stone-light bg-temple-bg p-3 text-left hover:border-temple-gold"
                >
                  <span>{p.question}</span>
                  <span className="text-sm text-temple-gold">
                    {describeTally(p.tally).headline}
                  </span>
                  <span className="text-sm text-temple-text-dim">
                    {dateFormat.format(p.askedAt)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div>
            <PixelButton variant="quiet" onClick={onClear}>
              {HISTORY_TEXT.clearAll}
            </PixelButton>
          </div>
        </>
      )}
    </Drawer>
  );
}
