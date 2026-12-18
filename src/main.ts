import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import './style.css';
import { createBoard } from './board';
import { Game, type Stats, core, kinds, waves, step } from './game';
import { equalShares, redistribute, percentages, tier } from './compute';
import { models, names } from './models';
import { icon } from './icons';
import { audible, toggleSound, tune, pop, shot } from './sound';

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
let game = new Game(models);
let selected = 0;
let speed = 1;
let time = 0;
let debt = 0;
let last = performance.now();
let resume = false;

const rows = models
  .map(
    (m, i) => `
  <div class="model" style="--accent:${m.color}">
    <button class="select" aria-label="Inspect ${names[i]}">
      <canvas width="42" height="60"></canvas>
      <span class="identity"><span class="name">${m.name}</span><span class="power"></span><small>${m.ability}</small></span>
    </button>
    <output for="share-${i}"></output>
    <input id="share-${i}" aria-label="${m.name} compute" type="range" min="0" max="100" step="0.5">
  </div>`,
  )
  .join('');

$('#app').innerHTML = `
  <header>
    <h1>${icon('shield')}<span>VIRUS <em>SIEGE</em></span></h1>
    <div class="tools">
      <button id="guide">${icon('book')} How to play</button>
      <button id="sound" title="Enable sound" aria-label="Enable sound">${icon('mute')}</button>
      <button id="reset" title="Restart game" aria-label="Restart game">${icon('reset')}</button>
    </div>
  </header>
  <div class="game">
    <section class="field panel">
      <div class="status">
        <div>${icon('flag')}<span>Wave</span><strong id="wave"></strong></div>
        <div>${icon('heart')}<span>Core</span><strong id="core"></strong></div>
        <div>${icon('skull')}<span>Kills</span><strong id="kills"></strong></div>
        <div class="speed"><button id="speed" title="Change speed">1×</button></div>
      </div>
      <div class="map"><canvas id="board" role="img" aria-label="Eight island defenses in clockwise order. Select a model in the compute panel to inspect it."></canvas>
      <div id="paused" hidden>Paused</div></div>
      <div class="command">
        <div class="enemy"><small id="incoming"></small><div id="pack"></div></div>
        <button id="go" class="primary"></button>
      </div>
      <section id="detail" aria-label="Tower details"></section>
    </section>
    <aside class="panel">
      <div class="bank">
        <div class="budget">${icon('chip')}<h2>Compute</h2><button id="split">Split evenly</button></div>
        <div id="supply" aria-hidden="true">${models.map((m) => `<i style="background:${m.color}"></i>`).join('')}</div>
        <p id="tip"></p>
      </div>
      <div id="roster">${rows}</div>
    </aside>
  </div>
  <dialog aria-labelledby="modalHeading"></dialog>`;

