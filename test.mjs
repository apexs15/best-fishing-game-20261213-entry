// test.mjs — headless bot: plays whole fishing sessions through engine.js.
// Run: node test.mjs
import { SPECIES, SKIES, GEAR } from './game/species.js';
import {
  makeRng, rollSpecies, rollWeight, catchValue, newFight, stepFight,
  botHolding, gearOf, buyGear, newContracts, contractEvent,
} from './game/engine.js';

let passed = 0, failed = 0;
function check(name, ok, detail) {
  if (ok) { passed++; console.log(`PASS ${name}`); }
  else { failed++; console.log(`FAIL ${name} ${detail || ''}`); }
}

check('24 species', SPECIES.length === 24, SPECIES.length);
check('4 skies', SKIES.length === 4);
check('unique species ids', new Set(SPECIES.map((s) => s.id)).size === 24);
check('every rarity present', [0, 1, 2, 3, 4].every((r) => SPECIES.some((s) => s.rarity === r)));
check('gear tracks have 4 tiers', ['rod', 'lure', 'bait'].every((t) => GEAR[t].length === 4));

// Species rolls respect sky + depth and lure lifts rarity.
{
  const rng = makeRng(42);
  let auroraOnly = 0, rarePlus = 0;
  for (let i = 0; i < 4000; i++) {
    const sp = rollSpecies(rng, 1, 2, 2.6);
    if (sp.id === 'auroradragon') auroraOnly++;
    if (sp.rarity >= 2) rarePlus++;
    if (sp.skies.length && !sp.skies.includes(1)) { check('sky filter', false, sp.id); break; }
  }
  check('legendary reachable with top lure', auroraOnly > 0, auroraOnly);
  check('rare+ share healthy with top lure', rarePlus / 4000 > 0.12, rarePlus / 4000);
  const rng2 = makeRng(42);
  let rarePlain = 0;
  for (let i = 0; i < 4000; i++) if (rollSpecies(rng2, 1, 2, 0).rarity >= 2) rarePlain++;
  check('lure lifts rarity vs plain', rarePlus > rarePlain, `${rarePlus} vs ${rarePlain}`);
}

// Bot fights: a reading-the-zone bot lands most fish, mashing snaps.
function botFight(sp, gear, bossPhase, strategy, seed) {
  const rng = makeRng(seed);
  const f = newFight(sp, gear, bossPhase);
  for (let t = 0; t < 60 * 40 && f.state === 'fighting'; t++) {
    const holding = strategy === 'bot' ? botHolding(f) : strategy === 'mash';
    stepFight(f, holding, 1 / 60, rng);
  }
  return f.state;
}
{
  const gear = gearOf({ rod: 1, lure: 1, bait: 1 });
  let landed = 0;
  for (let i = 0; i < 60; i++) {
    const sp = SPECIES[i % SPECIES.length];
    if (botFight(sp, gear, 0, 'bot', 1000 + i) === 'landed') landed++;
  }
  check('bot lands most fish', landed >= 45, landed + '/60');
  let snapped = 0;
  for (let i = 0; i < 20; i++) {
    if (botFight(SPECIES[10], gear, 0, 'mash', 2000 + i) === 'snapped') snapped++;
  }
  check('holding forever snaps the line', snapped >= 18, snapped + '/20');
  let escaped = 0;
  for (let i = 0; i < 20; i++) {
    if (botFight(SPECIES[10], gear, 0, 'never', 3000 + i) === 'escaped') escaped++;
  }
  check('never reeling loses the fish', escaped >= 18, escaped + '/20');
  const bossGear = gearOf({ rod: 3, lure: 3, bait: 3 });
  let bossLanded = 0;
  const leviathan = SPECIES.find((s) => s.id === 'leviathanyoung');
  for (let phase = 1; phase <= 3; phase++) {
    if (botFight(leviathan, bossGear, phase, 'bot', 4000 + phase) === 'landed') bossLanded++;
  }
  check('bot can land all 3 boss phases with top rod', bossLanded === 3, bossLanded);
}

// Shop + contracts + value.
{
  const state = { coins: 500, gear: { rod: 0, lure: 0, bait: 0 } };
  check('buy rod', buyGear(state, 'rod').ok && state.gear.rod === 1 && state.coins === 380);
  check('cannot overspend', !buyGear({ coins: 10, gear: { rod: 0, lure: 0, bait: 0 } }, 'rod').ok);
  const maxed = { coins: 99999, gear: { rod: 3, lure: 3, bait: 3 } };
  check('max tier refuses', !buyGear(maxed, 'lure').ok);

  const contracts = newContracts(makeRng(7));
  check('3 contracts dealt', contracts.length === 3);
  let finished = [];
  for (let i = 0; i < 8; i++) {
    finished = finished.concat(contractEvent(contracts, { rarity: 3, kg: 9, depth: 2, combo: 6, sky: i % 4 }));
  }
  check('contracts complete from events', contracts.every((c) => c.done), JSON.stringify(contracts.map((c) => [c.kind, c.progress, c.need])));

  const koi = SPECIES.find((s) => s.id === 'skykoi');
  check('blitz doubles value', catchValue(koi, 3, 1, 'blitz') === 2 * catchValue(koi, 3, 1, 'endless'));
  check('combo raises value', catchValue(koi, 3, 5, 'endless') > catchValue(koi, 3, 1, 'endless'));
  const rng = makeRng(9);
  let inRange = true;
  for (const sp of SPECIES) {
    const kg = rollWeight(rng, sp, 0.8);
    if (kg < sp.kg[0] - 0.05 || kg > sp.kg[1] + 0.05) inRange = false;
  }
  check('weights inside species range', inRange);
}

console.log(`\n${passed} passed, ${failed} failed`);
process.exitCode = failed ? 1 : 0;
