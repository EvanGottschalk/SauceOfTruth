// The Temple, end to end, on desktop and mobile (playwright.config.ts projects). /api/ask is
// mocked with a saved council stream, so no provider is called and no API key is needed.
// The real route is covered by unit tests (tests/unit/ask) and the live curl run in Features/3.
import { expect, test, type Page } from '@playwright/test';
import { ASK_ROUTE, JSON_HEADERS, SSE_EVENTS, SSE_HEADERS } from '../../config/api';
import { QUESTION_LIMITS } from '../../config/limits';
import { HOME_PATH, NOT_FOUND_TEXT, SITE_TITLE } from '../../config/site_metadata';
import { DIALOG_CLOSE_ICON, EFFECT_SIZES, SITE_LOGO } from '../../config/ui_config';
import {
  ABOUT_TEXT,
  ACCOUNT_TEXT,
  ASK_ERROR_TEXT,
  DIALOGUE_TEXT,
  HISTORY_TEXT,
  METER_TEXT,
  SAGE_BUBBLE_TEXT,
  SAGE_INTRO_TEXT,
  SECTION_TEXT,
  TEMPLE_TEXT,
  WIZARD_TEXT,
} from '../../config/ui_text';
import { encodeSSE } from '../../lib/ask/sse';
import { YES_NO_FIXTURE } from '../fixtures/zot';

const ZOT = {
  verdict: 'The council leans toward no: raw dough carries some risk.',
  summary: 'Four said no; one said it depends on the dough.',
  reasoning: 'Raw flour and eggs were the shared concern.',
};
const TALLY = { kind: 'binary', yes: 0, no: 4, mixed: 1, failed: 1 } as const;

// The same event order the real route sends (see Features/3 - The Ask Route.md).
function councilStream(): string {
  const outcomes = YES_NO_FIXTURE.outcomes.map((o) =>
    o.ok
      ? {
          oracleId: o.oracleId,
          ok: true,
          stance: o.stance,
          answer: o.answer,
          confidence: o.confidence,
          latencyMs: o.latencyMs,
        }
      : { oracleId: o.oracleId, ok: false, reason: o.reason, latencyMs: o.latencyMs },
  );
  return [
    encodeSSE(SSE_EVENTS.oracleStart, { oracleIds: outcomes.map((o) => o.oracleId) }),
    ...outcomes.map((o) => encodeSSE(o.ok ? SSE_EVENTS.oracleResult : SSE_EVENTS.oracleError, o)),
    encodeSSE(SSE_EVENTS.zotResult, { tally: TALLY, zot: ZOT }),
    encodeSSE(SSE_EVENTS.done, {}),
  ].join('');
}

async function askQuestion(page: Page, question: string) {
  await page.getByLabel(DIALOGUE_TEXT.questionLabel).fill(question);
  await page.getByRole('button', { name: DIALOGUE_TEXT.ask }).click();
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // The verdict appears at once
});

test('the Temple page loads with its title', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(SITE_TITLE);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEMPLE_TEXT.title);
});

