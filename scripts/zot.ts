// Dev CLI for Zot. Reads keys from .env.local.
//
//   yarn zot --fixtures                  Run Zot (real model) on the saved fixture councils
//   yarn zot "Is coffee good for you?"   Ask the live council, then have Zot judge it
import { existsSync } from 'node:fs';
import { askCouncil } from '@/lib/oracles/council';
import type { OracleOutcome } from '@/lib/oracles/types';
import { judge } from '@/lib/zot/judge';
import type { Tally } from '@/lib/zot/types';
import { ZOT_FIXTURES } from '../tests/fixtures/zot';

const ENV_FILE = '.env.local';
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

function describeTally(t: Tally): string {
  if (t.kind === 'binary') {
    return `yes/no   Yes ${t.yes} : No ${t.no}   (mixed ${t.mixed}, silent ${t.failed})`;
  }
  const head = t.tied ? 'TIED' : `"${t.yesLabel}" ${t.yes} : Alternatives ${t.no}`;
  const groups = t.groups.map((g) => `${g.label} [${g.oracleIds.join(', ')}]`).join(' | ');
  return `open     ${head}   (silent ${t.failed})\n         groups: ${groups}`;
}

async function run(question: string, outcomes: OracleOutcome[]) {
  const start = Date.now();
  const result = await judge(question, outcomes);
  const secs = ((Date.now() - start) / 1000).toFixed(1);
  console.log(`\nQ: ${question}`);
  if (!result.ok) {
    console.log(`   ${result.message}   (${secs}s)`);
    return;
  }
  console.log(`   ${describeTally(result.tally)}`);
  console.log(`   VERDICT:   ${result.zot.verdict}`);
  console.log(`   SUMMARY:   ${result.zot.summary}`);
  console.log(`   REASONING: ${result.zot.reasoning}`);
  console.log(`   (${secs}s)`);
  for (const d of result.diagnostics ?? []) console.log(`   ! ${d}`);
  if (result.diagnostics) process.exitCode = 1;
}

const args = process.argv.slice(2);
if (args.includes('--fixtures')) {
  for (const f of ZOT_FIXTURES) await run(f.question, f.outcomes);
} else if (args.length > 0) {
  const question = args.join(' ');
  console.log(`Asking the council: "${question}"`);
  await run(question, await askCouncil(question));
} else {
  console.log('Usage: yarn zot --fixtures   |   yarn zot "<question>"');
  process.exitCode = 1;
}
