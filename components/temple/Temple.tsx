'use client';
// The Temple: the whole V1 page. Owns the question state (useAsk), the history (useHistory)
// and which collapsible sections are open.
import { useMemo, useState, type CSSProperties } from 'react';
import { DOM_IDS, PAGE_BOTTOM_SPACE_PX } from '@config/ui_config';
import { DialogueBox } from '@/components/zot/DialogueBox';
import { useAccount } from '@/hooks/useAccount';
import { useAsk } from '@/hooks/useAsk';
import { useHistory } from '@/hooks/useHistory';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useAskSounds, useSoundSetting } from '@/hooks/useSound';
import { councilProgress, isJudging, sauceMood, seatOutcomes } from '@/lib/temple/askState';
import type { Prophecy } from '@/lib/temple/history';
import { sauceLookOf } from '@/lib/temple/sauce';
import type { Seat } from '@/lib/temple/seats';
import { AboutTemple } from './AboutTemple';
import { AccountNotice, type AccountAction } from './AccountNotice';
import { AnswerPanel } from './AnswerPanel';
import { PastProphecies } from './PastProphecies';
import { SiteLogoLink } from './SiteLogo';
import { TempleCorner, TempleHeader } from './TempleHeader';
import { TempleScene } from './TempleScene';

const NO_ENTRIES: ReadonlySet<string> = new Set();

// The empty space below the page's last element, as CSS variables for the md breakpoint
const MAIN_STYLE = {
  '--page-bottom-space': `${PAGE_BOTTOM_SPACE_PX.base}px`,
  '--page-bottom-space-md': `${PAGE_BOTTOM_SPACE_PX.md}px`,
} as CSSProperties;

interface TempleProps {
  seats: Seat[];
  minQuorum: number; // Shown in "About the Temple" (passed in so config/zot.ts stays server-side)
}

export function Temple({ seats, minQuorum }: TempleProps) {
  const seatIds = useMemo(() => seats.map((s) => s.id), [seats]);
  const account = useAccount();
  const history = useHistory();
  const { state, ask, reset, restore } = useAsk(seatIds, { onVerdict: history.add });
  const reducedMotion = useReducedMotion();
  const sound = useSoundSetting();
  useAskSounds(state, sound.enabled);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [accountAction, setAccountAction] = useState<AccountAction>('signUp');
  const openAccount = (action: AccountAction) => {
    setAccountAction(action);
    setAccountOpen(true);
  };

  const [reasoningOpen, setReasoningOpen] = useState(false);
  const [councilOpen, setCouncilOpen] = useState(false);
  const [openEntries, setOpenEntries] = useState(NO_ENTRIES);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Every new answer starts with its sections collapsed.
  const collapseAll = () => {
    setReasoningOpen(false);
    setCouncilOpen(false);
    setOpenEntries(NO_ENTRIES);
  };

  const toggleEntry = (id: string) =>
    setOpenEntries((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  // Choosing a wizard opens its words and moves focus there.
  const selectWizard = (id: string) => {
    setCouncilOpen(true);
    setOpenEntries((prev) => new Set(prev).add(id));
    requestAnimationFrame(() => {
      const entry = document.getElementById(DOM_IDS.councilEntry(id));
      entry?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
      entry?.focus({ preventScroll: true });
    });
  };

  const selectProphecy = (prophecy: Prophecy) => {
    collapseAll();
    restore(prophecy);
    setHistoryOpen(false);
  };

  const showAnswerPanel = state.result !== null || seatOutcomes(state).length > 0;

  return (
    <main
      style={MAIN_STYLE}
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-4 px-3 pb-(--page-bottom-space) sm:px-6 md:gap-0 md:pb-(--page-bottom-space-md)"
    >
      {/* No top padding: the space above the title is PAGE_TITLE.spaceAbovePx. The space below
          is PAGE_BOTTOM_SPACE_PX. */}
      <SiteLogoLink />
      <TempleCorner
        soundOn={sound.enabled}
        onToggleSound={sound.toggle}
        onSignUp={() => openAccount('signUp')}
        onLogIn={() => openAccount('logIn')}
        loggedIn={account.loggedIn}
        savedCount={history.prophecies.length}
        onOpenHistory={() => setHistoryOpen(true)}
      />
      <TempleHeader loggedIn={account.loggedIn} onOpenAbout={() => setAboutOpen(true)} />
      <TempleScene
        seats={seats}
        statuses={state.seats}
        mood={sauceMood(state)}
        look={sauceLookOf(state)}
        onSelectWizard={selectWizard}
        onOpenAbout={() => setAboutOpen(true)}
      />
      <DialogueBox
        state={state}
        progress={councilProgress(state)}
        judging={isJudging(state)}
        reducedMotion={reducedMotion}
        onAsk={(question) => {
          collapseAll();
          void ask(question);
        }}
        onReset={() => {
          collapseAll();
          reset();
        }}
      />
      {showAnswerPanel && (
        <AnswerPanel
          seats={seats}
          state={state}
          reasoningOpen={reasoningOpen}
          onToggleReasoning={() => setReasoningOpen((o) => !o)}
          councilOpen={councilOpen}
          onToggleCouncil={() => setCouncilOpen((o) => !o)}
          openEntries={openEntries}
          onToggleEntry={toggleEntry}
        />
      )}
      <PastProphecies
        open={historyOpen}
        onClose={() => setHistoryOpen(false)}
        prophecies={history.prophecies}
        onSelect={selectProphecy}
        onClear={history.clear}
      />
      <AboutTemple
        open={aboutOpen}
        onClose={() => setAboutOpen(false)}
        seats={seats}
        minQuorum={minQuorum}
      />
      <AccountNotice
        open={accountOpen}
        action={accountAction}
        onClose={() => setAccountOpen(false)}
      />
    </main>
  );
}
