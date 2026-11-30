// Outage drill: asks the LIVE council one question per scenario, with chosen providers made to
// fail, and checks the Temple degrades gracefully. Reads keys from .env.local. Costs a few cents.
//
//   yarn outage
import { existsSync } from 'node:fs';
import {
  ORACLE_BACKUP_ORDER,
  ORACLE_BACKUPS,
  ORACLES,
  type OracleBackupConfig,
} from '@config/oracles';
import { MIN_QUORUM } from '@config/zot';
import { runAsk } from '@/lib/ask/run';
import {
  askCouncil,
  defaultCallerFactory,
  enabledOracles,
  type CallerFactory,
} from '@/lib/oracles/council';
import { judge } from '@/lib/zot/judge';
import type { ZotCaller } from '@/lib/zot/llm';

const ENV_FILE = '.env.local';
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

const QUESTION = 'Is the Great Wall of China visible from space with the naked eye?';
const SIMULATED = 'simulated outage';

interface Scenario {
  name: string;
  downModels: string[]; // Every call to these models fails (oracles and backups alike)
  zotDown?: boolean;
  backups: boolean;
}

const modelOf = (id: string) => ORACLES.find((o) => o.id === id)!.model;

const SCENARIOS: Scenario[] = [
  {
    name: 'Grok is down; a backup answers in its seat',
    downModels: [modelOf('grok')],
    backups: true,
  },
  {
    name: 'Grok and DeepSeek are down, backups off',
    downModels: [modelOf('grok'), modelOf('deepseek')],
    backups: false,
  },
  {
    name: 'Anthropic is down (Claude, the backup, and Zot): Zot’s templated fallback speaks',
    downModels: [modelOf('claude')],
    zotDown: true,
    backups: true,
  },
  {
    name: 'Four providers are down, backups off',
    downModels: ['gemini', 'claude', 'grok', 'perplexity'].map(modelOf),
    backups: false,
  },
];

// Which seats should still answer, given the outage and which keys are set in .env.local.
function expected(s: Scenario): { status: string; answered: number } {
  const down = new Set(s.downModels);
  const works = (model: string, keyEnv: string) => !down.has(model) && !!process.env[keyEnv];
  const backups = s.backups
    ? ORACLE_BACKUP_ORDER.map((name) => ORACLE_BACKUPS[name] as OracleBackupConfig)
    : [];
  const answered = enabledOracles().filter(
    (o) =>
      (o.model !== '' && works(o.model, o.apiKeyEnv)) ||
      backups.some((b) => b.model !== o.model && works(b.model, b.apiKeyEnv)),
  ).length;
  return { status: answered >= MIN_QUORUM ? 'verdict' : 'no_quorum', answered };
}

async function runScenario(s: Scenario): Promise<boolean> {
  const down = new Set(s.downModels);
  const faulty: CallerFactory = (config, apiKey, meter) =>
    down.has(config.model)
      ? async () => {
          throw new Error(SIMULATED);
        }
      : defaultCallerFactory(config, apiKey, meter);
  const brokenZot = (): ZotCaller => async () => {
    throw new Error(SIMULATED);
  };

  const events: string[] = [];
  let line: Record<string, unknown> = {};
  const start = Date.now();
  await runAsk(QUESTION, (event, data) => events.push(`${event}:${JSON.stringify(data)}`), {
    deps: {
      askCouncil: (q, opts) =>
        askCouncil(q, {
          ...opts,
          ...(s.backups ? {} : { backupOrder: [] }),
          deps: { createCaller: faulty },
        }),
      judge: (q, outcomes, opts) =>
        judge(q, outcomes, { ...opts, deps: s.zotDown ? { createCaller: brokenZot } : {} }),
      log: (l) => (line = l),
      alert: (l) => console.log(`   ALERT ${JSON.stringify(l)}`),
    },
  });

  const usage = line.usage as { costUsd: number; calls: number };
  const want = expected(s);
  const pass = line.status === want.status && line.answered === want.answered;
  console.log(`\n${pass ? 'PASS' : 'FAIL'}  ${s.name}`);
  console.log(`   expected ${want.status} with ${want.answered} answering`);
  console.log(
    `   status ${String(line.status)}, answered ${String(line.answered)}/${String(line.asked)}, ` +
      `${usage.calls} model calls, ~$${usage.costUsd.toFixed(4)}, ${((Date.now() - start) / 1000).toFixed(1)}s`,
  );
  const final = events.find((e) => e.startsWith('zot_result:') || e.startsWith('error:'));
  if (final) console.log(`   ${final.slice(0, 220)}`);
  for (const d of (line.diagnostics as string[] | undefined) ?? []) console.log(`   ! ${d}`);
  return pass;
}

let failures = 0;
for (const s of SCENARIOS) if (!(await runScenario(s))) failures++;
console.log(`\n${SCENARIOS.length - failures}/${SCENARIOS.length} scenarios behaved as expected.`);
if (failures) process.exitCode = 1;
