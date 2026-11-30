'use client'; // Error boundaries must be Client Components

import Link from 'next/link';
import { useEffect } from 'react';
import { ERROR_PAGE_TEXT, HOME_PATH } from '@config/site_metadata';
import { NOTICE_LINK_CLASSES, TempleNotice } from '@/components/temple/TempleNotice';
import { PixelButton } from '@/components/ui/PixelButton';

// Shown when rendering the Temple fails. (Errors while asking a question are handled inside
// the Temple itself; this is only for unexpected crashes.)
export default function TempleError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <TempleNotice heading={ERROR_PAGE_TEXT.heading} body={ERROR_PAGE_TEXT.body}>
      <title>{ERROR_PAGE_TEXT.title}</title>
      <PixelButton onClick={() => retry()}>{ERROR_PAGE_TEXT.retry}</PixelButton>
      <Link href={HOME_PATH} className={NOTICE_LINK_CLASSES}>
        {ERROR_PAGE_TEXT.back}
      </Link>
    </TempleNotice>
  );
}