const favicon = document.createElement('link');
favicon.rel = 'icon';
favicon.href =
  'data:image/svg+xml,' +
  encodeURIComponent(icon('shield').replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '));
document.head.append(favicon);

const canvas = $<HTMLCanvasElement>('#board');
const board = createBoard(canvas, models);
const dialog = $<HTMLDialogElement>('dialog');
const roster = [...document.querySelectorAll<HTMLElement>('.model')];
const button = $<HTMLButtonElement>('#go');
const rendered = new WeakMap<HTMLElement, string>();
function set(id: string, value: string) {
  const node = $(id);
  if (rendered.get(node) === value) return;
  node.innerHTML = value;
  rendered.set(node, value);
}
function summary() {
  if (game.lives < Number($('#core').dataset.lives)) {
    $('#core').animate(
      [
        { color: '#ff5364', transform: 'scale(1.3)' },
        { color: 'inherit', transform: 'none' },
      ],
      500,
    );
  }
  $('#core').dataset.lives = String(game.lives);
  set('#core', `${game.lives}<span>/${core}</span>`);
  set('#kills', String(game.kills));
  const stats = game.stats[selected]!;
  for (const [i, row] of roster.entries()) {
    row.classList.toggle(
      'firing',
      game.shots.some((s) => s.from === i && s.age < 0.25),
    );
  }
  set('#results', `<span><b>${Math.round(stats.damage)}</b> damage</span> <span><b>${stats.kills}</b> kills</span>`);
  if (game.phase !== 'ready') {
    set('#incoming', `Wave ${game.wave + 1} · ${game.spawned}/${game.level.pack.length} spawned`);
    set(
      '#pack',
      `${icon('bug')} ${game.enemies.length} active <span>${game.enemies.filter((e) => e.distance >= 1).length} on lap 2</span>`,
    );
  }
}
function refresh() {
  set('#wave', `${game.wave + 1}<span>/${waves.length}</span>`);
  set('#speed', String(speed) + '×');
  const amounts = game.shares;
  const bar = $('#supply');
  roster.forEach((row, i) => {
    const amount = amounts[i]!;
    const slider = row.querySelector('input')!;
    slider.value = String(amount);
    slider.setAttribute('aria-valuetext', amount + ' percent');
    slider.style.setProperty('--share', amount + '%');
    row.querySelector('output')!.value = amount + '%';
    (bar.children[i] as HTMLElement).style.flex = String(amount);
    const power = game.level.power[i]!;
    row.classList.toggle('off', !amount);
    row.classList.toggle('active', selected === i);
    row.querySelector('.select')!.setAttribute('aria-pressed', String(selected === i));
    row
      .querySelector('.select')!
      .setAttribute('aria-label', `Inspect ${names[i]}, ${models[i]!.ability}, ${amount}% compute, ${power}% damage`);

    const boost = row.querySelector<HTMLElement>('.power')!;
    boost.textContent = power === 100 ? '' : `${power > 100 ? '+' : ''}${power - 100}%`;
    boost.classList.toggle('down', power < 100);
    const ctx = row.querySelector('canvas')!.getContext('2d')!;
    ctx.clearRect(0, 0, 42, 60);
    ctx.save();
    ctx.translate(21, 53);
    models[i]!.drawTower(ctx, { time: 0.5, compute: tier(amount), selected: false, fire: 0, aimX: 0, aimY: 0 });
    ctx.restore();
  });
  const m = models[selected]!;
  $('#detail').style.setProperty('--accent', m.color);
  $('#detail').innerHTML =
    `<div class="readout"><h3>${names[selected]}<small>Release ${game.wave + 1}</small></h3><p><b>${m.ability}.</b> ${m.description}</p></div><div id="results"></div>`;
  const ready = game.phase === 'ready';
  const count = (kind: number) => game.level.pack.split(String(kind)).length - 1;
  let tip = 'Drag to redistribute 100% of compute.';
  if (game.wave > 0) {
    tip = 'Damage changes vs. release 1';
    if (ready && count(1) > count(2)) tip = `${count(1)} runners incoming. Kimi slows them.`;
    else if (ready && count(2)) tip = `${count(2)} armored. GLM pierces their shells.`;
  }
  set('#tip', tip);
  $('#paused').hidden = game.phase !== 'paused';
  button.classList.toggle('running', game.phase === 'playing');
  button.innerHTML =
    game.phase === 'playing'
      ? icon('pause') + 'Pause'
      : icon('play') + (ready ? `Start wave ${game.wave + 1}` : 'Resume');
  if (ready) {
    set('#incoming', 'Stop them in two laps');
    set(
      '#pack',
      kinds
        .map((label, i) => {
          const quantity = count(i);
          return quantity
            ? `<span title="${label}">${icon(['bug', 'fast', 'tank'][i]!)} ${quantity}${quantity === game.level.pack.length ? ' ' + (i === 0 ? 'viruses' : label) : ''}</span>`
            : '';
        })
        .join(''),
    );
  }
  summary();
  if (game.phase === 'paused') board.draw(game.frame(time, selected));
}
let base: { index: number; shares: number[] } | undefined;
function split(index: number, percent: number) {
  if (base?.index !== index) base = { index, shares: game.shares };
  game.shares = redistribute(base.shares, index, percent);
  selected = index;
  refresh();
}
function select(index: number) {
  selected = index;
  refresh();
}
roster.forEach((row, i) => {
  row.querySelector('button')!.onclick = () => select(i);
  const slider = row.querySelector('input')!;
  slider.oninput = () => split(i, slider.valueAsNumber);
  slider.onchange = () => tune([330 + slider.valueAsNumber * 4]);
});
$('#split').onclick = () => {
  base = undefined;
  game.shares = equalShares();
  tune([330, 495]);
  refresh();
};
canvas.onclick = (e) => {
  const bounds = canvas.getBoundingClientRect();
  const i = board.hit((e.clientX - bounds.left) / bounds.width, (e.clientY - bounds.top) / bounds.height);
  if (i >= 0 && i < models.length) select(i);
};
function play() {
  if (game.phase === 'ready') {
    game.start();
    tune([330, 440, 660]);
  } else if (game.phase === 'playing') game.phase = 'paused';
  else if (game.phase === 'paused') game.phase = 'playing';
  refresh();
}
button.onclick = play;
$('#speed').onclick = () => {
  speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
  refresh();
};
$('#sound').onclick = () => {
  toggleSound();
  $('#sound').innerHTML = icon(audible ? 'sound' : 'mute');
  $('#sound').title = audible ? 'Mute sound' : 'Enable sound';
  $('#sound').setAttribute('aria-label', $('#sound').title);
};

function modal(title: string, contents: string, actions: [string, () => void][], canDismiss = true) {
  resume = game.phase === 'playing';
  if (resume) play();
  dialog.innerHTML = `<h2 id="modalHeading">${title}</h2>${contents}<footer></footer>`;
  let chosen = false;
  for (const [label, action] of actions) {
    const control = document.createElement('button');
    control.textContent = label;
    control.onclick = () => {
      chosen = true;
      dialog.close();
      action();
    };
    $('dialog footer').append(control);
  }
  dialog.oncancel = (e) => {
    if (!canDismiss) e.preventDefault();
    else closeModal();
  };
  // Chrome closes a dialog on a second Escape even when cancel is prevented. A report needs an answer.
  dialog.onclose = () => {
    if (canDismiss || chosen) return;
    dialog.showModal();
    $('dialog footer button:last-child').focus();
  };
  dialog.showModal();
  $('dialog footer button:last-child').focus();
}
function closeModal() {
  if (resume && game.phase === 'paused') play();
}
function reset() {
  base = undefined;
  game = new Game(models);
  selected = 0;
  speed = 1;
  debt = 0;
  refresh();
}
$('#reset').onclick = () =>
  modal('Restart siege?', '<p>Return to wave 1 with a full core and reset all stats.</p>', [
    ['Cancel', closeModal],
    ['Restart', reset],
  ]);
$('#guide').onclick = () =>
  modal(
    'How to play',
    `
  <p>Stop viruses before they finish <b>two laps</b> of the eight islands. A glowing rim marks the second lap. Each escape costs one heart. Survive <b>six waves</b> with at least one heart left.</p>
  <p><b>Move compute anytime.</b> Drag any slider. The other shares adjust proportionally to keep the total at 100%. More compute builds defenses and boosts firing speed and damage. Zero switches a tower off.</p>
  <p>Select any tower to inspect it. Each wave brings new model releases. Green and red numbers show damage changes from release 1. Battles run locally with fictional stats. <a href="https://github.com/jakozaur/advent-of-slop-18-tower-defense#how-it-was-made" target="_blank" rel="noopener">How it was made</a></p>
  <div class="legend">${icon('bug')} Virus ${icon('fast')} Runner ${icon('tank')} Armored</div>
  <p>Use Kimi to slow runners and GLM to pierce armor. Retry a wave to compare your scores on the same attack.</p>
  <p class="keys">Space to start or pause · 1 to 8 to select · − / + to adjust your share</p>`,
    [['Got it', closeModal]],
  );
function averageShares(stats: Stats[]) {
  const sum = stats.reduce((total, s) => total + s.shareSeconds, 0);
  return percentages(
    stats.map((s) => (100 * s.shareSeconds) / sum),
    10,
  );
}
function report() {
  const lost = game.phase === 'lost';
  const won = game.phase === 'won';
  const title = lost
    ? 'Core breached'
    : won
      ? 'Siege repelled!'
      : `Wave ${game.wave + 1} ${game.leaked ? 'survived' : 'cleared'}`;
  const next = lost ? undefined : waves[game.wave + 1];
  const lastKills = game.previous?.reduce((sum, s) => sum + s.kills, 0);
  const actions: [string, () => void][] = [
    [
      'Retry wave',
      () => {
        game.prepare(true);
        refresh();
      },
    ],
    [
      won || lost ? 'New game' : `Plan wave ${game.wave + 2}`,
      won || lost
        ? reset
        : () => {
            game.prepare(false);
            refresh();
          },
    ],
  ];
  if (lost) actions.reverse();
  const averages = averageShares(game.stats);
  const oldShares = game.previous && averageShares(game.previous);
  const compare = (current: string | number, prior?: string | number) =>
    `<td>${prior == null ? '' : `<span class="prior">${prior} → </span>`}${current}</td>`;
  const records = game.stats
    .map((s, i) => {
      const prior = game.previous?.[i];
      const pct = next ? next.power[i]! - 100 : 0;
      return `<tr><th style="color:${models[i]!.color}">${models[i]!.name}</th>
      ${compare(averages[i]!.toFixed(1) + '%', oldShares ? oldShares[i]!.toFixed(1) + '%' : undefined)}
      ${compare(Math.round(s.damage), prior && Math.round(prior.damage))}
      ${compare(s.kills, prior?.kills)}
      ${next ? `<td class="${pct > 0 ? 'up' : 'down'}">${pct > 0 ? '+' : ''}${pct}%</td>` : `<td>${game.totalKills[i]!}</td>`}</tr>`;
    })
    .join('');
  tune(lost ? [330, 278, 220, 110] : [440, 550, 660, 880]);
  modal(
    title,
    `
    <p>${won ? `Your core survived with <b>${game.lives}/${core} hearts</b> and ${game.kills} total kills.<br>` : ''}
      ${won ? '' : `<b>${game.lives}/${core} hearts</b> · `}<b>${game.cleared} kills</b> · ${game.leaked} escaped
      ${lastKills == null ? '' : `<br>${lastKills} kills last attempt · Old → new`}</p>
    <table><thead><tr><th>Model</th><th>Avg. share</th><th>Damage</th><th>Kills</th><th>${next ? 'Next release' : 'Total kills'}</th></tr></thead><tbody>${records}</tbody></table>
    <p>${game.leaked ? `Retry wave ${game.wave + 1} with ${game.lives + game.leaked}/${core} hearts. ` : ''}${lost ? 'Try moving compute to a stronger defense.' : next ? 'Next release shows damage vs. release 1.' : 'Play again to improve your score.'}</p>`,
    actions,
    false,
  );
}
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.ctrlKey || e.altKey || e.metaKey) return;
  if (
    e.code === 'Space' &&
    !(e.target instanceof HTMLButtonElement && e.target !== button) &&
    !e.composedPath().some((node) => node instanceof HTMLElement && node.tagName === 'ADVENT-BADGE')
  ) {
    e.preventDefault();
    if (!e.repeat) play();
  } else if (e.key === 'Escape' && game.phase === 'playing') play();
  else if (/^[1-8]$/.test(e.key)) select(Number(e.key) - 1);
  else if (['+', '=', '-'].includes(e.key)) split(selected, game.shares[selected]! + (e.key === '-' ? -1 : 1));
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden && game.phase === 'playing') play();
  last = performance.now();
});
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let lastHud = 0;
let lastDraw = -Infinity;
function animate(now: number) {
  const dt = Math.max(0, Math.min(0.12, (now - last) / 1000));
  last = now;
  if (game.phase === 'playing') {
    debt += dt * speed;
    const before = game.kills;
    const lives = game.lives;
    while (debt >= step) {
      game.tick();
      debt -= step;
      if (game.phase !== 'playing') break;
    }
    const newest = game.shots.at(-1);
    if (newest && newest.age < dt * speed) shot(newest.from);
    if (game.kills > before) pop();
    if (game.lives < lives) tune([185, 110]);
    if (now - lastHud > 100 || game.phase !== 'playing') {
      summary();
      lastHud = now;
    }
    if (game.phase !== 'playing') {
      debt = 0;
      board.draw(game.frame(time, selected));
      report();
    }
  }
  if (!dialog.open && game.phase !== 'paused') {
    const active = game.phase === 'playing';
    if (active || !reduceMotion.matches) time += dt * (active ? speed : 1);
    if (active || now - lastDraw >= 1000 / 24) {
      lastDraw = now;
      board.draw(game.frame(time, selected));
    }
  }
  requestAnimationFrame(animate);
}
refresh();
requestAnimationFrame(animate);
