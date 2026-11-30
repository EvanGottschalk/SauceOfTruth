'use client';
// Types text out one character at a time. Hidden from screen readers: the dialogue box puts the
// full text in an aria-live region at once. Give it a `key` of the text so a new text restarts it.
import { useEffect, useState } from 'react';
import { MOTION } from '@config/ui_config';
import { DIALOGUE_TEXT } from '@config/ui_text';

interface TypewriterProps {
  text: string;
  animate: boolean; // false shows the whole text at once (reduced motion, reopened answers)
}

export function Typewriter({ text, animate }: TypewriterProps) {
  const [count, setCount] = useState(animate ? 0 : text.length);
  const typing = animate && count < text.length;

  useEffect(() => {
    if (!typing) return;
    const timer = setTimeout(() => setCount((c) => c + 1), MOTION.typewriterCharMs);
    return () => clearTimeout(timer);
  }, [typing, count]);

  if (!typing) return <span aria-hidden="true">{text}</span>;
  return (
    // While typing, an invisible full copy reserves the final height, so the box doesn't grow.
    <span aria-hidden="true" className="grid">
      <span className="invisible col-start-1 row-start-1">{text}</span>
      <span className="col-start-1 row-start-1">
        {text.slice(0, count)}
        <span className="anim-caret text-temple-gold">{DIALOGUE_TEXT.caret}</span>
      </span>
    </span>
  );
}
