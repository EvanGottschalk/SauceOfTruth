'use client';
// The RPG dialogue box. Idle: the question input. Convening: the council's progress.
// Answered: the Sauce's verdict, typed out. Error: the Sauce's explanation, with retry options.
// Screen readers get each new line at once through the aria-live region.
import {
  useId,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type KeyboardEvent,
} from 'react';
import { QUESTION_LIMITS } from '@config/limits';
import { DIALOGUE_BOX } from '@config/ui_config';
import { ASK_ERROR_TEXT, DIALOGUE_TEXT } from '@config/ui_text';
import { PixelButton } from '@/components/ui/PixelButton';
import type { AskState } from '@/lib/temple/askState';
import { Typewriter } from './Typewriter';

interface DialogueBoxProps {
  state: AskState;
  progress: { spoken: number; total: number };
  judging: boolean;
  reducedMotion: boolean;
  onAsk: (question: string) => void;
  onReset: () => void; // Back to the question input
}

function validate(question: string): string | null {
  if (question.length === 0) return ASK_ERROR_TEXT.empty;
  if (question.length < QUESTION_LIMITS.minChars) {
    return ASK_ERROR_TEXT.tooShort(QUESTION_LIMITS.minChars);
  }
  return null; // The input's maxLength stops questions that are too long
}

function liveText(state: AskState): string {
  if (state.phase === 'convening') return DIALOGUE_TEXT.convening;
  if (state.phase === 'answered' && state.result) {
    return `${DIALOGUE_TEXT.speaker}: ${state.result.zot.verdict}`;
  }
  if (state.phase === 'error' && state.error) {
    return `${DIALOGUE_TEXT.speaker}: ${state.error.message}`;
  }
  return '';
}

// The space below the box's last row, as CSS variables so it can change at the md breakpoint.
const BOX_STYLE = {
  '--box-space-below': `${DIALOGUE_BOX.spaceBelowPx.base}px`,
  '--box-space-below-md': `${DIALOGUE_BOX.spaceBelowPx.md}px`,
} as CSSProperties;

function SpeakerTag() {
  return (
    <p aria-hidden="true" className="font-display text-xs text-temple-gold">
      {DIALOGUE_TEXT.speaker}
    </p>
  );
}

export function DialogueBox({
  state,
  progress,
  judging,
  reducedMotion,
  onAsk,
  onReset,
}: DialogueBoxProps) {
  const [draft, setDraft] = useState('');
  const [problem, setProblem] = useState<string | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const inputId = useId();
  const countId = useId();
  const problemId = useId();

  const backToInput = (nextDraft: string) => {
    setDraft(nextDraft);
    setProblem(null);
    onReset();
    requestAnimationFrame(() => inputRef.current?.focus());
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const question = draft.trim();
    const issue = validate(question);
    setProblem(issue);
    if (!issue) onAsk(question);
  };

  // Enter asks; Shift+Enter adds a new line.
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  };

  return (
    <section
      style={BOX_STYLE}
      className="pixel-frame relative z-10 bg-temple-stone p-4 pb-(--box-space-below) md:-mt-14 md:p-6 md:pb-(--box-space-below-md)"
    >
      <div aria-live="polite" className="sr-only">
        {liveText(state)}
      </div>

      {state.phase === 'idle' && (
        <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
          <label
            htmlFor={inputId}
            className="font-display text-xs leading-relaxed text-temple-gold"
          >
            {DIALOGUE_TEXT.questionLabel}
          </label>
          <textarea
            ref={inputRef}
            id={inputId}
            rows={2}
            maxLength={QUESTION_LIMITS.maxChars}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              setProblem(null);
            }}
            onKeyDown={onKeyDown}
            placeholder={DIALOGUE_TEXT.placeholder}
            aria-describedby={problem ? `${countId} ${problemId}` : countId}
            aria-invalid={problem ? true : undefined}
            className="w-full resize-none border-2 border-temple-stone-light bg-temple-bg p-3 text-lg text-temple-text placeholder:text-temple-text-dim focus:border-temple-gold"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span id={countId} className="text-sm text-temple-text-dim">
              {DIALOGUE_TEXT.charCount(draft.length, QUESTION_LIMITS.maxChars)}
            </span>
            <PixelButton type="submit">{DIALOGUE_TEXT.ask}</PixelButton>
          </div>
          {problem && (
            <p id={problemId} role="alert" className="text-temple-no">
              {problem}
            </p>
          )}
        </form>
      )}

      {state.phase !== 'idle' && (
        <div className="flex flex-col gap-3">
          <p className="text-temple-text-dim">
            {DIALOGUE_TEXT.youAsked} <span className="text-temple-text">{state.question}</span>
          </p>

          {state.phase === 'convening' && (
            <p aria-hidden="true" className="text-lg">
              {judging ? DIALOGUE_TEXT.judging : DIALOGUE_TEXT.convening}{' '}
              <span className="text-temple-text-dim">
                {DIALOGUE_TEXT.progress(progress.spoken, progress.total)}
              </span>
            </p>
          )}

          {state.phase === 'answered' && state.result && (
            <>
              <SpeakerTag />
              <p className="text-xl leading-relaxed" data-testid="sauce-verdict">
                <Typewriter
                  key={state.result.zot.verdict}
                  text={state.result.zot.verdict}
                  animate={!reducedMotion && !state.restored}
                />
              </p>
              {state.restored && (
                <p className="text-sm text-temple-text-dim">{DIALOGUE_TEXT.restored}</p>
              )}
              <div>
                <PixelButton onClick={() => backToInput('')}>
                  {DIALOGUE_TEXT.askAnother}
                </PixelButton>
              </div>
            </>
          )}

          {state.phase === 'error' && state.error && (
            <>
              <SpeakerTag />
              <p aria-hidden="true" className="text-lg">
                {state.error.message}
              </p>
              <div className="flex flex-wrap gap-3">
                <PixelButton onClick={() => onAsk(state.question)}>
                  {DIALOGUE_TEXT.tryAgain}
                </PixelButton>
                <PixelButton variant="quiet" onClick={() => backToInput(state.question)}>
                  {DIALOGUE_TEXT.changeQuestion}
                </PixelButton>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
