# Virus Siege

[Play on GitHub Pages](https://jakozaur.github.io/advent-of-slop-18-tower-defense/)

Day 18, Tower defense, for [Advent of AI Slop](https://advent-of-slop.quesma.com/day/18/).

Eight AI models defend an island chain. You have one compute budget and a core with 10 hearts.
Every virus that completes two laps costs one heart. Keep the core alive through six waves.

## Play

- Drag a slider anytime. The other models share the remainder proportionally so 100% of compute is always
  in use. More compute adds satellite defenses and increases the tower's damage and firing rate. Zero shuts
  the tower down. Click **Split evenly** to restore equal shares.
- Each wave brings new model releases. The percentages compare damage per shot with the first release.
  Check the incoming mix of viruses, runners and armor before you move the sliders.
- Retry a wave to restore the hearts you had going in and compare average shares, damage and kills against the same attack.
- Space starts or pauses a wave. Keys 1 through 8 select the islands clockwise from the top left.
  Use + and - to move compute. Click the speed control to cycle through 1×, 2× and 3×.

| Model | Defense |
| --- | --- |
| Claude Fable 5.2 | Blasts nearby viruses, with less damage at the edge |
| Grok 4.7 | Chains lightning through up to three targets |
| Kimi K3 | Slows the leader and does extra damage to runners |
| DeepSeek V4.1 Flash | Pulses the healthiest virus, with bonus damage at 65% health or more |
| Mistral 5 Flash | Blows the leader back along the road |
| GLM 5.3 | Pierces the entire group and breaks armor |
| Gemini 4 Neon | Sets targets on fire, preferring fresh targets |
| Meta Muse Ember 1.1 | Deals double damage to viruses at 32% health or less |

The releases and performance numbers are fictional game rules. Everything runs locally in the browser,
including the simulation at 60 ticks per second. No model calls, accounts or API keys are needed to play.

## Sources

The [Advent template](https://github.com/QuesmaOrg/advent-of-slop-template) supplies the badge and publishing workflow.
The fonts are [Jersey 10](https://fontsource.org/fonts/jersey-10) and [Barlow](https://fontsource.org/fonts/barlow),
bundled locally through Fontsource. The map, sprites and icons were drawn in code for this game.
The sounds are synthesized with Web Audio.

## How it was made

GPT-6.3 Astra in Codex coordinated the build in T3 Code, wrote the simulation, interface, splash mechanic,
sounds and tests, and tuned the waves. Claude Fable 5.2 in Claude Code designed the board, the shared
[territory instructions](./TERRITORIES.md) and its own stronghold.
Grok 4.7, Kimi K3, DeepSeek V4.1 Flash, GLM 5.3, Gemini 4 Neon and Meta Muse Ember 1.1 each implemented their own combat
skill and territory through Cursor. Mistral 5 Flash built its territory in OpenCode through OpenRouter.
Fable 5.2 returned in Claude Code for integration. Two Codex reviewers tested the game as a casual player
and a skeptical Hacker News reader. Their feedback led to a tighter mobile layout, clearer retry comparisons
and a fix for slider rounding. A complete token count was unavailable across providers.

## Development

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

Pushing to `main` runs the tests and publishes the production build through GitHub Actions.
