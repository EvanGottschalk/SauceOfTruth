'use client';
// The Account drawer, opened from the questions pill in the top-right corner while logged in:
// who's signed in, questions left (plan and extra), the embedded wallets with copy buttons, linked
// wallets with "Link a wallet", and Log Out. Plans and Manage subscription arrive with card
// payments (Plan 3, Phase 4).
import { useEffect, useState, type ReactNode } from 'react';
import { COPIED_FEEDBACK_MS, RENEWAL_DATE_FORMAT } from '@config/accounts';
import { PLANS } from '@config/pricing';
import { SITE_LANG } from '@config/site_metadata';
import { ACCOUNT_TEXT } from '@config/ui_text';
import { Drawer } from '@/components/ui/Drawer';
import { PixelButton } from '@/components/ui/PixelButton';
import type { AccountState } from '@/hooks/useAccount';
import type { MeResponse } from '@/lib/accounts/contract';

interface AccountDrawerProps {
  open: boolean;
  onClose: () => void;
  account: AccountState;
}

export function AccountDrawer({ open, onClose, account }: AccountDrawerProps) {
  const { me, meError } = account;
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={ACCOUNT_TEXT.title}
      closeLabel={ACCOUNT_TEXT.close}
    >
      {me ? (
        <AccountDetails me={me} onLinkWallet={account.linkWallet} />
      ) : meError ? (
        <div className="flex flex-col items-start gap-3">
          <p role="alert">{ACCOUNT_TEXT.loadError}</p>
          <PixelButton variant="quiet" onClick={() => void account.refresh()}>
            {ACCOUNT_TEXT.retry}
          </PixelButton>
        </div>
      ) : null}
      <PixelButton
        variant="quiet"
        className="mt-auto self-start"
        onClick={() => {
          onClose();
          void account.logOut();
        }}
      >
        {ACCOUNT_TEXT.logOut}
      </PixelButton>
    </Drawer>
  );
}

function AccountDetails({ me, onLinkWallet }: { me: MeResponse; onLinkWallet: () => void }) {
  const { user, balance } = me;
  const signedInAs = user.email ?? user.phone;
  const plan = balance.plan;
  const planName = plan ? PLANS[plan.plan].name : null;
  return (
    <>
      {signedInAs && (
        <Section heading={ACCOUNT_TEXT.signedInAs}>
          <p className="break-all">{signedInAs}</p>
        </Section>
      )}
      <Section heading={ACCOUNT_TEXT.questionsHeading}>
        <p>
          {plan && planName
            ? plan.usable
              ? ACCOUNT_TEXT.planLine(planName, plan.questionsLeft, formatDate(plan.periodEnd))
              : ACCOUNT_TEXT.planPaused(planName)
            : ACCOUNT_TEXT.noPlan}
        </p>
        <p>{ACCOUNT_TEXT.creditsLine(balance.credits)}</p>
      </Section>
      <Section heading={ACCOUNT_TEXT.walletsHeading}>
        <p className="text-temple-text-dim">{ACCOUNT_TEXT.walletsIntro}</p>
        <WalletRow label={ACCOUNT_TEXT.solanaWallet} address={user.solanaAddress} />
        <WalletRow label={ACCOUNT_TEXT.evmWallet} address={user.evmAddress} />
      </Section>
      <Section heading={ACCOUNT_TEXT.linkedHeading}>
        <p className="text-temple-text-dim">{ACCOUNT_TEXT.linkedIntro}</p>
        {user.linkedWallets.length === 0 ? (
          <p>{ACCOUNT_TEXT.noLinked}</p>
        ) : (
          user.linkedWallets.map((w) => (
            <WalletRow
              key={`${w.chainType}:${w.address}`}
              label={w.chainType === 'solana' ? ACCOUNT_TEXT.solanaWallet : ACCOUNT_TEXT.evmWallet}
              address={w.address}
            />
          ))
        )}
        <PixelButton variant="quiet" className="self-start" onClick={onLinkWallet}>
          {ACCOUNT_TEXT.linkWallet}
        </PixelButton>
      </Section>
    </>
  );
}

function Section({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-2">
      <h3 className="font-display text-xs leading-relaxed text-temple-gold">{heading}</h3>
      {children}
    </section>
  );
}

function WalletRow({ label, address }: { label: string; address: string | null }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-temple-text-dim">{label}</span>
      {address ? (
        <div className="flex items-center gap-2">
          <code className="min-w-0 flex-1 text-sm break-all">{address}</code>
          <CopyButton text={address} label={ACCOUNT_TEXT.copyLabel(label)} />
        </div>
      ) : (
        <span className="text-sm">{ACCOUNT_TEXT.walletPending}</span>
      )}
    </div>
  );
}

function CopyButton({ text, label }: { text: string; label: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [copied]);
  return (
    <PixelButton
      variant="quiet"
      aria-label={label}
      onClick={() => {
        void navigator.clipboard.writeText(text).then(() => setCopied(true));
      }}
    >
      <span aria-live="polite">{copied ? ACCOUNT_TEXT.copied : ACCOUNT_TEXT.copy}</span>
    </PixelButton>
  );
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(SITE_LANG, RENEWAL_DATE_FORMAT);
}
