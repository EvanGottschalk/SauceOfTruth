// Shared types for Zot (the count, the grouping step and the verdict).

// Open questions only: answers the grouping step judged equivalent.
export interface AnswerGroup {
  label: string; // Short statement of the group's shared answer
  oracleIds: string[];
}

// Yes/no question. "mixed" also holds any oracle that answered with stance "open", since it
// didn't pick a side.
export interface BinaryTally {
  kind: 'binary';
  yes: number;
  no: number;
  mixed: number;
  failed: number; // Oracles that didn't answer
}

// Open question. The largest group counts as "Yes"; every other group counts as "No".
export interface OpenTally {
  kind: 'open';
  yesLabel: string | null; // The most popular answer; null when the largest groups are tied
  yes: number; // Size of the largest group (also when tied)
  no: number; // Everyone else who answered
  failed: number;
  groups: AnswerGroup[]; // Largest first
  tied: boolean;
}

export type Tally = BinaryTally | OpenTally;

export interface ZotVerdict {
  verdict: string; // 1–3 sentences, never absolute
  summary: string; // How the council's answers differed
  reasoning: string; // Shown collapsed in the UI
}

export type JudgeResult =
  | {
      ok: true;
      tally: Tally;
      zot: ZotVerdict;
      // Server-side diagnostics only (fallbacks used and why). Never send to the browser.
      diagnostics?: string[];
    }
  | {
      ok: false;
      code: 'no_quorum';
      answered: number;
      needed: number;
      message: string; // Zot's "the council is silent" line
    };
