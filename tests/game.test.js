import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { questions } from '../src/questions.js';
import { freshGame, setScore, totals, completed, loadGame, saveGame, restoreGame } from '../src/game.js';

test('all 24 questions and 961 answer values match the original file', () => {
  const original = readFileSync(new URL('../reference/nytaarsquiz-2025-original.html', import.meta.url), 'utf8');
  const section = original.slice(original.indexOf('const QUESTIONS = ['), original.indexOf('const COUNTDOWN_DURATION_MS'));
  const answers = [...section.matchAll(/\{\s*text:\s*("(?:\\.|[^"\\])*")\s*,\s*points:\s*(\d+)\s*\}/g)].map(m => ({ text: JSON.parse(m[1]), points: Number(m[2]) }));
  assert.equal(questions.length, 24);
  assert.equal(answers.length, 961);
  assert.deepEqual(questions.flatMap(q => q.answers), answers);
  assert.deepEqual(questions.map(q => q.title), [...section.matchAll(/title:\s*("(?:\\.|[^"\\])*")/g)].map(m => JSON.parse(m[1])));
  assert.deepEqual(questions.map(q => q.description), [...section.matchAll(/description:\s*("(?:\\.|[^"\\])*")/g)].map(m => JSON.parse(m[1])));
});
test('zero points are a recorded answer; unanswered remains null', () => {
  let state = freshGame();
  state = setScore(state, 0, 0, { points: 0, answer: 'Dansk Samling', kind: 'correct' });
  assert.equal(completed(state), 0);
  state = setScore(state, 0, 1, { points: 100, answer: 'Forkert svar', kind: 'wrong' });
  assert.equal(completed(state), 1);
  assert.deepEqual(totals(state), [0, 100]);
  assert.deepEqual(state.revealed[0], ['Dansk Samling']);
  assert.equal(state.scores[1][0], null);
});
test('the shared column remembers the last team per question, including a zero', () => {
  const first = { points: 0, answer: 'Dansk Samling', kind: 'correct' };
  const second = { points: 100, answer: 'Forkert svar', kind: 'wrong' };
  let state = setScore(freshGame(), 0, 1, second);
  state = setScore(state, 0, 0, first);
  state = setScore(state, 1, 1, second);
  state = restoreGame(JSON.parse(JSON.stringify(state)));
  assert.deepEqual(state.lastTeam.slice(0, 3), [0, 1, null]);
  assert.deepEqual(state.scores[0], [first, second]);
  state = setScore(state, 0, 0, null);
  assert.equal(state.lastTeam[0], 1);
  state = setScore(state, 0, 1, null);
  assert.equal(state.lastTeam[0], null);
});
test('older saves and missing results cannot select an empty team for the column', () => {
  const result = { points: 23, answer: 'Manuelt justeret', kind: 'manual' };
  const raw = { version: 1, scores: [[result, null], [null, result], [result, result]] };
  assert.deepEqual(restoreGame(raw).lastTeam.slice(0, 4), [0, 1, 1, null]);
  assert.deepEqual(restoreGame({ ...raw, lastTeam: [1, 0, 9] }).lastTeam.slice(0, 4), [0, 1, 1, null]);
});
test('corrections replace rather than add scores, and round totals stay separate', () => {
  let state = setScore(freshGame(), 0, 0, { points: 94, answer: 'Socialdemokraterne', kind: 'correct' });
  state = setScore(state, 0, 0, { points: 3, answer: 'Manuelt justeret', kind: 'manual' });
  state = setScore(state, 4, 0, { points: 12, answer: 'Manuelt justeret', kind: 'manual' });
  assert.deepEqual(totals(state), [15, 0]);
  assert.deepEqual(totals(state, 0), [3, 0]);
  assert.deepEqual(totals(state, 1), [12, 0]);
  state = setScore(state, 0, 0, null);
  assert.deepEqual(totals(state), [12, 0]);
  assert.throws(() => setScore(state, 0, 0, { points: -1 }));
  assert.throws(() => setScore(state, 0, 0, { points: 101 }));
  assert.throws(() => setScore(state, 0, 0, { points: 1.5 }));
});
test('corrupt, unavailable and malformed storage safely falls back', () => {
  assert.deepEqual(loadGame({ getItem: () => '{bad' }), freshGame());
  assert.deepEqual(loadGame(undefined), freshGame());
  assert.equal(saveGame({ setItem: () => { throw new Error('blocked'); } }, freshGame()), false);
  const restored = restoreGame({ version: 1, current: -1, names: [null, '  '], duration: 999, scores: [[{ points: -4 }, { points: '12' }]], revealed: [['unknown']] });
  assert.deepEqual(restored, freshGame());
});
test('game and exact zero scores survive reload; changes do not mutate previous state', () => {
  const before = freshGame();
  const state = setScore(before, 23, 1, { points: 0, answer: 'Adobe', kind: 'correct' });
  state.current = 23;
  state.names = ['De skarpe', 'De sjældne'];
  assert.equal(before.scores[23][1], null);
  let saved;
  const storage = { setItem: (_key, value) => { saved = value; }, getItem: () => saved };
  assert.equal(saveGame(storage, state), true);
  assert.deepEqual(loadGame(storage), state);
});
