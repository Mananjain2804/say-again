// node test.mjs — checks the rules and the balance the story depends on.
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./index.html', import.meta.url), 'utf8');
const core = html.match(/\/\* core:start[\s\S]*?\*\/([\s\S]*?)\/\* core:end \*\//)[1];
const { BEAT, SLOW, WINDOW, STAGES, judge, notesOf } =
  new Function(core + 'return { BEAT, SLOW, WINDOW, STAGES, judge, notesOf }')();

const play = (pat, beat, keep = () => true, shift = 0) =>
  judge(pat, 10, beat, notesOf(pat).filter(keep).map(n => 10 + n.i * beat / 2 + shift));

assert.equal(STAGES.length, 4);
assert(WINDOW < BEAT / 4, 'neighbouring notes must not share a window');
assert(2 / BEAT < 3, 'under three flashes a second');

STAGES.forEach((st, s) => st.ships.forEach(d => {
  const id = `stage ${s + 1} ${d.pat}`;
  assert.equal(d.pat.length, 8, id);
  for (const beat of [BEAT, BEAT * SLOW]) {
    assert(play(d.pat, beat).home, id + ' perfect');
    assert(play(d.pat, beat, () => true, .12).home, id + ' a little late');
    assert(play(d.pat, beat, () => true, -.12).home, id + ' a little early');
    assert(!play(d.pat, beat, () => false).home, id + ' silence');
    assert(!judge(d.pat, 10, beat, Array.from({ length: 24 }, (_, i) => 10 + i * beat / 6)).home, id + ' mashing');
  }
  // The point of the game: hearing only the low horns is not enough unless the ship shows a light.
  if (d.loss > .5 && !d.lamp) assert(!play(d.pat, BEAT, n => !n.hi).home, id + ' should be lost by ear alone');
}));

const bars = STAGES.reduce((n, st) => n + 2 + [...st.intro, ...st.outro].reduce((m, l) => m + l[2], 0)
  + st.ships.reduce((m, d) => m + 3 + (d.before ? 1 : 0) + (d.captain === 'kind' ? 3.5 * SLOW : 0) + (d.captain === 'curt' ? 1 : 0), 0), 6);
const minutes = bars * 4 * BEAT / 60;
assert(minutes > 4 && minutes < 6, `about five minutes, got ${minutes.toFixed(1)}`);
console.log(`ok, one playthrough is about ${minutes.toFixed(1)} minutes`);
