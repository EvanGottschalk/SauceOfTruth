import type { Metadata } from 'next';
import Link from 'next/link';
import { HOME_PATH, NOT_FOUND_TEXT } from '@config/site_metadata';
import { NOTICE_LINK_CLASSES, TempleNotice } from '@/components/temple/TempleNotice';

export const metadata: Metadata = { title: NOT_FOUND_TEXT.title };

export default function NotFound() {
  return (
    <TempleNotice heading={NOT_FOUND_TEXT.heading} body={NOT_FOUND_TEXT.body}>
      <Link href={HOME_PATH} className={NOTICE_LINK_CLASSES}>
        {NOT_FOUND_TEXT.back}
      </Link>
    </TempleNotice>
  );
}
