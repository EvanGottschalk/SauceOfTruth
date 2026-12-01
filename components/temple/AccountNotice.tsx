'use client';
// What Sign Up and Log In open until accounts exist: a short "coming soon" notice.
// (Accounts are on docs/dev_notes/App Future Features To-do List.md.)
import { ACCOUNT_TEXT } from '@config/ui_text';
import { Drawer } from '@/components/ui/Drawer';

export type AccountAction = 'signUp' | 'logIn';

interface AccountNoticeProps {
  open: boolean;
  action: AccountAction; // Kept while closing, so the title doesn't change mid-close
  onClose: () => void;
}

const TITLES: Record<AccountAction, string> = {
  signUp: ACCOUNT_TEXT.signUpTitle,
  logIn: ACCOUNT_TEXT.logInTitle,
};

export function AccountNotice({ open, action, onClose }: AccountNoticeProps) {
  return (
    <Drawer
      open={open}
      onClose={onClose}
      title={TITLES[action]}
      closeLabel={ACCOUNT_TEXT.close}
      placement="center"
    >
      <p>{ACCOUNT_TEXT.body}</p>
    </Drawer>
  );
}