test('a question goes to the council and the Sauce answers', async ({ page }) => {
  let sentBody: unknown;
  await page.route(ASK_ROUTE, async (route) => {
    sentBody = route.request().postDataJSON();
    await route.fulfill({ status: 200, headers: SSE_HEADERS, body: councilStream() });
  });
  await page.goto('/');
  const cauldron = page.getByTestId('cauldron');
  await expect(cauldron).toHaveAttribute('data-tone', 'gold'); // Molten gold by default
  await askQuestion(page, YES_NO_FIXTURE.question);

  // The Sauce's verdict and the count
  await expect(page.getByTestId('sauce-verdict')).toHaveText(ZOT.verdict);
  expect(sentBody).toEqual({ question: YES_NO_FIXTURE.question });
  await expect(
    page.getByTestId('consensus-meter').getByText(METER_TEXT.binaryHeadline(0, 4)),
  ).toBeVisible();

  // Four of five say no, so the sauce turns red
  await expect(cauldron).toHaveAttribute('data-tone', 'no');
  await expect(cauldron).toHaveAttribute('data-mood', 'speaking');

  // The Sauce's Reasoning starts collapsed
  const reasoning = page.getByRole('button', { name: SECTION_TEXT.reasoning });
  await expect(reasoning).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByText(ZOT.summary)).toBeHidden();
  await reasoning.click();
  await expect(reasoning).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText(ZOT.summary)).toBeVisible();

  // Choosing a wizard that has spoken opens its speech bubble, which links to its words in
  // The Council's Words
  const council = page.getByRole('list', { name: WIZARD_TEXT.councilLabel });
  const councilWords = page.getByRole('button', { name: SECTION_TEXT.councilWords });
  const wizard = (name: string, status: string) =>
    council.getByRole('button', { name: WIZARD_TEXT.label(name, status) });
  const grok = YES_NO_FIXTURE.outcomes.find((o) => o.oracleId === 'grok');
  await expect(councilWords).toHaveAttribute('aria-expanded', 'false');
  await wizard('Grok', WIZARD_TEXT.status.answered).click();
  await page.getByRole('button', { name: SAGE_BUBBLE_TEXT.readWords('Grok') }).click();
  await expect(page.getByTestId('sage-bubble')).toHaveCount(0);
  await expect(councilWords).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByText(grok?.ok ? grok.answer : 'missing fixture')).toBeVisible();
  await expect(wizard('Perplexity', WIZARD_TEXT.status.silent)).toHaveAttribute(
    'data-status',
    'silent',
  );

  // Ask Another clears the way for the next question. Past Prophecies shows only while logged
  // in, and accounts don't exist yet, so its button stays hidden.
  await page.getByRole('button', { name: DIALOGUE_TEXT.askAnother }).click();
  await expect(page.getByLabel(DIALOGUE_TEXT.questionLabel)).toBeFocused();
  const pastProphecies = TEMPLE_TEXT.pastPropheciesButton(1);
  await expect(page.getByRole('button', { name: pastProphecies })).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: HISTORY_TEXT.title })).toBeHidden();
});

test('a rate-limited question shows the Sauce’s message and a retry', async ({ page }) => {
  const message = ASK_ERROR_TEXT.rateLimited(30);
  await page.route(ASK_ROUTE, (route) =>
    route.fulfill({
      status: 429,
      headers: JSON_HEADERS,
      body: JSON.stringify({ error: { code: 'rate_limited', message } }),
    }),
  );
  await page.goto('/');
  await askQuestion(page, 'Is the moon made of cheese?');
  await expect(page.getByText(message, { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: DIALOGUE_TEXT.tryAgain })).toBeVisible();
  await page.getByRole('button', { name: DIALOGUE_TEXT.changeQuestion }).click();
  await expect(page.getByLabel(DIALOGUE_TEXT.questionLabel)).toHaveValue(
    'Is the moon made of cheese?',
  );
});

test('the "?" beside the tagline opens About the Temple, which closes with Escape', async ({
  page,
}) => {
  await page.goto('/');
  const learnMore = page.getByRole('button', { name: TEMPLE_TEXT.learnMore });
  await expect(learnMore).toHaveText(TEMPLE_TEXT.learnMoreIcon);
  await expect(learnMore).toHaveAttribute('title', TEMPLE_TEXT.learnMore);

  // Round, and smaller than the sound button
  const sound = page.getByRole('button', { name: TEMPLE_TEXT.soundLabel });
  const [box, soundBox] = [await learnMore.boundingBox(), await sound.boundingBox()];
  expect(box && Math.abs(box.width - box.height)).toBeLessThanOrEqual(1);
  expect(box && soundBox && box.width).toBeLessThan(soundBox?.width ?? 0);

  // It sits to the right of the tagline, on the same line
  const tagline = page.getByText(TEMPLE_TEXT.tagline);
  const taglineBox = await tagline.boundingBox();
  expect(box && taglineBox && box.x).toBeGreaterThanOrEqual(
    (taglineBox?.x ?? 0) + (taglineBox?.width ?? 0),
  );

  // The old rectangular About button is gone
  await expect(page.getByRole('button', { name: 'About', exact: true })).toHaveCount(0);

  await learnMore.click();
  const about = page.getByRole('dialog', { name: ABOUT_TEXT.title });
  await expect(about).toBeVisible();
  await expect(about.getByText(ABOUT_TEXT.countHeading)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(about).toBeHidden();
});

test('About the Temple closes with an "X" in its top-right corner', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: TEMPLE_TEXT.learnMore }).click();
  const about = page.getByRole('dialog', { name: ABOUT_TEXT.title });
  const close = about.getByRole('button', { name: ABOUT_TEXT.close });

  // An icon, not the word, drawn at the configured size and spacing from the corner
  await expect(close).toHaveText('');
  await expect(close).toHaveAttribute('title', ABOUT_TEXT.close);
  const [icon, dialog] = [await close.locator('svg').boundingBox(), await about.boundingBox()];
  const border = EFFECT_SIZES.frameBorderPx;
  expect(icon?.width).toBeCloseTo(DIALOG_CLOSE_ICON.sizePx, 0);
  expect(icon && dialog && icon.y - dialog.y - border).toBeCloseTo(DIALOG_CLOSE_ICON.topPx, 0);
  expect(icon && dialog && dialog.x + dialog.width - border - (icon.x + icon.width)).toBeCloseTo(
    DIALOG_CLOSE_ICON.rightPx,
    0,
  );

  await close.click();
  await expect(about).toBeHidden();
});

