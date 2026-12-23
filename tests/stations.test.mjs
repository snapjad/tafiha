// The road up the stairs: which step someone stands on, and the stations along it.
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import * as S from '../js/store.js';
import * as R from '../js/stations.js';

const now = new Date(2026, 11, 20, 12).getTime();
const quit = (days, more = {}) => ({ quitAt: now - days * S.DAY, slips: [], checkins: [], ...more });
let n = 0;
const eq = (name, a, b) => { assert.deepEqual(a, b, name); n++; };

// the first 24 hours are at the foot of the stairs, then one step a day
eq('five hours in', R.stepOf(quit(0.2), now), 0);
eq('exactly one day', R.stepOf(quit(1), now), 1);
eq('forty days and a bit', R.stepOf(quit(40.3), now), 40);
eq('before the quit day', R.stepOf(quit(-4), now), 0);
eq('past the last step the walker stays at the top', R.stepOf(quit(412), now), 365);
eq('but the number stays true', R.daysOf(quit(412), now), 412);

// slips: the step of that day stays bare, slips of an earlier attempt and restarts don't count
const slipped = quit(10, { slips: [{ at: now - 12 * S.DAY, n: 1 }, { at: now - 9.5 * S.DAY, n: 2 }, { at: now - 9.4 * S.DAY, n: 1 }, { at: now - 3.2 * S.DAY, n: 1 }, { at: now, reset: true }] });
eq('bare steps', R.bareSteps(slipped), [0, 6]);
eq('no slips', R.bareSteps(quit(10)), []);
eq('today is painted after the check-in', R.cleanToday(quit(5, { checkins: [S.startOfDay(now)] }), now), true);
eq('and not before it', R.cleanToday(quit(5), now), false);
eq('nor before the quit day', R.cleanToday(quit(-2, { checkins: [S.startOfDay(now)] }), now), false);

// the road
eq('one station for each of the 22 countries', [R.STATIONS.length, new Set(R.STATIONS.map((s) => s.country)).size, new Set(R.STATIONS.map((s) => s.id)).size], [22, 22, 22]);
eq('in order', R.STATIONS.map((s) => s.day), R.STATIONS.map((s) => s.day).toSorted((a, b) => a - b));
eq('it ends on the last step', R.STATIONS.at(-1).day, R.LAST);
eq('reached by day 40', R.reached(40).length, 6);
eq('next after day 40', R.nextFrom(40).id, 'riyadh');
eq('nothing after the last', R.nextFrom(365), undefined);
eq('standing at a station', R.stationAt(45).id, 'riyadh');
eq('the land around a step', [R.landOf(0).id, R.landOf(40).id, R.landOf(45).id, R.landOf(46).id, R.landOf(400).id], ['petra', 'riyadh', 'riyadh', 'bahrain', 'chinguetti']);
eq('names inside a sentence', [R.STATIONS[0].to, R.STATIONS[6].to, R.STATIONS[6].here], ['للخزنة', 'لبرج المملكة', 'إنت بالسعودية']);
for (let s = 0; s <= 365; s++) assert.equal(R.fromRail(R.toRail(s)), s, `rail and back: ${s}`);
n++;

// every station has its model, its picture and its flat view, and both languages say everything
for (const s of R.STATIONS) for (const f of [`world/${s.id}.glb`, `stations/${s.id}.webp`, `flat/${s.id}.webp`]) assert.ok(existsSync(new URL(`../assets/stairs/${f}`, import.meta.url)), `missing ${f}`);
n++;
const rows = [...readFileSync(new URL('../js/stations.js', import.meta.url), 'utf8').matchAll(/^ {2}\[\d+, '\w+', \[(.*?)\], \[(.*?)\], /gm)];
eq('every row is read', rows.length, 22);
for (const [, ar, en] of rows) { assert.ok(!/[a-z]/i.test(ar), `Latin letters in ${ar}`); assert.ok(!/[؀-ۿ]/.test(en), `Arabic letters in ${en}`); assert.equal(en.split(/', ['"]/).length, 4, en); }
n++;
console.log(`stations: ${n} checks passed`);
