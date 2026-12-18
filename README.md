# Virus Siege II

Day 18, Tower defense, for [Advent of AI Slop](https://advent-of-slop.quesma.com/day/18/).

Nine AI towers share 100% compute. Stop 97 viruses over six waves. Every virus that reaches the data center
shuts down one of its ten GPU racks. Keep at least one online. The road stays fixed. After each wave, every tower carries its upgrades one stop
forward and the last tower returns to the portal.

## Play

[Play Virus Siege II](https://jakozaur.github.io/advent-of-slop-18-tower-defense/) ·
[Model credits and turret gallery](https://jakozaur.github.io/advent-of-slop-18-tower-defense/gallery.html) ·
[Difficulty simulations](https://jakozaur.github.io/advent-of-slop-18-tower-defense/difficulty.html)

Run `pnpm install --frozen-lockfile` and `pnpm dev`, or run `pnpm offline` and open `dist/Virus-Siege-II.html`
in a browser. The same command builds `dist/Turret-gallery.html`. Use the gallery to compare each pair
up close or on its island. Choose a level to replay construction or **Play all** to watch the islands grow from L1 to L6.

- The logarithmic sliders give small shares more room and still reach 0% and 100%. Drag during planning or battle.
  With a slider focused, use the arrow keys or scroll wheel for 0.5 percentage point steps. Hold Shift for 0.1.
  The other shares adjust proportionally. **Split evenly** resets the budget.
- The tower needs 5% compute while fighting. Each new turret pair needs another 5% and alternates shots. A **Starved** tower fires
  more slowly or switches off its later pairs. The dotted marker shows the full firing requirement. Tap it
  to give an underfunded tower exactly that share. You can also double-click or double-tap its island
  or name. A single tap inspects it. Extra compute above the firing requirement stays allocated.
  Orange dots mean the tower has targets and lacks power.
  "Starved 20% down" means the tower has 80% of its full firing capacity. Inference shows its active share
  of the total budget. Select the tower for training details.
- From wave 2, the first tower can reveal six cloaked viruses. Its slider has a solid gold mark that turns
  green when it has enough compute for all six. This depends on the share itself, so firing and training
  still use that compute. You can rescue a cloaked target until it crosses the line at the end of stop 1.
  Once the scan ends, move compute to the towers fighting the remaining enemies.
- Earn 100 points per kill and another 20 for kills before halfway. Surviving all six waves awards
  2,000 points plus 100 per GPU rack still online.
- During waves each spare percentage point earns one training unit per second. The ETA assumes the current
  training rate holds. Each revision deploys a pair of turrets and improves the attack. At level six spare capacity sits idle.
- Select a tower or its comic panel for details. The speech bubbles rotate during planning. French and Mandarin
  lines include translations. The jokes, upgrades and performance numbers are fictional.
- Sound starts muted. The speaker button saves your choice in this browser’s local storage.
  If storage is blocked, the setting lasts until you close or reload the page.
- The opening briefing appears once per page load. Choose **Plan wave 1** to begin the first countdown.
  Each wave starts after 15 seconds of planning. Choose **Start now** to skip the wait. Pause or resume the countdown with the button next to it or press **P**.
  Planning also waits while the tab is hidden or help is open. Combat always continues. Each wave gets one attempt. Restart resets the whole game.
- Space starts the wave, 1 to 9 select towers in the order below,
  and + or - adjusts the selected share. The speed button cycles through 1×, 2× and 3×.

| Model | Defense | Training units for level 2 |
| --- | --- | ---: |
| Claude Fable 5.2 | Blasts a group around the leader | 230 |
| Grok 4.7 | Chains lightning through up to four targets | 260 |
| Kimi K3 | Chills the leader, especially runners | 190 |
| DeepSeek V4.1 Flash | Pulses the healthiest enemy and unlocks an echo | 204 |
| Mistral 5 Flash | Blows the leader back along the road | 170 |
| GLM 5.3 | Pierces the entire group and breaks armor | 290 |
| Gemini 4 Neon | Sets targets on fire, preferring fresh targets | 244 |
| Meta Muse Ember 1.1 | Executes wounded viruses for double damage | 216 |
| Codex Astra | Marks a target and boosts follow-up hits | 276 |

Each later upgrade adds half the original cost. The browser runs both the simulation and artwork locally.
Play requires no account, model calls or API key.

## Verification and difficulty

The [interactive report](https://jakozaur.github.io/advent-of-slop-18-tower-defense/difficulty.html)
covers 66,002 scripted campaigns, including experiments with training costs, virus health and reaction times.
The [results and methods](./public/difficulty-results.json) record the game revision and seeds.
The published game keeps its original training costs and virus health.

`pnpm test` exercises the simulation, skills, dialogue, budget and route. `pnpm build` typechecks and creates
the production build. Run `pnpm offline` last to add the standalone edition to that output.

`pnpm simulate 1000` runs 5,002 campaigns with the game's actual 60 Hz simulation. Use
`pnpm --silent simulate 1000 --json` for the per-wave counts. The waves are deterministic, with no retries.
The five sampled strategies use the same 1,000 opening plans (seed 181209). Each plan starts evenly, then moves
two different sliders in sequence to whole percentages from 8 to 20. The second move redistributes the first.

| Policy | Wins per 1,000 | Mean score | Mean GPU racks online |
| --- | ---: | ---: | ---: |
| Hold the opening plan | 0 | 2,642 | 0 |
| Draw a new plan before every wave | 0 | 2,643 | 0 |
| Fund the scanner before each wave | 741 | 11,116 | 2.14 |
| Also tap the largest active shortage every two seconds after scanning | 996 | 12,341 | 5.82 |
| Fund the scanner and split evenly at the first whole second after scanning | 1,000 | 12,972 | 9.94 |

Averages include losses. These scripted results describe the sampled openings and timings. Human play may differ.
Both single reference runs lose on wave 3, including the former winning strategy of raising GLM to 18% before that wave.

Each of waves 2 through 6 has a different scanner. The full requirements rise from 24% to 32% in steps of
two percentage points. The six targets in each wave start ten points below the full threshold and finish
at that threshold. A test maximizes reveals across every affordable combination. Even with perfect shooting,
a fixed split can reveal at most 20 of the 30 cloaked viruses. The remaining ten shut down all ten GPU racks.

## Sources

The [Advent template](https://github.com/QuesmaOrg/advent-of-slop-template) supplies the badge and publishing workflow.
[Jersey 10](https://fontsource.org/fonts/jersey-10) and [Barlow](https://fontsource.org/fonts/barlow)
are bundled locally through Fontsource. The map, sprites and icons were drawn in code for this game.
Web Audio synthesizes the sound effects.

## How it was made

[jakozaur](https://github.com/jakozaur) directed the game design. Visit the
[credits gallery](https://jakozaur.github.io/advent-of-slop-18-tower-defense/gallery.html)
to see the nine models’ designs and the places that inspired them.

GPT-6.3 Astra in Codex coordinated the build in T3 Code, wrote the simulation, interface, sound and tests,
and built Astra's observatory. Claude Fable 5.2 in Claude Code designed the original board, its own territory
and the [art contract](./TERRITORIES.md), then helped integrate the first version. Two Codex reviewers tested
that version as a casual player and a skeptical Hacker News reader.

Grok 4.7, Kimi K3, DeepSeek V4.1 Flash, GLM 5.3, Gemini 4 Neon and Meta Muse Ember 1.1 built their territories
through Cursor. Mistral 5 Flash used OpenCode with OpenRouter. For this edition each of the nine models supplied
its own combat kit, projectile design, comic dialogue and five tiers of animated twin turrets. Codex integrated them into the rotating board.
A complete token count was unavailable across providers.
