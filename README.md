# Benchmark brawl

A fighting game where the big AI companies are cartoon pets, and they fight on top of a giant park bench.

[![Three short fights: a crab against an octopus, a llama against a cat, and a duck against a raccoon](docs/fight.gif)](https://rahultej156.github.io/benchmark-brawl/)

**[Play it now](https://rahultej156.github.io/benchmark-brawl/)**

I built it with [Claude Code](https://claude.com/claude-code), starting from one sentence. I use Claude every day, and this is one of the ideas I made with it. [How it was built](#how-i-built-it-with-claude) is below.

## Play it

**[Play it in your browser](https://rahultej156.github.io/benchmark-brawl/)**. There is nothing to install, and it works on phones too.

To keep your own copy:

1. Click the green **Code** button on this page, then **Download ZIP**.
2. Unzip the folder.
3. Open `index.html` in your browser.

Or with git:

```bash
git clone https://github.com/rahultej156/benchmark-brawl.git
```

## How to play

Win two rounds. Empty the other pet's health bar, or have more health when the 60-second clock stops.

| Move | Player 1 | Player 2 |
|---|---|---|
| Walk (tap twice to dash) | `A` `D` | `←` `→` |
| Jump | `W` | `↑` |
| Block | `S` | `↓` |
| Jab: fast, small hit | `F` | `J` |
| Heavy: slow, big hit | `G` | `K` |
| Special: costs 30 tokens | `H` | `L` |
| Super: needs a full token bar | `T` | `I` |
| Pause | `P` or `Esc` | `P` or `Esc` |

With one player, both sets of keys work. On a phone or tablet, buttons appear on the screen:

<img src="docs/phone.png" width="220" alt="The game on a phone, with buttons for move, jump, block and the four attacks">

**Tips**

- **Tokens** are your energy. You gain them by hitting and by being hit.
- When a hit lands, press the next attack at once. Try jab, jab, heavy, special.
- Blocking stops most of the damage. Block too much and you get "jailbroken", which means you cannot move for a moment.
- Pick up a falling GPU for tokens, or a bandage for health.

**Four ways to play**

- **1 player:** against the computer, on Easy, Normal or Hard.
- **2 players:** on one keyboard.
- **Tournament:** eight fights in a row, with a boss at the end. Win it to unlock the boss.
- **Watch:** the computer plays both sides.

![The screen where you choose your pet](docs/choose-screen.png)

## The pets

| Pet | Stands for | Special | Super |
|---|---|---|---|
| **Pinch**, a crab | Claude (Anthropic) | *Long context:* rolls out a very long scroll | *Extended thinking:* thinks, then a giant claw lands |
| **Hexa**, a six-armed octopus | ChatGPT (OpenAI) | *Token stream:* fires one word at a time | *Deep research:* fires a whole report |
| **Gem and Ini**, twin monkeys | Gemini (Google) | *Nano banana:* a banana that flies back | *Twin stars:* two big stars go out and return |
| **Orbit**, a space raccoon | Grok (xAI) | *Rocket ride:* rides a rocket at the rival | *Launch window:* rockets fall from the sky |
| **Lloyd**, a llama | Llama (Meta) | *Open weights:* throws a real gym weight | *The herd:* calls more llamas |
| **Fathom**, a whale | DeepSeek | *Deep dive:* comes up under the rival | *Tidal wave:* a wave crosses the bench |
| **Minou**, a cat | Le Chat (Mistral) | *Cold wind:* blows shots back | *Tornado:* slow, hits many times |
| **Wingman**, a pilot duck | Copilot (Microsoft) | *Dive bomb:* drops onto the rival | *Blue screen:* freezes the rival |
| **Barra Cuda**, the boss | Nvidia | *Graphics card:* throws one | *Allocation:* graphics cards fall from the sky |

![One super move from each of the eight pets](docs/super-moves.png)

## How I built it with Claude

I asked Claude Code for a game where the pets of the big AI companies fight each other. The idea and the decisions were mine. Claude Code, running Claude Opus 5.6, did the design, code, drawings and testing.

- **Everything is code.** The pets, the benches and the sounds are all made in JavaScript. The game uses no image files, audio files or game libraries. The only things it loads from the internet are two fonts.
- **The rules are separate from the drawing.** The fight rules in `rules.js` never touch the screen, so a whole match can run in a fraction of a second.
- **Fairness was measured, not guessed.** Claude made the game, and Claude is also in the game, so this needed proof. In the first test, the pets won between 21% and 79% of their matches. The test data showed why: two pets almost never saved tokens for their super, one super was too weak, and one pet could hit from too far away. After those fixes and some automatic tuning, every pet wins between 48% and 52% of 2,520 matches.
- **It was tested in a real browser.** Claude pressed the keys and touch buttons, played a full tournament, checked phone sizes, and measured the frame rate and sound. This found a real bug: a saved "Sound off" was ignored until the first fight started.

You can run the fairness check yourself. It needs [Node.js](https://nodejs.org) and takes about 30 seconds:

```bash
node test/balance.js
```

It plays fewer matches than the test above, so the numbers move a few points each time. The boss wins about 66% of its matches on purpose.

## The files

| File | What it does |
|---|---|
| `index.html` | The page, its styles and the menus |
| `art.js` | Draws the pets and the things they throw, and holds each pet's numbers |
| `stages.js` | Draws the three benches |
| `rules.js` | The fight rules and the computer player |
| `sound.js` | Makes the sound effects and music |
| `game.js` | Screens, controls, camera and tournament |
| `test/balance.js` | Checks that the pets are even |

To change a pet, edit its numbers in the `PETS` list in `art.js`, then run the fairness check.

## A note on the names

This is a parody, made for fun. No company named here made it or approved it. The pets are original drawings, not official logos or mascots. Company and product names belong to their owners.
