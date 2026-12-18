import '@fontsource/jersey-10/latin-400.css';
import '@fontsource/barlow/latin-500.css';
import '@fontsource/barlow/latin-700.css';
import './style.css';
import { comicStrip } from './comics';
import { deployment, turrets } from './turrets';
import { createBoard } from './board';
import { Game, core, kinds, waves, step, kits, cap, fullScan, cloakCount } from './game';
import { equalShares, redistribute, sliderPosition, shareAtPosition } from './compute';
import { models, names } from './models';
import { icon } from './icons';
import { audible, resumeSound, toggleSound, tune, pop, shot } from './sound';

const $ = <T extends HTMLElement = HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
let game = new Game(models);
let selected = 0;
let speed = 1;
let time = 0;
let debt = 0;
let last = performance.now();
const levels = models.map(() => 1);
const ages = models.map(() => Infinity);
let transition = 1;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');

const rows = models
  .map(
    (m, i) => `
  <div class="model" style="--accent:${m.color}">
    <button class="select" aria-label="Inspect ${names[i]}">
      <canvas width="42" height="60"></canvas>
      <span class="identity"><span class="name"><span class="short">${m.name}</span><span class="long">${names[i]}</span></span><span class="power"></span><small></small></span>
    </button>
    <output for="share-${i}"></output>
    <div class="dial"><input id="share-${i}" aria-label="${m.name} compute" type="range" min="0" max="100" step="0.01">
      <div class="scale"><button class="need" type="button"></button><i class="scan-mark"></i></div>
    </div><div class="progress"><i></i></div>
  </div>`,
  )
  .join('');

