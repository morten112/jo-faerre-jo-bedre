import { questions } from './questions.js';
export const STORAGE_KEY = 'jo-faerre-jo-bedre.game.v1';
export const PER_ROUND = 4;
export function freshGame() {
  return { version: 1, current: 0, names: ['Hold 1', 'Hold 2'], duration: 8, scores: questions.map(() => [null, null]), revealed: questions.map(() => []), lastTeam: questions.map(() => null) };
}
export function validPoints(value, max = 100) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max;
}
export function restoreGame(raw) {
  const state = freshGame();
  if (!raw || raw.version !== 1) return state;
  if (Number.isInteger(raw.current) && raw.current >= 0 && raw.current < questions.length) state.current = raw.current;
  state.names = state.names.map((fallback, i) => typeof raw.names?.[i] === 'string' && raw.names[i].trim() ? raw.names[i].trim().slice(0, 28) : fallback);
  if ([2, 4, 8].includes(raw.duration)) state.duration = raw.duration;
  state.scores = questions.map((q, i) => [0, 1].map(team => {
    const row = raw.scores?.[i]?.[team];
    return row && validPoints(row.points, q.maxPoints) ? { points: row.points, answer: typeof row.answer === 'string' ? row.answer.slice(0, 200) : 'Manuelt justeret', kind: ['correct', 'wrong', 'manual'].includes(row.kind) ? row.kind : 'manual' } : null;
  }));
  state.lastTeam = state.scores.map((row, i) => {
    const team = raw.lastTeam?.[i];
    if ((team === 0 || team === 1) && row[team]) return team;
    return row[1] ? 1 : row[0] ? 0 : null;
  });
  state.revealed = questions.map((q, i) => Array.isArray(raw.revealed?.[i]) ? [...new Set(raw.revealed[i].filter(text => q.answers.some(a => a.text === text)))] : []);
  return state;
}
export function loadGame(storage) {
  try { return restoreGame(JSON.parse(storage.getItem(STORAGE_KEY))); }
  catch { return freshGame(); }
}
export function saveGame(storage, state) {
  try { storage.setItem(STORAGE_KEY, JSON.stringify(state)); return true; }
  catch { return false; }
}
export function setScore(state, question, team, result) {
  if (!questions[question] || ![0, 1].includes(team) || (result !== null && !validPoints(result.points, questions[question].maxPoints))) throw new Error('Ugyldig score');
  const next = structuredClone(state);
  next.scores[question][team] = result;
  next.lastTeam[question] = result ? team : next.scores[question][1 - team] ? 1 - team : null;
  if (result?.kind === 'correct' && !next.revealed[question].includes(result.answer)) next.revealed[question].push(result.answer);
  return next;
}
export function totals(state, round = null) {
  const rows = round === null ? state.scores : state.scores.slice(round * PER_ROUND, (round + 1) * PER_ROUND);
  return [0, 1].map(team => rows.reduce((sum, row) => sum + (row[team]?.points ?? 0), 0));
}
export function completed(state) { return state.scores.filter(row => row.every(value => value !== null)).length; }
