// Dev CLI for the Council. Reads keys from .env.local.
//
//   yarn council "Is coffee good for you?"   Ask every enabled oracle and print each result
//   yarn council --models                    Check each configured model ID against the provider's live model list
import { existsSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';
import { GoogleGenAI } from '@google/genai';
import OpenAI from 'openai';
import { type OracleConfig } from '@config/oracles';
import { askCouncil, enabledOracles } from '@/lib/oracles/council';

const ENV_FILE = '.env.local';
if (existsSync(ENV_FILE)) process.loadEnvFile(ENV_FILE);

async function listModelIds(config: OracleConfig, apiKey: string): Promise<string[]> {
  const ids: string[] = [];
  switch (config.provider) {
    case 'anthropic':
      for await (const m of new Anthropic({ apiKey }).models.list()) ids.push(m.id);
      break;
    case 'gemini':
      for await (const m of await new GoogleGenAI({ apiKey }).models.list()) {
        if (m.name) ids.push(m.name.replace(/^models\//, ''));
      }
      break;
    case 'openai-compatible':
      for await (const m of new OpenAI({ apiKey, baseURL: config.baseURL }).models.list())
        ids.push(m.id);
      break;
  }
  return ids;
}

async function checkModels() {
  for (const config of enabledOracles()) {
    const apiKey = process.env[config.apiKeyEnv];
    if (!apiKey) {
      console.log(`- ${config.displayName.padEnd(11)} SKIPPED  (${config.apiKeyEnv} not set)`);
      continue;
    }
    try {
      const ids = await listModelIds(config, apiKey);
      const found = ids.includes(config.model);
      console.log(
        `${found ? '✓' : '✗'} ${config.displayName.padEnd(11)} ${config.model.padEnd(32)} ${found ? 'found' : 'NOT FOUND'}`,
      );
      if (!found)
        console.log(`    available: ${ids.slice(0, 40).join(', ')}${ids.length > 40 ? ', …' : ''}`);
    } catch (err) {
      console.log(
        `? ${config.displayName.padEnd(11)} could not list models: ${(err as Error).message}`,
      );
    }
  }
}

async function ask(question: string) {
  console.log(`\nAsking the council: "${question}"\n`);
  const names = new Map(enabledOracles().map((o) => [o.id, o.displayName]));
  const start = Date.now();
  const outcomes = await askCouncil(question, {
    onOutcome: (o) => {
      const name = (names.get(o.oracleId) ?? o.oracleId).padEnd(11);
      const secs = (o.latencyMs / 1000).toFixed(1).padStart(5);
      if (o.ok) {
        const via = o.backup ? `  (via backup: ${o.backup})` : '';
        console.log(
          `✓ ${name} ${secs}s  [${o.stance}, ${o.confidence.toFixed(2)}]${via}  ${o.answer}`,
        );
      } else {
        console.log(`✗ ${name} ${secs}s  ${o.reason}${o.detail ? ` — ${o.detail}` : ''}`);
      }
    },
  });
  const answered = outcomes.filter((o) => o.ok).length;
  console.log(
    `\n${answered}/${outcomes.length} answered in ${((Date.now() - start) / 1000).toFixed(1)}s`,
  );
  if (answered < outcomes.length) process.exitCode = 1;
}

const args = process.argv.slice(2);
if (args.includes('--models')) {
  await checkModels();
} else if (args.length > 0) {
  await ask(args.join(' '));
} else {
  console.log('Usage: yarn council "<question>"   |   yarn council --models');
  process.exitCode = 1;
}
