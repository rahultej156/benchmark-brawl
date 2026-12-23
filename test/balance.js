// Checks that the pets are evenly matched.
// The fight rules do not need a screen, so this runs thousands of
// computer-against-computer matches and prints how often each pet wins.
//
//   node test/balance.js        40 matches for every pair, on Normal and on Hard
//   node test/balance.js 100    more matches, steadier numbers
//
// It exits with an error if a pet you can pick at the start wins less than 42% or more than 58%.

const fs = require('fs');
const path = require('path');
const vm = require('vm');

const matches = Number(process.argv[2]) || 40;
const LOW = 42;
const HIGH = 58;

// art.js builds shapes with Path2D and rules.js plays sounds. Neither exists in Node.
global.Path2D = class {};
global.Snd = { play() {} };

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
vm.runInThisContext(`${read('art.js')}\n${read('rules.js')}\nglobalThis.game = { PETS, ROSTER, sim };`);

const { PETS, ROSTER, sim } = global.game;
const score = {};
for (const id of [...ROSTER, 'cuda']) score[id] = { won: 0, played: 0 };
const add = (id, won) => {
  score[id].won += won;
  score[id].played += matches;
};

for (const level of [1, 2]) {
  for (let i = 0; i < ROSTER.length; i++) {
    for (let j = i + 1; j < ROSTER.length; j++) {
      const { win } = sim(ROSTER[i], ROSTER[j], matches, level);
      add(ROSTER[i], win);
      add(ROSTER[j], matches - win);
    }
    // The boss is stronger on purpose, so its matches do not count for the others.
    add('cuda', matches - sim(ROSTER[i], 'cuda', matches, level).win);
  }
}

let fair = true;
for (const [id, { won, played }] of Object.entries(score)) {
  const rate = (100 * won) / played;
  const boss = id === 'cuda';
  const ok = boss || (rate >= LOW && rate <= HIGH);
  if (!ok) fair = false;
  const note = boss ? 'boss, stronger on purpose' : ok ? '' : 'NOT EVEN';
  console.log(`${PETS[id].name.padEnd(12)} ${rate.toFixed(1).padStart(5)}% of ${played} matches  ${note}`.trimEnd());
}
console.log(fair ? '\nThe pets are even.' : `\nA pet is outside ${LOW}% to ${HIGH}%.`);
process.exitCode = fair ? 0 : 1;
