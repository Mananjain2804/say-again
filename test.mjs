// node test.mjs — checks the rules and the balance the story depends on.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const core = html.match(/\/\* core:start[\s\S]*?\*\/([\s\S]*?)\/\* core:end \*\//)[1];
const { BEAT, SLOW, WINDOW, STAGES, judge, notesOf, isClear } =
  new Function(core + 'return { BEAT, SLOW, WINDOW, STAGES, judge, notesOf, isClear }')();

const play = (d, beat, keep = () => true, shift = 0) =>
  judge(d.pat, 10, beat, notesOf(d.pat).filter(keep).map(n => 10 + n.i * beat / 2 + shift), isClear(d.loss, d.lamp));

assert.equal(STAGES.length, 4);
assert(WINDOW < BEAT / 4, 'neighbouring notes must not share a window');
assert(2 / BEAT < 3, 'under three flashes a second');

STAGES.forEach((st, s) => st.ships.forEach(d => {
  const id = `stage ${s + 1} ${d.pat}`;
  assert.equal(d.pat.length, 8, id);
  for (const beat of [BEAT, BEAT * SLOW]) {
    assert(play(d, beat).home, id + ' perfect');
    assert(play(d, beat, () => true, .12).home, id + ' a little late');
    assert(play(d, beat, () => true, -.12).home, id + ' a little early');
    assert(play(d, beat, () => true, .3).home, id + ' steady 300 ms lag');
    const loose = notesOf(d.pat).map((n, k) => 10 + n.i * beat / 2 + .1 + (k % 2 ? .12 : -.12));
    assert(judge(d.pat, 10, beat, loose, false).home, id + ' uneven taps on a laggy device');
    assert(!play(d, beat, () => false).home, id + ' silence');
    assert(!judge(d.pat, 10, beat, Array.from({ length: 24 }, (_, i) => 10 + i * beat / 6), true).home, id + ' mashing');
  }
  // The point of the game: hearing only the low horns is not enough unless the ship shows a light.
  if (!isClear(d.loss, d.lamp)) for (const lag of [0, .1, .2, .3])
    assert(!play(d, BEAT, n => !n.hi, lag).home, id + ' should be lost by ear alone');
}));

const bars = STAGES.reduce((n, st) => n + 2 + [...st.intro, ...st.outro].reduce((m, l) => m + l[2], 0)
  + st.ships.reduce((m, d) => m + 3 + (d.before ? 1 : 0) + (d.captain === 'kind' ? 3.5 * SLOW : 0) + (d.captain === 'curt' ? 1 : 0), 0), 6);
const minutes = bars * 4 * BEAT / 60;
assert(minutes > 4 && minutes < 6, `about five minutes, got ${minutes.toFixed(1)}`);
console.log(`ok, one playthrough is about ${minutes.toFixed(1)} minutes`);