test('the logo sits in the top-left corner and links home, and appears in About', async ({
  page,
}) => {
  await page.goto('/');
  const logo = page.getByRole('link', { name: TEMPLE_TEXT.logoLabel });
  await expect(logo).toHaveAttribute('href', HOME_PATH);
  const box = await logo.boundingBox();
  expect(box && box.x).toBeLessThanOrEqual(SITE_LOGO.corner.offsetPx.sm);
  expect(box && box.y).toBeLessThanOrEqual(SITE_LOGO.corner.offsetPx.sm);

  // It doesn't overlap the title
  const titleBox = await page.getByRole('heading', { level: 1 }).boundingBox();
  const overlaps =
    box &&
    titleBox &&
    box.x < titleBox.x + titleBox.width &&
    titleBox.x < box.x + box.width &&
    box.y < titleBox.y + titleBox.height &&
    titleBox.y < box.y + box.height;
  expect(overlaps).toBe(false);

  // The About title has a logo on each side
  await page.getByRole('button', { name: TEMPLE_TEXT.learnMore }).click();
  const heading = page.getByRole('heading', { name: ABOUT_TEXT.title });
  const logos = heading.locator('svg');
  await expect(logos).toHaveCount(2);
  const [text, left, right] = [
    await heading.getByText(ABOUT_TEXT.title, { exact: true }).boundingBox(),
    await logos.first().boundingBox(),
    await logos.last().boundingBox(),
  ];
  expect(left?.width).toBeCloseTo(SITE_LOGO.about.sizePx, 0);
  expect(right?.width).toBeCloseTo(SITE_LOGO.about.sizePx, 0);
  expect(left && text && left.x + left.width).toBeLessThanOrEqual((text?.x ?? 0) + 1);
  expect(text && right && right.x).toBeGreaterThan((text?.x ?? 0) + (text?.width ?? 0) - 1);

  await page.keyboard.press('Escape');
  await logo.click();
  await expect(page).toHaveURL(HOME_PATH);
});

test('sound starts off, and the choice is remembered', async ({ page }) => {
  await page.goto('/');
  const corner = page.getByRole('group', { name: TEMPLE_TEXT.accountBarLabel });
  const sound = corner.getByRole('button', { name: TEMPLE_TEXT.soundLabel });
  await expect(sound).toHaveAttribute('aria-pressed', 'false');
  await expect(sound).toHaveAttribute('title', TEMPLE_TEXT.soundTooltip(false));
  await sound.click();
  await expect(sound).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(corner.getByRole('button', { name: TEMPLE_TEXT.soundLabel })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

test('the top-right corner holds Sound, Sign Up and Log In, in that order', async ({ page }) => {
  await page.goto('/');
  const corner = page.getByRole('group', { name: TEMPLE_TEXT.accountBarLabel });
  await expect(corner.getByRole('button')).toHaveText(['', TEMPLE_TEXT.signUp, TEMPLE_TEXT.logIn]);

  // The corner sits in the top-right corner of the page itself, not of the content column
  const box = await corner.boundingBox();
  const viewport = page.viewportSize();
  expect(box && viewport && viewport.width - (box.x + box.width)).toBeLessThanOrEqual(24);
  expect(box && box.y).toBeLessThanOrEqual(24);

  // A round sound button and two pill-shaped buttons
  const [sound, signUp] = [corner.getByRole('button').first(), corner.getByRole('button').nth(1)];
  const soundBox = await sound.boundingBox();
  expect(soundBox && Math.abs(soundBox.width - soundBox.height)).toBeLessThanOrEqual(1);
  for (const button of [sound, signUp]) {
    const radius = await button.evaluate((el) =>
      parseFloat(getComputedStyle(el).borderTopLeftRadius),
    );
    const height = (await button.boundingBox())?.height ?? 0;
    expect(radius).toBeGreaterThanOrEqual(height / 2);
  }

  // Without a Privy app ID on the server, both are disabled with a note. With one, they're
  // enabled once Privy is ready, and each opens Privy's login modal (this part needs the network).
  const logIn = corner.getByRole('button', { name: TEMPLE_TEXT.logIn });
  if ((await logIn.getAttribute('title')) === ACCOUNT_TEXT.unavailable) {
    await expect(logIn).toBeDisabled();
    await expect(corner.getByRole('button', { name: TEMPLE_TEXT.signUp })).toBeDisabled();
    return;
  }
  for (const name of [TEMPLE_TEXT.logIn, TEMPLE_TEXT.signUp]) {
    const button = corner.getByRole('button', { name });
    await expect(button).toBeEnabled({ timeout: 15_000 });
    await button.click();
    const header = page.getByText(ACCOUNT_TEXT.privyLandingHeader);
    await expect(header).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(header).toBeHidden();
  }
});

test('seven wizards sit around the cauldron, Copilot among them', async ({ page }) => {
  await page.goto('/');
  const council = page.getByRole('list', { name: WIZARD_TEXT.councilLabel });
  await expect(council.getByRole('listitem')).toHaveCount(7);
  await expect(
    council.getByRole('button', { name: WIZARD_TEXT.label('Copilot', WIZARD_TEXT.status.idle) }),
  ).toBeVisible();
  await expect(page.getByTestId('cauldron')).toBeVisible();
});

test('clicking the cauldron opens About the Sauce', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: TEMPLE_TEXT.cauldronLabel }).click();
  const about = page.getByRole('dialog', { name: ABOUT_TEXT.title });
  await expect(about).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(about).toBeHidden();
});

