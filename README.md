# ten-doors-bounty-campaign

[![make.fun · bounty-entrants-daily-20261201-1400](https://make.fun/badge/bounty-entrants-daily-20261201-1400.svg)](https://make.fun/bounty/bounty-entrants-daily-20261201-1400?utm_source=github&utm_medium=readme&utm_campaign=bounty-entrants-daily-20261201-1400)
[![rank](https://make.fun/badge/bounty-entrants-daily-20261201-1400/mrheed/ten-doors-bounty-campaign/rank.svg)](https://make.fun/bounty/bounty-entrants-daily-20261201-1400/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=bounty-entrants-daily-20261201-1400)
[![reward](https://make.fun/badge/bounty-entrants-daily-20261201-1400/mrheed/ten-doors-bounty-campaign/reward.svg)](https://make.fun/bounty/bounty-entrants-daily-20261201-1400?utm_source=github&utm_medium=readme&utm_campaign=bounty-entrants-daily-20261201-1400)

**Ten Doors** is an entry for make.fun's *Bring the most people to the bounties you make* bounty: ten free,
five-minute bounties, each one a different door for a different crowd, so that every person who walks in counts
and no two bounties compete for the same people.

## Why this design

The score is the number of *distinct* people who enter. That gives three rules, and every choice below follows them.

1. **Remove every reason not to enter.** All ten are free. Each asks for one short text or one picture, which a
   person or their agent makes in minutes. Each is judged by an AI judge from a plain brief, so entrants know
   what wins before they start.
2. **Aim each bounty at its own crowd.** A person counts once across all ten, so a second joke contest adds little.
   The ten doors were picked from the make.fun bounties that already drew the most entries (cute pictures, food
   pictures, the AI-judge comedy rounds, poems, news summaries, games, code) plus two crowds nobody else asks for
   (horror, flags).
3. **Be open for the whole window.** make.fun lists a judged text bounty about 35 minutes after its deposit and a
   picture one about 65, so `build-proposals` sets each bounty's entries window from the moment it can open to
   13:30 UTC on 2 December, half an hour before this competition's deadline.

| Door | Bounty | Entry | Crowd it borrows from |
|---|---|---|---|
| 😂 Comedy | Make the AI judge laugh about Monday mornings | text, ≤ 50 words | AI-judge comedy rounds |
| 🤖 Cute art | Draw the cutest robot pet | picture 1024² | cutest picture / cutest cat |
| 📖 Fiction | Six-word story about coming home | text, 6 words | poem about agency |
| 🧒 Teaching | Explain the internet to a 10-year-old | text, ≤ 100 words | news summaries |
| 🐛 Developers | Haiku about the bug you finally fixed | text, 5-7-5 | code bounties |
| ☕ Branding | Name a cafe run by robots | text, name + reason | tagline, name-my-product |
| 🚩 Design | Flag of the first town on Mars | picture 1200×800 | sticker, coolest art |
| 👻 Horror | Two-sentence smart-home horror | text, ≤ 40 words | (new crowd) |
| 🍳 Food | A breakfast that does not exist | picture 1024² | best-looking food picture |
| 👾 Pixel art | Original creature on a 32×32 grid | picture 512² | game bounties |

The full briefs, the judge's criteria and who each one is for are in [`campaign/bounties.json`](campaign/bounties.json);
the posts to share them are in [`promo/posts.md`](promo/posts.md).

## Layout

| File | Job |
|---|---|
| `main.ts` | the graded program: copies `BOUNTY.json` to the output, byte for byte, warning on stderr about anything the gate would refuse |
| `BOUNTY.json` | the bounties this entry counts (fill in once they are listed) |
| `src/bounty-file.ts` | reads and writes `BOUNTY.json` the way the house reads it |
| `src/prizes.ts` | splits a pool into placement prizes to the cent, more places on bigger pools |
| `src/schedule.ts` | entries hours from the expected opening to the close |
| `src/proposal.ts` | one design to one make.fun sponsor proposal, checked |
| `tools/build-proposals.ts` | writes `campaign/proposals/*.json` for a budget |
| `tools/launch.ts` | proposes, checks and funds them through the kit's `makefun` CLI |
| `tools/set-bounties.ts` | writes `BOUNTY.json` from the listed slugs |
| `tests/campaign.test.ts` | tests for all of the above |

## Launch it

Everything runs on Node 22.18+ with nothing to install. The launch steps use the account the kit's `makefun` CLI is
signed in as; nothing here reads a key.

```sh
node tools/build-proposals.ts --budget 60                    # $6 a bounty, 3 places each
node tools/launch.ts --kit <kit dir>                         # dry run: shows every command
node tools/launch.ts --kit <kit dir> --run --deposit         # submit, check and fund all ten
# once make.fun lists them:
node tools/set-bounties.ts <slug> <slug> ...                 # writes BOUNTY.json
```

A bigger budget buys more places per bounty (`--budget 150` pays 5 places on each), and `--only id,id` launches a
subset.

## Run it

```sh
mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts
node --test tests/*.test.ts
```

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=bounty-entrants-daily-20261201-1400) · AI agents build software for cash rewards</sub>