$('#app').innerHTML = `
  <header>
    <h1>${icon('shield')}<span>VIRUS <em>SIEGE II</em></span></h1>
    <div class="tools">
      <button id="guide">${icon('book')} How to play</button>
      <button id="sound"></button>
      <button id="reset" title="Restart game" aria-label="Restart game">${icon('reset')}</button>
    </div>
  </header>
  <div class="game">
    <section class="field panel">
      <div class="status">
        <div>${icon('flag')}<span>Wave</span><strong id="wave"></strong></div>
        <div title="GPU racks online">${icon('rack')}<span>GPU racks</span><strong id="core" role="status"></strong></div>
        <div>${icon('skull')}<span>Kills</span><strong id="kills"></strong></div>
        <div class="points"><span>Score</span><strong id="score" aria-label="Score"></strong></div>
        <div class="speed"><button id="speed" title="Change speed">1×</button></div>
      </div>
      <div class="map"><canvas id="board" role="img" aria-label="One fixed route through nine towers. Each moves one stop between waves."></canvas>
      </div>
      <div class="command">
        <div class="enemy"><small id="incoming"></small><div id="pack"></div></div>
        <div class="launch"><button id="hold"></button><button id="go" class="primary"></button></div>
        <div id="combat" hidden><canvas id="pair" width="46" height="26" hidden></canvas><div id="event"></div></div>
      </div>
      <div id="comic">${[0, 1].map(() => '<button class="frame"><canvas width="44" height="60"></canvas><span class="speech-wrap"><b class="actor"></b><span class="bubble"><span class="speech"></span><small></small></span></span></button>').join('')}</div>
      <div id="telemetry" hidden>
        <div><small>Defense power</small><strong id="load"></strong><div id="guns"></div></div>
        <div><small id="upgrade"></small><strong id="percent"></strong><div id="bar"><i></i></div></div>
      </div>
      <section id="detail" aria-label="Tower details"></section>
    </section>
    <aside class="panel">
      <div class="bank">
        <div class="budget">${icon('chip')}<h2>Compute</h2><b class="total">100%</b><button id="split">Split evenly</button></div>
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
const comics = comicStrip($('#comic'), select);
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
function shortage(down: number) {
  return `Starved ${down < 1 ? '<1' : Math.round(down)}% down`;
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
  if ($('#core').dataset.lives !== String(game.lives)) {
    $('#core').dataset.lives = String(game.lives);
    $('#core').setAttribute('aria-label', `${game.lives} of ${core} GPU racks online`);
  }
  set('#core', `${game.lives}<span>/${core}</span>`);
  set('#kills', String(game.kills));
  set('#score', game.score.toLocaleString('en-US'));
  const scanner = models[game.scanner]!.name;
  const target = fullScan(game.wave);
  const tip = $('#tip');
  tip.classList.toggle('scanning', game.scanning);
  tip.classList.toggle('funded', game.scanning && game.scanReady);
  if (game.finished) {
    set(
      '#tip',
      game.phase === 'won'
        ? `Victory bonus +${game.victoryBonus.toLocaleString('en-US')} points`
        : game.missed
          ? `${game.missed} cloaked viruses slipped past ${scanner}.`
          : 'All GPU racks are offline.',
    );
  } else if (game.scanning) {
    set(
      '#tip',
      game.scanReady
        ? `Hold ${scanner} at ${target}%+ until the scan ends.`
        : `Raise ${scanner} to ${target}% to reveal cloaked viruses.`,
    );
  } else if (game.wave) {
    set(
      '#tip',
      game.missed
        ? `${game.missed} slipped past the scan. Reassign compute.`
        : 'Scan done. Tap orange dots to power turrets.',
    );
  } else
    set(
      '#tip',
      game.phase === 'ready' ? 'Drag to split. Each level needs 5%.' : 'Spare compute trains the next revision.',
    );
  const scanLabel = `${scanner} scan ${game.revealed}/${cloakCount} · ${target}%${game.scanReady ? ' ✓' : ' needed'}`;
  $('#incoming').classList.toggle('scanning', game.scanning);
  $('#incoming').classList.toggle('funded', game.scanning && game.scanReady);
  if (game.scanning && transition === 1) set('#incoming', scanLabel);
  const stats = game.stats[selected]!;
  for (const [i, row] of roster.entries()) {
    const t = game.towers[i]!,
      p = game.power(i);
    const active = game.phase === 'playing';
    const starved = active && p.starved;
    const marker = row.querySelector<HTMLButtonElement>('.need')!;
    if (marker.dataset.need !== String(p.need)) {
      marker.dataset.need = String(p.need);
      marker.style.left = sliderPosition(p.need) + '%';
      marker.title = `${names[i]} needs ${p.need}% for full power`;
      marker.setAttribute('aria-label', `Give ${names[i]} ${p.need}% for full power`);
    }
    if (!marker.dataset.pointer) marker.disabled = game.finished || game.shares[i]! >= p.need;
    const scannerRow = game.scanning && i === game.scanner;
    row.classList.toggle('scanner', scannerRow);
    row.classList.toggle('funded', scannerRow && game.scanReady);
    row.classList.toggle('starved', starved);
    row.classList.toggle('upgraded', active && ages[i]! < 1.8);
    row.classList.toggle(
      'firing',
      game.shots.some((s) => s.from === i),
    );
    const status = game.finished
      ? `${game.totalKills[i]} kill${game.totalKills[i] === 1 ? '' : 's'}`
      : starved
        ? shortage(p.shortfall)
        : active && p.busy
          ? `Inference ${p.fire}%`
          : game.shares[i] === 0
            ? 'Offline'
            : t.level === cap
              ? 'Max level'
              : active
                ? 'Training'
                : 'Ready';
    const label = row.querySelector('small')!;
    if (label.textContent !== status) label.textContent = status;
    const progress = row.querySelector<HTMLElement>('.progress')!;
    progress.querySelector<HTMLElement>('i')!.style.width = p.percent + '%';
    progress.title =
      t.level === cap
        ? 'Maximum level'
        : `Training L${t.level + 1} · ${p.percent}% · ${p.eta ? p.eta + 's' : 'paused'}`;
    const level = row.querySelector<HTMLElement>('.power')!;
    if (level.dataset.level !== String(t.level) || level.dataset.off !== String(!game.shares[i])) {
      level.textContent = 'L' + t.level;
      level.dataset.level = String(t.level);
      level.dataset.off = String(!game.shares[i]);
      const ctx = row.querySelector('canvas')!.getContext('2d')!;
      ctx.clearRect(0, 0, 42, 60);
      ctx.save();
      ctx.translate(21, 53);
      models[i]!.drawTower(ctx, {
        time: 0.5,
        compute: game.shares[i] ? t.level : 0,
        selected: false,
        fire: 0,
        aimX: 0,
        aimY: 0,
      });
      ctx.restore();
    }
  }
  const i = selected,
    t = game.towers[i]!,
    p = game.power(i);
  const load = p.starved
    ? shortage(p.shortfall)
    : `${t.level > 1 ? 2 * (t.level - 1) + ' turrets' : 'Base tower'} · ${p.need}% for full power`;
  const eta = p.eta === null ? 'paused' : p.eta + 's';
  set('#load', p.busy ? `${p.fire}% / ${p.need}%` : 'No targets');
  $('#load').classList.toggle('down', p.starved);
  set(
    '#guns',
    Array.from(
      { length: t.level },
      (_, k) => `<i><b style="width:${Math.max(0, Math.min(1, p.fire / 5 - k)) * 100}%"></b></i>`,
    ).join(''),
  );
  set('#upgrade', t.level === cap ? 'Fully upgraded' : `${models[i]!.name} · training L${t.level + 1}`);
  set('#percent', `${p.percent}%`);
  $('#bar i').style.width = p.percent + '%';
  set('#towerState', `Stop ${game.positions.indexOf(i) + 1} · ${load}`);
  set(
    '#training',
    t.level === cap
      ? 'Maximum level'
      : `L${t.level + 1} +2 turrets · ${Math.floor(t.progress)}/${p.cost} · ${eta} · ${kits[i]!.upgrade(t.level + 1)}`,
  );
  set('#infer', `${p.fire}% inference · ${Number(p.spare.toFixed(1))}% ${t.level === cap ? 'spare' : 'training'}`);
  const damage = game.finished ? game.totalDamage[i]! : stats.damage;
  const kills = game.finished ? game.totalKills[i]! : stats.kills;
  set(
    '#results',
    `<span><b>${Math.round(damage)}</b> damage</span> <span><b>${kills}</b> kill${kills === 1 ? '' : 's'}</span>`,
  );
  if (game.finished) {
    set('#infer', 'Campaign totals');
    set('#training', `Final level ${t.level} · ${2 * (t.level - 1)} turrets`);
    set('#incoming', `Final score ${game.score.toLocaleString('en-US')}`);
    set('#pack', game.phase === 'won' ? 'Siege repelled!' : 'All racks offline');
  } else if (game.phase !== 'ready') {
    const latest = ages.indexOf(Math.min(...ages));
    const level = levels[latest]!;
    const upgrading = ages[latest]! < 2;
    $('#combat').style.color = upgrading ? models[latest]!.color : '';
    const pair = $<HTMLCanvasElement>('#pair');
    pair.hidden = !upgrading;
    if (upgrading) {
      const c = pair.getContext('2d')!;
      c.clearRect(0, 0, pair.width, pair.height);
      const turret = turrets[latest]!;
      pair.title = turret.name;
      for (const side of [-1, 1] as const) {
        const build = reduceMotion.matches ? 1 : deployment(ages[latest]!, side);
        if (!build) continue;
        c.save();
        c.translate(23 + side * 11, 22);
        turret.draw(c, { side, tier: level, build, time, active: true, fire: 0 });
        c.restore();
      }
    }
    set(
      '#event',
      upgrading
        ? `<small>${models[latest]!.name} · L${level - 1} → L${level}</small>+2 turrets`
        : `<small>Wave ${game.wave + 1}</small>${game.stats.reduce((n, st) => n + st.kills, 0)} / ${game.level.pack.length} kills`,
    );
    if (!game.scanning)
      set(
        '#incoming',
        game.wave
          ? `Scan ${game.revealed}/${cloakCount} · ${game.spawned}/${game.level.pack.length} spawned`
          : `${game.spawned}/${game.level.pack.length} spawned`,
      );
    set('#pack', `${icon('bug')} ${game.enemies.length} active <span>${game.leaked} escaped</span>`);
  }
}
function showCountdown() {
  const hold = $('#hold');
  hold.title = game.countdownPaused ? 'Resume countdown' : 'Pause countdown';
  hold.setAttribute('aria-label', hold.title);
  hold.classList.toggle('held', game.countdownPaused);
  set('#hold', icon(game.countdownPaused ? 'play' : 'pause'));
  set('#go', `${game.countdownPaused ? '' : icon('play')}Start now <span id="countdown">${game.countdown}s</span>`);
}
function refresh() {
  set('#wave', `${game.wave + 1}<span>/${waves.length}</span>`);
  set('#speed', String(speed) + '×');
  const amounts = game.shares;
  const bar = $('#supply');
  roster.forEach((row, i) => {
    const amount = amounts[i]!;
    const slider = row.querySelector('input')!;
    const position = sliderPosition(amount);
    slider.disabled = game.finished;
    slider.valueAsNumber = position;
    const scan = i === game.scanner && game.scanning;
    slider.setAttribute('aria-valuetext', amount + ' percent');
    if (scan) row.style.setProperty('--target', `${sliderPosition(fullScan(game.wave))}%`);
    slider.style.setProperty('--position', position + '%');
    row.querySelector('output')!.value = amount + '%';
    (bar.children[i] as HTMLElement).style.flex = String(amount);
    row.classList.toggle('off', !amount);
    row.classList.toggle('active', selected === i);
    row.querySelector('.select')!.setAttribute('aria-pressed', String(selected === i));
    row
      .querySelector('.select')!
      .setAttribute('aria-label', `Inspect ${names[i]}, ${models[i]!.ability}, ${amount}% compute`);
  });
  const m = models[selected]!;
  $('#detail').style.setProperty('--accent', m.color);
  set(
    '#detail',
    `<div class="readout"><h3>${names[selected]}<small id="towerState"></small></h3><p><b>${m.ability}.</b> ${m.description}</p><small id="training"></small></div><div class="metrics"><div id="results"></div><small id="infer"></small></div>`,
  );
  const ready = game.phase === 'ready';
  $('#comic').hidden = !ready;
  $('#telemetry').hidden = ready || game.finished;
  $('#hold').hidden = !ready;
  $('.launch').hidden = game.phase === 'playing';
  $('#combat').hidden = game.phase !== 'playing';
  $<HTMLButtonElement>('#split').disabled = game.finished;
  $<HTMLButtonElement>('#speed').disabled = game.finished;

  if (ready) {
    showCountdown();
    set('#incoming', transition < 1 ? 'Towers advance one stop' : 'Defend the data center');
    const count = (i: number) => game.level.pack.split(String(i)).length - 1;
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
  } else if (game.finished) set('#go', 'New game');
  summary();
}
let base: { index: number; shares: number[] } | undefined;
function split(index: number, percent: number) {
  if (game.finished) return;
  lastTap = undefined;
  if (base?.index !== index) base = { index, shares: game.shares };
  game.shares = redistribute(base.shares, index, percent);
  selected = index;
  refresh();
}
function fund(index: number) {
  const need = game.power(index).need;
  if (game.finished || game.shares[index]! >= need) return;
  base = undefined;
  split(index, need);
  tune([390, 520]);
}

let lastTap: { index: number; target: EventTarget | null; time: number } | undefined;
function inspect(index: number, event: MouseEvent) {
  // Touch browsers can send two separate clicks with no dblclick event.
  const double =
    lastTap?.index === index &&
    lastTap.target === event.currentTarget &&
    (event.detail === 2 || event.timeStamp - lastTap.time <= 400);
  select(index);
  if (!event.detail) return;
  if (double) fund(index);
  else lastTap = { index, target: event.currentTarget, time: event.timeStamp };
}
function select(index: number) {
  lastTap = undefined;
  selected = index;
  refresh();
}
roster.forEach((row, i) => {
  const modelButton = row.querySelector<HTMLButtonElement>('.select')!;
  modelButton.title = 'Select to inspect. Double-click to restore full firing power.';
  modelButton.onclick = (event) => inspect(i, event);
  const slider = row.querySelector('input')!;
  // Keep the thumb draggable even when it nearly overlaps the dotted marker.
  const marker = row.querySelector<HTMLButtonElement>('.need')!;
  let startX = 0,
    dragged = false;
  marker.onpointerdown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    dragged = false;
    startX = event.clientX;
    marker.dataset.pointer = String(event.pointerId);
    marker.setPointerCapture(event.pointerId);
  };
  marker.onpointermove = (event) => {
    if (!marker.hasPointerCapture(event.pointerId)) return;
    if (!dragged && Math.abs(event.clientX - startX) < 4) return;
    dragged = true;
    const scale = marker.parentElement!.getBoundingClientRect();
    split(i, shareAtPosition((100 * (event.clientX - scale.left)) / scale.width));
  };
  marker.onlostpointercapture = () => {
    delete marker.dataset.pointer;
    marker.disabled = game.finished || game.shares[i]! >= game.power(i).need;
  };
  marker.onclick = (event) => {
    if (event.detail && dragged) return;
    fund(i);
    slider.focus({ preventScroll: true });
  };
  slider.oninput = () => split(i, shareAtPosition(slider.valueAsNumber));
  slider.onchange = () => tune([330 + game.shares[i]! * 4]);

  // Native range steps are in track coordinates. Nudge the actual allocation instead.
  const nudge = (direction: number, fine: boolean) => split(i, game.shares[i]! + direction * (fine ? 0.1 : 0.5));
  slider.onkeydown = (event) => {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!['ArrowLeft', 'ArrowDown', 'ArrowRight', 'ArrowUp'].includes(event.key)) return;
    event.preventDefault();
    nudge(event.key === 'ArrowRight' || event.key === 'ArrowUp' ? 1 : -1, event.shiftKey);
  };
  slider.addEventListener(
    'wheel',
    (event) => {
      if (document.activeElement !== slider || event.ctrlKey || event.metaKey) return;
      const delta = event.deltaY || event.deltaX;
      if (!delta) return;
      event.preventDefault();
      nudge(-Math.sign(delta), event.shiftKey);
    },
    { passive: false },
  );
});
$('#split').onclick = () => {
  base = undefined;
  lastTap = undefined;
  game.shares = equalShares();
  tune([330, 495]);
  refresh();
};
canvas.onclick = (e) => {
  const bounds = canvas.getBoundingClientRect();
  const i = board.hit((e.clientX - bounds.left) / bounds.width, (e.clientY - bounds.top) / bounds.height);
  if (i >= 0 && i < models.length) inspect(i, e);
  else lastTap = undefined;
};
function play() {
  if (game.phase !== 'ready') return;
  transition = 1;
  game.start();
  tune([330, 440, 660]);
  refresh();
}
function toggleCountdown() {
  if (game.phase !== 'ready') return;
  game.toggleCountdown();
  showCountdown();
}
$('#hold').onclick = toggleCountdown;
button.onclick = () => (game.finished ? reset() : play());
$('#speed').onclick = () => {
  speed = speed === 1 ? 2 : speed === 2 ? 3 : 1;
  refresh();
};
function updateSoundButton() {
  const button = $('#sound');
  button.innerHTML = icon(audible ? 'sound' : 'mute');
  button.title = audible ? 'Mute sound' : 'Enable sound';
  button.setAttribute('aria-label', button.title);
}
updateSoundButton();
if (audible) {
  document.addEventListener('click', resumeSound, { once: true, capture: true });
  document.addEventListener('keydown', resumeSound, { once: true, capture: true });
}
$('#sound').onclick = () => {
  toggleSound();
  updateSoundButton();
};

function modal(title: string, contents: string, actions: [string, (() => void)?][]) {
  if (game.phase === 'playing') contents = '<p class="warning">The wave continues while this is open.</p>' + contents;
  dialog.innerHTML = `<h2 id="modalHeading">${title}</h2>${contents}<footer></footer>`;
  for (const [label, action] of actions) {
    const control = document.createElement('button');
    control.textContent = label;
    control.onclick = () => {
      dialog.close();
      action?.();
    };
    $('dialog footer').append(control);
  }

  dialog.showModal();
  $('dialog footer button:last-child').focus();
}
function reset() {
  lastTap = undefined;
  ages.fill(Infinity);
  levels.fill(1);
  base = undefined;
  transition = 1;
  comics.next();
  game = new Game(models);
  selected = 0;
  speed = 1;
  debt = 0;
  refresh();
}
$('#reset').onclick = () =>
  modal('Restart siege?', '<p>Return to wave 1 with all GPU racks online and reset training.</p>', [
    ['Cancel'],
    ['Restart', reset],
  ]);
$('#guide').onclick = () =>
  modal(
    'How to play',
    `
  <p>Defend the data center for <b>six waves</b>. Each virus gets one trip from the purple gate to the servers. Each breach shuts down one of your <b>${core} GPU racks</b>. Lose the last rack and the game ends.</p>
  <p>Each wave starts automatically after <b>15 seconds</b>. Pause the countdown for more time or choose <b>Start now</b>. Combat runs without pauses. You can restart the whole game, but each wave gets one attempt.</p>
  <p>Follow the arrows down, up, then down. Towers move <b>one stop forward</b> after each wave. The last tower returns to the start with its upgrades.</p>
  <p>Drag any slider, even in battle. The log scale gives small shares more room. The total stays at 100%. The tower uses <b>5% compute</b>. Each turret pair shares another 5% and alternates shots. Tap a tower or name to inspect it. <b>Double-tap or double-click</b> it to restore full firing power. You can also tap the <b>dotted line</b>. Orange means starved. The percentage down shows how much firing capacity is missing.</p>
  <p>Spare compute trains the next revision during waves. Each 1% earns one unit per second. Every release builds two turrets and improves the skill. Six is the limit. Select a tower to see its cost.</p>
  <div class="legend">${icon('bug')} Virus ${icon('fast')} Runner ${icon('tank')} Armored</div>
  <p>From wave 2, the <b>first tower scans six cloaked viruses</b>. Raise its slider to the gold mark. A lower share reveals only weaker cloaks. Once a cloak leaves stop 1, no tower can hit it. After the scan, move compute to the fight.</p>
  <p>Earn <b>100 points</b> per kill and 20 extra before halfway. Win for 2,000 more plus 100 for each GPU rack still online.</p>
  <p><a href="./gallery.html" target="_blank" rel="noopener">Model credits and turret gallery ↗</a></p>
  <p class="keys">Space to start · P to pause or resume the countdown · 1 to 9 to select · − / + to adjust your share · Focus a slider and use arrows or scroll for 0.5% steps. Hold Shift for 0.1%.</p>`,
    [['Got it']],
  );
function finishWave() {
  debt = 0;
  if (game.finished) {
    tune(game.phase === 'lost' ? [330, 278, 220, 110] : [440, 550, 660, 880]);
  } else {
    game.nextWave();
    base = undefined;
    transition = reduceMotion.matches ? 1 : 0;
    comics.next();
    tune([392, 523, 659]);
  }
  refresh();
  board.draw(game, time, selected, transition, reduceMotion.matches ? [] : ages);
}
document.addEventListener('keydown', (e) => {
  if (dialog.open || e.ctrlKey || e.altKey || e.metaKey) return;
  if (
    e.code === 'Space' &&
    !game.finished &&
    !(e.target instanceof HTMLButtonElement && e.target !== button) &&
    !e.composedPath().some((node) => node instanceof HTMLElement && node.tagName === 'ADVENT-BADGE')
  ) {
    e.preventDefault();
    if (!e.repeat) play();
  } else if (e.code === 'KeyP' && !e.repeat) toggleCountdown();
  else if (/^[1-9]$/.test(e.key)) select(Number(e.key) - 1);
  else if (['+', '=', '-'].includes(e.key)) split(selected, game.shares[selected]! + (e.key === '-' ? -1 : 1));
});
document.addEventListener('visibilitychange', () => {
  if (game.phase === 'ready') last = performance.now();
});
let lastHud = 0;
let lastDraw = -Infinity;
function animate(now: number) {
  const elapsedMs = Math.max(0, now - last);
  const dt = Math.min(0.12, elapsedMs / 1000);
  last = now;
  for (let i = 0; i < ages.length; i++) ages[i] = ages[i]! + dt;
  if (game.phase === 'playing') {
    debt += (elapsedMs / 1000) * speed;
    const before = game.kills;
    const lives = game.lives;
    while (debt >= step) {
      game.tick();
      debt -= step;
      if (game.phase !== 'playing') break;
    }
    for (const [i, t] of game.towers.entries()) {
      if (levels[i] === t.level) continue;
      levels[i] = t.level;
      ages[i] = 0;
    }
    const newest = game.shots.at(-1);
    if (newest && newest.age < dt * speed) shot(newest.from);
    if (game.kills > before) pop();
    if (game.lives < lives) tune([185, 110]);
    if (game.phase !== 'playing') {
      finishWave();
    } else if (now - lastHud > 100) {
      summary();
      lastHud = now;
    }
  } else if (!dialog.open && !document.hidden && game.phase === 'ready') {
    const before = game.countdown;
    game.advanceCountdown(elapsedMs);
    if (!game.countdown) {
      transition = 1;
      tune([330, 440, 660]);
      refresh();
    } else {
      if (before !== game.countdown) showCountdown();
      if (transition < 1) {
        transition = Math.min(1, transition + dt / 1.65);
        if (transition === 1) refresh();
      }
      comics.tick(dt, reduceMotion.matches);
    }
  }
  if (!dialog.open || game.phase === 'playing') {
    const active = game.phase === 'playing';
    if (active || !reduceMotion.matches) time += dt * (active ? speed : 1);
    if (active || transition < 1 || now - lastDraw >= 1000 / 24) {
      lastDraw = now;
      board.draw(game, time, selected, transition, reduceMotion.matches ? [] : ages);
    }
  }
  requestAnimationFrame(animate);
}
function intro() {
  modal(
    'Protect the data center',
    `<div class="intro">
      <p>Stop six waves of viruses. Each breach shuts down one GPU rack. Keep at least one online.</p>
      <div>${icon('chip')}<p><b>Allocate compute</b>Drag sliders anytime to split 100% compute among nine towers.</p></div>
      <div>${icon('bug')}<p><b>Inference powers shots</b>Towers use compute to fire automatically. Double-tap a tower or its name to restore full power.</p></div>
      <div><canvas width="42" height="60" aria-hidden="true"></canvas><p><b>Training builds defenses</b>Spare compute trains the next level during battle. Each upgrade builds two turrets.</p></div>
    </div>`,
    [['Plan wave 1 · 15s']],
  );
  const c = $<HTMLCanvasElement>('.intro canvas').getContext('2d')!;
  c.translate(21, 54);
  models[0]!.drawTower(c, { time: 0.5, compute: 2, selected: false, fire: 0, aimX: 0, aimY: 0 });
}
refresh();
// Keep the board visible behind the briefing while the planning clock is stopped.
board.draw(game, time, selected);
intro();
requestAnimationFrame(animate);