test('each sage introduces itself in a speech bubble that stays inside the scene', async ({
  page,
}) => {
  await page.goto('/');
  const council = page.getByRole('list', { name: WIZARD_TEXT.councilLabel });
  const scene = page.getByRole('region', { name: TEMPLE_TEXT.sceneLabel });
  const bubble = page.getByTestId('sage-bubble');
  const sage = (name: string) =>
    council.getByRole('button', { name: WIZARD_TEXT.label(name, WIZARD_TEXT.status.idle) });

  for (const [name, id] of [
    ['Gemini', 'gemini'],
    ['Grok', 'grok'],
    ['Copilot', 'copilot'],
  ] as const) {
    await sage(name).click();
    await expect(sage(name)).toHaveAttribute('aria-expanded', 'true');
    await expect(bubble).toHaveCount(1);
    await expect(bubble).toContainText(SAGE_INTRO_TEXT[id]!);
    // No "read its words" button before the sage has answered
    await expect(
      bubble.getByRole('button', { name: SAGE_BUBBLE_TEXT.readWords(name) }),
    ).toHaveCount(0);
    const [b, s] = [await bubble.boundingBox(), await scene.boundingBox()];
    expect(b!.x).toBeGreaterThanOrEqual(s!.x);
    expect(b!.y).toBeGreaterThanOrEqual(s!.y);
    expect(b!.x + b!.width).toBeLessThanOrEqual(s!.x + s!.width);
    expect(b!.y + b!.height).toBeLessThanOrEqual(s!.y + s!.height);
    await page.keyboard.press('Escape');
    await expect(bubble).toHaveCount(0);
    await expect(sage(name)).toBeFocused();
  }

  // Choosing a sage again, the X, or a click elsewhere closes the bubble
  await sage('Claude').click();
  await sage('Claude').click();
  await expect(bubble).toHaveCount(0);
  await sage('Claude').click();
  await bubble.getByRole('button', { name: SAGE_BUBBLE_TEXT.close }).click();
  await expect(bubble).toHaveCount(0);
  await sage('Claude').click();
  await page.getByRole('heading', { level: 1 }).click();
  await expect(bubble).toHaveCount(0);
});

test('an unknown path shows the 404 page with a way back', async ({ page }) => {
  await page.goto('/no-such-chamber');
  await expect(page.getByRole('heading', { name: NOT_FOUND_TEXT.heading })).toBeVisible();
  await page.getByRole('link', { name: NOT_FOUND_TEXT.back }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(TEMPLE_TEXT.title);
});

test('a too-short question is caught before anything is sent', async ({ page }) => {
  let called = false;
  await page.route(ASK_ROUTE, (route) => {
    called = true;
    return route.abort();
  });
  await page.goto('/');
  await askQuestion(page, 'a');
  await expect(page.getByText(ASK_ERROR_TEXT.tooShort(QUESTION_LIMITS.minChars))).toBeVisible();
  expect(called).toBe(false);
});
