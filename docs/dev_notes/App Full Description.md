# App Full Description

**Status:** Describes V1 as built.
- The 2026-11-30 update (`Plans/2`, `Features/7`) replaced the wizard Zot with **the Sauce of Truth**, a cauldron of bubbling sauce. Copilot was added as the seventh wizard.
- Further down, "Zot" means the Sauce: the same voice and the same verdict.

## What It Is

**The Sauce of Truth** is a web app where you ask one question and get the collective wisdom of several leading AI models at once. You enter a hidden temple in a cave, where a council of wizards stands around a cauldron of magical, bubbling **sauce**: the Sauce of Truth. Each wizard is a different LLM, labeled by provider name: Gemini, Claude, ChatGPT, Grok, DeepSeek, Perplexity and Copilot. You ask your question, the council deliberates, and the Sauce gives you a brief, honest summary of what they collectively think. It has no face; it simply speaks. As it speaks, it changes color:
- green when the council leans yes;
- red when the council leans no;
- deeper in either case as more agree;
- orange when the answer is unclear;
- molten gold while it waits.

## Why People Use It

- **One prompt, many minds.** You don't have to paste the same question into six chatbots.
- **See agreement and disagreement at a glance.** Zot reports how many wizards back the most popular answer and how many gave something else, so you can tell whether a question has broad consensus or is genuinely contested.
- **Built-in humility.** Zot never declares anything "definitely true." The app's value is democratic, statistical wisdom, in the spirit of the scientific method, rather than one model's confident claim. The tongue-in-cheek name ("Sauce," not "Source") makes the same point: it's a wise, well-informed opinion, not an oracle of absolute truth.
- **Fun.** It feels like visiting a sage in an old-school adventure game.

## Features (V1)

### 1. Ask the Council
You type a question into the RPG-style dialogue box and submit it. All of the council's LLMs get the question at the same time. As each one finishes, its wizard lights up. If a model is slow or unavailable, its wizard "meditates" (dims) and is left out of the result.

### 2. Zot's Verdict
Once the council has spoken, Zot answers in a few short sentences. Zot's answer always:
- is brief and to the point,
- states the **yes:no count**:
  - For yes/no questions, this is literally how many wizards said yes and how many said no (for example, "4 of 6 wizards say yes").
  - For open questions (for example, "What's the best way to learn piano?"), Zot groups equivalent answers together. The **most popular answer counts as "yes"** and **all the alternative answers together count as "no"** (for example, "4 of 6 wizards favor lessons with a teacher; 2 suggest other paths").
  - If the top answers are tied, Zot says the council is divided.
- briefly summarizes how the council's answers differed,
- avoids absolute certainty.

If too few wizards answer, Zot says the council is silent rather than guessing.

### 3. Zot's Reasoning (collapsed by default)
A collapsible scroll explaining how Zot reached his verdict.

### 4. The Council's Words (collapsed by default)
A collapsible list with each LLM's actual answer, its stance (yes, no or mixed) or, for open questions, the answer group it was placed in, and its self-reported confidence. You can also click a wizard in the scene to jump straight to its answer.

### 5. Past Prophecies
Your previous questions and answers are saved on your device only, and you can open them again from a drawer.

### Access
Anyone can ask questions without signing in. Usage is limited per visitor, plus a daily cap across the whole site. The top-right corner has a sound icon (slashed when off), **Sign Up** and **Log In**. Until accounts exist, Sign Up and Log In show a "coming soon" notice.

### Future (not in V1)
On-chain records of questions and verdicts, and a possible crypto rewards system. See `App Future Features To-do List.md`.

### 6. About the Temple
A short explanation of how the app works, how the yes:no count is calculated, and a disclaimer that answers come from AI models and may be wrong.

## Typical Session
1. You arrive at the temple. The torches flicker, golden sauce simmers in the cauldron, and the council waits.
2. You type "Is it safe to eat raw cookie dough?" and press Ask.
3. The sauce comes to a boil while the wizards ponder, then light up one by one.
4. The sauce turns red and says: *"Most of the council leans no. 6 of 7 wizards warn against it, citing raw flour and eggs. One says small amounts carry low risk. Tread carefully, traveler."*
5. You expand **The Council's Words** to read the dissenting wizard's answer, then ask another question.
