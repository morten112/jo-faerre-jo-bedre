import { questions } from './questions.js';
import { freshGame, loadGame, saveGame, setScore, totals, completed, PER_ROUND } from './game.js';
import { countdownValue } from './countdown.js';

const $ = selector => document.querySelector(selector);
const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const icons = {
  menu: '<path d="M3 5h18M3 12h18M3 19h18"/>',
  team: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20v-1a6 5 0 0 1 6-5h2a6 5 0 0 1 6 5v1M16 5a3.5 3.5 0 0 1 0 6.5M18 14a5 5 0 0 1 4 5v1"/>',
  cloud: '<path d="M6 18a5 5 0 0 1-1-10 7 7 0 0 1 13 1 4.5 4.5 0 0 1 0 9M9 16l2 2 4-5"/>',
  alert: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 4h.01"/>',
  bars: '<path d="M5 4v16M12 9v11M19 14v6"/>',
  arrow: '<path d="m9 5 7 7-7 7"/>',
  back: '<path d="m15 5-7 7 7 7"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  trophy: '<path d="M8 3h8v6a4 4 0 0 1-8 0V3ZM8 5H4v2a4 4 0 0 0 4 4m8-6h4v2a4 4 0 0 1-4 4M12 13v5m-4 3h8m-7-3h6"/>',
  settings: '<path d="M4 7h9m4 0h3M4 17h3m4 0h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 1 1 4 2c-1 .6-1.5 1-1.5 2m0 3h.01"/>',
  expand: '<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
  undo: '<path d="M3 10h11a6 6 0 0 1 0 12M3 10l5-5m-5 5 5 5" transform="translate(0 -2)"/>',
  reset: '<path d="M3 10a9 9 0 1 1 1 7M3 4v6h6"/>',
  play: '<path d="m9 5 11 7-11 7Z"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
};
const icon = name => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.bars}</svg>`;
const number = n => String(n).padStart(2, '0');
const title = q => q.title === q.title.toLocaleUpperCase('da-DK') ? q.title.charAt(0) + q.title.slice(1).toLocaleLowerCase('da-DK') : q.title;
let storage;
try { storage = window.localStorage; } catch { /* In-memory play remains available. */ }
let state = loadGame(storage);
let previous = null;
let selected = ['', ''];
let saved = Boolean(storage);
let toastTimer;
let returnFocus;
let pending = null;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const busy = () => pending !== null;
const disabled = condition => condition ? 'disabled' : '';

function notify(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3500);
}
function commit(next, undoable = true) {
  if (undoable) previous = structuredClone(state);
  state = next;
  saved = saveGame(storage, state);
  render();
}
const mobile = matchMedia('(max-width: 760px)');
const desktop = matchMedia('(min-width: 1001px)');
let expanded = desktop.matches;
const themeKey = 'jo-faerre-jo-bedre.theme';
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  $('meta[name="theme-color"]').content = theme === 'light' ? '#ededf0' : '#101010';
}
try { applyTheme(storage?.getItem(themeKey) === 'light' ? 'light' : 'dark'); }
catch { applyTheme('dark'); }
window.addEventListener('storage', event => {
  if (event.storageArea !== storage || event.key !== themeKey) return;
  const theme = event.newValue === 'light' ? 'light' : 'dark';
  applyTheme(theme);
  if ($('#theme')) $('#theme').value = theme;
});

function setMenu(open) {
  expanded = open;
  const overlay = expanded && mobile.matches;
  $('.shell').dataset.expanded = expanded;
  $('main').inert = overlay;
  $('.sidebar').inert = mobile.matches && !expanded;
  for (const button of document.querySelectorAll('[data-action="menu"]')) {
    button.setAttribute('aria-expanded', expanded);
    button.setAttribute('aria-label', expanded ? 'Luk menu' : 'Åbn menu');
  }
}
function resizeMenu() { setMenu(desktop.matches); }
mobile.addEventListener('change', resizeMenu);
desktop.addEventListener('change', resizeMenu);
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && expanded && !$('#dialog').open && (mobile.matches || event.target.closest('.sidebar'))) {
    setMenu(false);
    $(mobile.matches ? '.mobile-menu' : '.menu-toggle').focus();
  }
});

function roundMarkup() {
  const dice = [[4], [0,8], [0,4,8], [0,2,6,8], [0,2,4,6,8], [0,2,3,5,6,8]];
  return dice.map((dots, r) => {
    const start = r * PER_ROUND;
    const done = state.scores.slice(start, start + PER_ROUND).filter(row => row.every(Boolean)).length;
    const active = Math.floor(state.current / PER_ROUND) === r;
    const label = `Runde ${r + 1} · ${done} af ${PER_ROUND} besvaret`;
    return `<button class="nav-item round-button" data-action="round" data-round="${r}" aria-label="${label}" title="${label}" ${disabled(busy())} ${active ? 'aria-current="step"' : ''}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="2.5" width="19" height="19" rx="5" stroke="currentColor" stroke-width="1.6" fill="none"/>
        ${dots.map(d => `<circle cx="${8 + (d % 3) * 4}" cy="${8 + Math.floor(d / 3) * 4}" r="1.35" fill="currentColor"/>`).join('')}
      </svg><span>Runde ${r + 1}</span><small>${done === PER_ROUND ? icon('check') : `${done} / ${PER_ROUND}`}</small>
    </button>`;
  }).join('');
}
function sidebarMarkup(done) {
  return `<aside class="sidebar" id="round-menu" aria-label="Spilmenu">
    <div class="brand-row">
      <button class="brand" data-action="home" aria-label="Jo færre jo bedre, første spørgsmål" title="Jo færre jo bedre">${icon('bars')}<span>Jo færre jo bedre</span></button>
      <button class="menu-toggle" data-action="menu" aria-controls="round-menu">${icon('back')}</button>
    </div>
    <div class="menu-scroll">
      <nav aria-label="Quizrunder">${roundMarkup()}</nav>
      <div class="progress">
        <label for="progress">Besvaret <span>${done} af ${questions.length}</span></label>
        <progress id="progress" value="${done}" max="${questions.length}"></progress>
      </div>
      <div class="menu-bottom">
        <button class="nav-item" data-action="rules" aria-label="Sådan spiller I" title="Sådan spiller I">${icon('help')}<span>Sådan spiller I</span></button>
        <button class="nav-item" data-action="settings" aria-label="Indstillinger" title="Indstillinger" ${disabled(busy())}>${icon('settings')}<span>Indstillinger</span></button>
        <div class="storage-state ${saved ? '' : 'storage-error'}" title="${saved ? 'Spillet gemmes i denne browser' : 'Spillet kan ikke gemmes i denne browser'}">
          ${icon(saved ? 'cloud' : 'alert')}<span>${saved ? 'Gemmes automatisk' : 'Spillet er ikke gemt'}</span>
        </div>
      </div>
    </div>
  </aside><button class="scrim" data-action="menu" tabindex="-1" aria-hidden="true"></button>`;
}
function scoreColumn(maxPoints) {
  const team = pending?.team ?? state.lastTeam[state.current];
  const result = pending?.result ?? state.scores[state.current][team];
  const score = pending?.value ?? result?.points;
  const mode = pending ? 'revealing' : result?.kind ?? 'waiting';
  // The first line is at the bottom, so line n represents point n + 1.
  const lines = Array.from({ length: maxPoints }, (_, i) =>
    i < (score ?? 0) ? '<i class="lit"></i>' : '<i></i>'
  ).join('');
  return `<section class="reveal-stage ${mode}" aria-label="Fælles pointsøjle">
    <header class="stage-heading">
      <h2>${team === null ? 'Point for svaret' : escape(state.names[team])}</h2>
      ${result ? `<span title="${escape(result.answer)}">${escape(result.answer)}</span>` : ''}
    </header>
    <div class="score-column" aria-hidden="true">
      <div class="column-scale"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>
      <div class="column-lines" id="level">${lines}</div>
      <div class="score-readout"><strong id="score">${score ?? '–'}</strong>point</div>
    </div>
  </section>`;
}

function teamMarkup(team, total) {
  const q = questions[state.current];
  const result = state.scores[state.current][team];
  const animation = pending?.team === team ? pending : null;
  const mode = animation ? 'revealing' : result?.kind ?? 'waiting';
  const opts = q.answers.slice().sort((a, b) => a.text.localeCompare(b.text, 'da')).map(a =>
    `<option value="${escape(a.text)}" ${selected[team] === a.text ? 'selected' : ''}>${escape(a.text)}</option>`
  ).join('');
  const shownAnswer = animation?.result.answer ?? result?.answer;
  const name = escape(state.names[team]);
  return `<article id="team-card-${team}" class="team-card ${mode}" aria-labelledby="team-name-${team}">
    <header class="team-heading">
      ${icon('team')}<h2 id="team-name-${team}" title="${name}">${name}</h2>
      <span class="team-total">I alt <strong>${total} pt</strong></span>
    </header>
    <div class="team-result">
      <p class="answer-label" title="${escape(shownAnswer ?? '')}">${shownAnswer ? escape(shownAnswer) : 'Afventer svar'}</p>
      <span class="answer-score">${animation ? 'Afslører…' : result ? `<strong>${result.points}</strong> point` : '–'}</span>
    </div>
    <div class="team-controls">
      <label class="sr-only" for="answer-${team}">Svar for ${name}</label>
      <select id="answer-${team}" data-team="${team}" ${disabled(Boolean(animation))}>
        <option value="">Vælg svar (${q.answers.length} muligheder)</option>${opts}
      </select>
      <div class="answer-actions">
        <button class="button primary" data-action="${animation ? 'skip' : 'reveal'}" data-team="${team}" ${disabled(!animation && (busy() || !selected[team]))}>${icon(animation ? 'arrow' : 'play')}${animation ? 'Vis point nu' : 'Afslør point'}</button>
        <button class="button wrong-button" data-action="wrong" data-team="${team}" ${disabled(busy())}>${icon('close')}Forkert svar</button>
      </div>
    </div>
  </article>`;
}
function render() {
  const q = questions[state.current];
  const total = totals(state);
  const r = Math.floor(state.current / PER_ROUND);
  const used = state.revealed[state.current].map(text => q.answers.find(a => a.text === text)).filter(Boolean).sort((a, b) => a.points - b.points);
  const scroll = $('main')?.scrollTop ?? 0;
  const menuScroll = $('.menu-scroll')?.scrollTop ?? 0;
  $('#app').innerHTML = `<div class="shell" data-expanded="${expanded}">
    ${sidebarMarkup(completed(state))}
    <main>
      <header class="page-header">
        <div class="toolbar">
          <button class="icon-button mobile-menu" data-action="menu" aria-controls="round-menu">${icon('menu')}</button>
          <span class="breadcrumb">Runde ${r + 1} ${icon('arrow')} Spørgsmål ${state.current + 1} af ${questions.length}</span>
          <div class="question-switch" role="group" aria-label="Spørgsmål i runden">
            ${Array.from({ length: PER_ROUND }, (_, i) => {
              const index = r * PER_ROUND + i;
              const done = state.scores[index].every(Boolean);
              return `<button data-action="question" data-index="${index}" class="${done ? 'answered' : ''}" ${disabled(busy())} aria-label="Gå til spørgsmål ${index + 1}${done ? ', besvaret' : ''}" ${state.current === index ? 'aria-current="step"' : ''}>${index + 1}</button>`;
            }).join('')}
          </div>
          <button class="button scoreboard-button" data-action="scoreboard" aria-label="Pointtavle" title="Pointtavle" ${disabled(busy())}>${icon('trophy')}<span>Pointtavle</span></button>
          <button class="icon-button" aria-label="Skift fuldskærm" title="Fuldskærm" data-action="fullscreen">${icon('expand')}</button>
        </div>
        <div class="question-heading">
          <h1 id="question-title" tabindex="-1">${escape(title(q))}</h1>
          <p>${escape(q.description)}</p>
        </div>
      </header>
      <div class="game-board">
        <section class="teams" aria-label="Holdenes svar">${teamMarkup(0, total[0])}${teamMarkup(1, total[1])}</section>
        ${scoreColumn(q.maxPoints)}
      </div>
      <footer class="game-footer">
        <div class="footer-tools">
          <button class="icon-button" data-action="undo" ${disabled(!previous || busy())} title="Fortryd seneste ændring" aria-label="Fortryd seneste ændring">${icon('undo')}</button>
          <button class="icon-button" data-action="reset-question" ${disabled(busy())} title="Nulstil spørgsmålet" aria-label="Nulstil spørgsmålet">${icon('reset')}</button>
          <button class="duration" data-action="settings" title="Indstil tid til 0 point" ${disabled(busy())}>${icon('clock')}${state.duration} sek.</button>
        </div>
        ${used.length ? `<section class="revealed-row" aria-label="Afslørede svar"><h2>Afslørede svar</h2>${used.map(a => `<span class="answer-chip">${escape(a.text)}<b>${a.points}</b></span>`).join('')}</section>` : ''}
        <button class="button previous-button" aria-label="Forrige spørgsmål" data-action="previous" ${disabled(busy() || state.current === 0)}>${icon('back')}<span>Forrige</span></button>
        <button class="button primary next-button" data-action="next" ${disabled(busy())}>${state.current === questions.length - 1 ? 'Se resultatet' : 'Næste spørgsmål'}${icon('arrow')}</button>
      </footer>
    </main>
  </div>`;
  setMenu(expanded);
  $('main').scrollTop = scroll;
  $('.menu-scroll').scrollTop = menuScroll;
}
function navigate(index) {
  if (busy()) return;
  selected = ['', ''];
  commit({ ...state, current: Math.min(questions.length - 1, Math.max(0, index)) }, false);
  $('main').scrollTop = 0;
  $('#question-title').focus({ preventScroll: true });
  if (!reduced.matches) $('.question-heading').animate([{ opacity: .25, transform: 'translateY(6px)' }, { opacity: 1, transform: 'translateY(0)' }], { duration: 240, easing: 'ease-out' });
}
function finish() {
  if (!pending) return;
  const { team, result, frame } = pending;
  if (frame !== null) cancelAnimationFrame(frame);
  pending = null;
  const focused = document.activeElement;
  const restore = focused?.matches('[data-action="skip"]') ? `[data-action="reveal"][data-team="${team}"]`
    : focused?.matches('select[data-team]') ? `#${focused.id}` : null;
  commit(setScore(state, state.current, team, result));
  $('.reveal-stage').classList.add('reveal-arrived');
  if (restore) $(restore).focus({ preventScroll: true });
  $('#announcer').textContent = `${state.names[team]}: ${result.answer}, ${result.points} point.`;
  if (result.points === 0) notify(`${state.names[team]} fandt et nulpointssvar!`);
}
function reveal(team, wrong = false) {
  if (busy()) return;
  const q = questions[state.current];
  const answer = q.answers.find(a => a.text === selected[team]);
  if (!wrong && !answer) return;
  const result = wrong ? { points: q.maxPoints, answer: 'Forkert svar', kind: 'wrong' } : { points: answer.points, answer: answer.text, kind: 'correct' };
  const item = { team, result, value: q.maxPoints, start: performance.now(), frame: null };
  pending = item;
  if (wrong || reduced.matches) return finish();
  render();
  $(`[data-action="skip"][data-team="${team}"]`).focus({ preventScroll: true });
  $('.reveal-stage').scrollIntoView({ block: 'nearest' });
  function tick(time) {
    const progress = Math.min((time - item.start) / (state.duration * 1000), 1);
    const value = countdownValue(q.maxPoints, result.points, progress);
    if (value !== item.value) {
      const lines = $('#level').children;
      for (let i = value; i < item.value; i++) lines[i].classList.remove('lit');
      item.value = value;
      $('#score').textContent = value;
    }
    if (item.value === result.points) finish();
    else item.frame = requestAnimationFrame(tick);
  }
  item.frame = requestAnimationFrame(tick);
}
function openDialog(name, heading, description, body, wide = false) {
  returnFocus = document.activeElement;
  const modal = $('#dialog');
  modal.className = wide ? 'wide-dialog' : '';
  modal.dataset.kind = name;
  modal.innerHTML = `<header class="dialog-heading"><div><h2 id="dialog-title">${heading}</h2></div><button class="icon-button" data-action="close-dialog" aria-label="Luk dialog">${icon('close')}</button></header><p class="dialog-description">${description}</p>${body}`;
  modal.showModal();
}
function closeDialog() { $('#dialog').close(); }
$('#dialog').addEventListener('close', () => { if (returnFocus?.isConnected) returnFocus.focus(); else $('[data-action="scoreboard"]')?.focus(); });
$('#dialog').addEventListener('click', event => {
  if (event.target !== $('#dialog')) return;
  const bounds = $('#dialog').getBoundingClientRect();
  if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) closeDialog();
});
function openScoreboard() {
  const total = totals(state);
  openDialog('scoreboard', 'Pointtavle', 'Ret point direkte i felterne. Et tomt felt betyder, at holdet endnu ikke har svaret.', `<div class="scoreboard-summary">${state.names.map((name, team) => `<div><span>${escape(name)}</span><strong data-total="${team}">${total[team]}</strong><small>point i alt</small></div>`).join('')}</div><div class="scoreboard-rounds">${Array.from({ length: 6 }, (_, r) => `<section class="scoreboard-round"><h3>Runde ${r + 1}<span>Spørgsmål ${r * 4 + 1}–${r * 4 + 4}</span></h3><table><thead><tr><th scope="col">Spørgsmål</th>${state.names.map(name => `<th scope="col">${escape(name)}</th>`).join('')}</tr></thead><tbody>${questions.slice(r * 4, r * 4 + 4).map((q, i) => `<tr><th scope="row"><span class="question-index">${number(r * 4 + i + 1)}</span>${escape(title(q))}</th>${[0, 1].map(team => `<td><input type="number" min="0" max="${q.maxPoints}" step="1" inputmode="numeric" data-score-question="${r * 4 + i}" data-score-team="${team}" value="${state.scores[r * 4 + i][team]?.points ?? ''}" placeholder="—" aria-label="${escape(state.names[team])}, spørgsmål ${r * 4 + i + 1}"></td>`).join('')}</tr>`).join('')}</tbody><tfoot><tr><th scope="row">Rundens point</th>${totals(state, r).map((v, team) => `<td data-round-total="${r}-${team}">${v}</td>`).join('')}</tr></tfoot></table></section>`).join('')}</div><div class="dialog-actions"><button class="button" data-action="close-dialog">Tilbage til spillet</button></div>`, true);
}
function openRules() {
  openDialog('rules', 'Sådan spiller I', 'Samme spørgsmål. To hold. Færrest point vinder.', `<div class="rules-steps"><div><span>01</span><p><strong>Tænk ud over det oplagte</strong>100 personer har besvaret spørgsmål med flere rigtige svar. Find et korrekt svar, som færrest personer har nævnt.</p></div><div><span>02</span><p><strong>Afslør jeres point</strong>Værten vælger holdets svar og afslører pointene. Et forkert svar giver 100 point. Et nulpointssvar er det bedste svar.</p></div><div><span>03</span><p><strong>Spil jer gennem aftenen</strong>Der er 6 runder med 4 spørgsmål. Holdet med færrest point samlet vinder. Pointtavlen viser også resultatet for hver runde.</p></div></div><details class="party-rules"><summary>Festregler fra den oprindelige quiz</summary><ul><li>Taberholdet i hver runde drikker én genstand sammen.</li><li>På det samlede taberhold drikker hver deltager én genstand.</li><li>Ved forkert svar tager hver deltager på holdet ét shot.</li><li>Ved nulpointssvar tager hver deltager på modstanderholdet ét shot.</li></ul></details><p class="source-note">Spørgsmål og point er bevaret fra din nytårsquiz fra 2025. Originalen angiver Jo færre jo bedres Facebookside som kilde. Spørgsmålenes oprindelige årstal og afgrænsninger gælder stadig.</p><div class="dialog-actions"><button class="button primary" data-action="close-dialog">Lad os spille${icon('arrow')}</button></div>`);
}
function openSettings() {
  openDialog('settings', 'Indstillinger', 'Vælg holdnavne, tempo og udseende.', `<form id="settings-form"><label class="field-label" for="theme">Udseende</label><select name="theme" id="theme"><option value="dark">Mørkt</option><option value="light" ${document.documentElement.dataset.theme === 'light' ? 'selected' : ''}>Lyst</option></select><div class="name-inputs">${state.names.map((name, team) => `<label for="name-${team}">Hold ${team + 1}<input id="name-${team}" name="name${team}" value="${escape(name)}" maxlength="28" required autocomplete="off"></label>`).join('')}</div><label class="field-label" for="duration">Tid fra 100 til 0 point</label><select id="duration" name="duration">${[2, 4, 8].map(n => `<option value="${n}" ${state.duration === n ? 'selected' : ''}>${n} sekunder${n === 8 ? ' · den originale spænding' : n === 2 ? ' · hurtigt spil' : ' · et roligt tempo'}</option>`).join('')}</select><p class="field-hint">Høje pointtal stopper hurtigt. Lave pointtal tager længere tid, og tempoet falder mod 0. Du kan altid vælge “Vis point nu”. Reduceret bevægelse i systemindstillingerne springer animationen over.</p><div class="dialog-actions"><button type="button" class="button" data-action="close-dialog">Annuller</button><button type="submit" class="button primary">Gem indstillinger${icon('check')}</button></div></form><div class="settings-danger"><div><strong>Nyt spil</strong><p>Fjerner alle point og afslørede svar.</p></div><button class="button danger" data-action="reset-all">Nyt spil</button></div>`);
}
function confirmReset(all) {
  if ($('#dialog').open) closeDialog();
  openDialog(all ? 'reset-all' : 'reset-question', all ? 'Klar til et nyt spil?' : 'Prøv spørgsmålet igen?', all ? 'Alle point og afslørede svar nulstilles. Jeres holdnavne og tempo bevares.' : 'Begge holds point og afslørede svar fjernes for dette spørgsmål.', `<div class="dialog-actions"><button class="button" data-action="close-dialog" autofocus>Behold spillet</button><button class="button danger" data-action="confirm-reset" data-all="${all}">${all ? 'Start nyt spil' : 'Nulstil spørgsmål'}</button></div>`);
}
function openResult() {
  const done = completed(state);
  if (done < questions.length) {
    openDialog('incomplete', 'Der er stadig svar i spil.', `${done} af 24 spørgsmål er færdige for begge hold. I kan se stillingen nu eller spille videre.`, '<div class="dialog-actions"><button class="button" data-action="close-dialog">Spil videre</button><button class="button primary" data-action="show-scoreboard">Se pointtavlen</button></div>');
    return;
  }
  const total = totals(state);
  const equal = total[0] === total[1];
  const winner = total[0] < total[1] ? 0 : 1;
  openDialog('result', equal ? 'Helt lige. Godt spillet!' : `${escape(state.names[winner])} vinder!`, '24 spørgsmål. Seks runder. Tak for en god quiz.', `<div class="winner-icon">${icon('trophy')}</div><div class="final-scores">${state.names.map((name, team) => `<div><span>${escape(name)}</span><strong>${total[team]}</strong><small>point</small></div>`).join('')}</div><div class="dialog-actions"><button class="button" data-action="close-dialog">Tilbage</button><button class="button primary" data-action="show-scoreboard">Hele pointtavlen${icon('arrow')}</button></div>`);
}
document.addEventListener('change', event => {
  const target = event.target;
  if (target.matches('select[data-team]')) {
    const team = Number(target.dataset.team);
    selected[team] = target.value;
    $(`[data-action="reveal"][data-team="${team}"]`).disabled = busy() || !target.value;
  }
  if (target.matches('[data-score-question]')) {
    if (!target.checkValidity()) { target.reportValidity(); return; }
    const q = Number(target.dataset.scoreQuestion);
    const team = Number(target.dataset.scoreTeam);
    const result = target.value === '' ? null : { points: Number(target.value), answer: 'Manuelt justeret', kind: 'manual' };
    commit(setScore(state, q, team, result));
    totals(state).forEach((v, i) => { $(`[data-total="${i}"]`).textContent = v; });
    for (let r = 0; r < 6; r++) totals(state, r).forEach((v, i) => { $(`[data-round-total="${r}-${i}"]`).textContent = v; });
  }
});
document.addEventListener('submit', event => {
  if (event.target.id !== 'settings-form') return;
  event.preventDefault();
  const form = new FormData(event.target);
  const names = [0, 1].map(i => form.get(`name${i}`).trim().slice(0, 28) || `Hold ${i + 1}`);
  closeDialog();
  applyTheme(form.get('theme'));
  try { storage?.setItem(themeKey, form.get('theme')); } catch { /* Keep the theme for this visit. */ }
  commit({ ...state, names, duration: Number(form.get('duration')) });
  notify(saved ? 'Indstillingerne er gemt' : 'Indstillingerne gælder, mens siden er åben');
});
document.addEventListener('click', async event => {
  const button = event.target.closest('[data-action]');
  if (!button || button.disabled) return;
  event.preventDefault();
  const action = button.dataset.action;
  const team = Number(button.dataset.team);
  if (action === 'menu') {
    setMenu(!expanded);
    if (mobile.matches) $(expanded ? '.menu-toggle' : '.mobile-menu').focus();
    return;
  }
  if (mobile.matches && expanded && button.closest('.sidebar')) {
    setMenu(false);
    $('.mobile-menu').focus();
  }
  if (busy() && !['skip', 'fullscreen', 'rules', 'close-dialog'].includes(action)) return;
  switch (action) {
    case 'home': navigate(0); break;
    case 'round': navigate(Number(button.dataset.round) * 4); break;
    case 'question': navigate(Number(button.dataset.index)); break;
    case 'previous': navigate(state.current - 1); break;
    case 'next': state.current === questions.length - 1 ? openResult() : navigate(state.current + 1); break;
    case 'reveal': reveal(team); break;
    case 'wrong': reveal(team, true); break;
    case 'skip': finish(); break;
    case 'scoreboard': openScoreboard(); break;
    case 'show-scoreboard': closeDialog(); openScoreboard(); break;
    case 'rules': openRules(); break;
    case 'settings': openSettings(); break;
    case 'close-dialog': closeDialog(); break;
    case 'undo': if (previous) { const next = previous; previous = null; commit(next, false); selected = ['', '']; render(); notify('Seneste ændring er fortrudt'); } break;
    case 'reset-question': confirmReset(false); break;
    case 'reset-all': confirmReset(true); break;
    case 'confirm-reset': {
      const all = button.dataset.all === 'true';
      const next = all ? { ...freshGame(), names: state.names, duration: state.duration } : structuredClone(state);
      if (!all) { next.scores[state.current] = [null, null]; next.revealed[state.current] = []; next.lastTeam[state.current] = null; }
      selected = ['', '']; closeDialog(); commit(next); notify(all ? 'Klar til en ny quiz' : 'Spørgsmålet er nulstillet'); break;
    }
    case 'fullscreen':
      try { if (document.fullscreenElement) await document.exitFullscreen(); else await document.documentElement.requestFullscreen(); }
      catch { notify('Browseren kunne ikke åbne fuldskærm. Prøv F11.'); } break;
  }
});
window.addEventListener('beforeunload', event => { if (busy()) { event.preventDefault(); event.returnValue = ''; } });
reduced.addEventListener('change', () => { if (reduced.matches) finish(); });
render();
