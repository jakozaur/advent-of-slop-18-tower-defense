import { models, names } from '../models';
import { deployment, turrets } from '../turrets';
import { disc, ring } from './actors';
import { drawDefense } from './defenses';
import { island } from './terrain';
import { glow, px } from '../territory';

const $ = <T extends HTMLElement = HTMLElement>(q: string) => document.querySelector<T>(q)!;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let sequence: number | undefined;
let level = 2,
  closeup = true,
  started = -Infinity;
const cards = models.map((m, i) => {
  const card = document.createElement('article');
  const turret = turrets[i]!;
  card.style.setProperty('--ink', m.color);
  card.innerHTML = `<h2>${names[i]}</h2><canvas width="180" height="106" aria-label="${turret.name}"></canvas><strong></strong><p></p>`;
  $('#grid').append(card);
  return { card, c: card.querySelector('canvas')!.getContext('2d')!, tile: island(m, i) };
});

const buttons = Array.from({ length: 6 }, (_, n) => {
  const b = document.createElement('button');
  b.textContent = 'L' + (n + 1);
  b.onclick = () => {
    level = n + 1;
    update();
  };
  $('.levels').append(b);
  return b;
});
$('#pair').onclick = () => {
  closeup = true;
  update();
};
$('#island').onclick = () => {
  closeup = false;
  update();
};
$('#replay').onclick = () => update('replay');

function stopSequence() {
  window.clearTimeout(sequence);
  sequence = undefined;
  $('#all').textContent = '▷ Play all';
}
$('#all').onclick = () => {
  if (sequence !== undefined) return stopSequence();
  closeup = false;
  level = 1;
  $('#all').textContent = '■ Stop';
  function next() {
    update('sequence');
    if (level === 6) return stopSequence();
    sequence = window.setTimeout(
      () => {
        level++;
        next();
      },
      level === 1 ? 950 : 2300,
    );
  }
  next();
};

function update(mode: 'select' | 'replay' | 'sequence' | 'initial' = 'select') {
  if (mode !== 'sequence') stopSequence();
  started = mode === 'initial' || level === 1 || (reduced.matches && mode === 'select') ? -Infinity : performance.now();
  buttons.forEach((b, i) => b.setAttribute('aria-pressed', String(level === i + 1)));
  $('#pair').setAttribute('aria-pressed', String(closeup));
  $('#island').setAttribute('aria-pressed', String(!closeup));
  $<HTMLButtonElement>('#replay').disabled = level === 1;
  $('#caption').textContent =
    level === 1
      ? 'L1 · Original tower · 5% compute for full power'
      : `L${level - 1} → L${level} · Two new turrets · ${(level - 1) * 2} total per tower · ${level * 5}% for full power`;
  cards.forEach(({ card }, i) => {
    card.querySelector('strong')!.textContent = level === 1 ? models[i]!.ability : turrets[i]!.name;
    card.querySelector('p')!.textContent = level === 1 ? models[i]!.description : turrets[i]!.origin;
  });
  paint(performance.now());
}
function paint(now: number) {
  const age = Math.max(0, (now - started) / 1000);
  const time = reduced.matches ? 0.8 : now / 1000;
  cards.forEach(({ c, tile }, i) => {
    const m = models[i]!,
      turret = turrets[i]!;
    c.clearRect(0, 0, 180, 106);
    c.save();
    c.translate(90, 53);
    const flash = (side: number) =>
      reduced.matches || age < 1.2 ? 0 : Math.max(0, 1 - ((time + (side === 1 ? 1.25 : 0) + i * 0.19) % 2.5) / 0.19);
    if (!closeup) {
      c.scale(0.88, 0.88);
      c.translate(0, 5);
      c.drawImage(tile(level), -90, -65);
      px(c, -105, -8, 210, 16, '#466688');
      px(c, -105, -6, 210, 12, '#0a1c32');
      px(c, -105, -2, 210, 4, '#66e6bd');
      drawDefense(c, m, i, {
        time,
        age,
        level,
        share: 100,
        flash: (gun, side) => (gun === level - 1 ? flash(side) : 0),
      });
    } else if (level === 1) {
      c.scale(1.7, 1.7);
      c.translate(0, 24);
      disc(c, 0, 0, 24, 6, m.biome.ground[0]);
      m.drawTower(c, { time, compute: 1, fire: flash(-1), selected: false, aimX: 0, aimY: 0 });
    } else {
      for (const side of [-1, 1] as const) {
        c.save();
        c.translate(side * 45, 32);
        c.scale(4, 4);
        const build = deployment(age, side);
        glow(c, 0, -8, 12, m.color, 0.13);
        disc(c, 0, 1, 11, 3, '#040c19');
        ring(c, 0, 1, 10, 3, m.color, 3, time);
        if (build > 0) turret.draw(c, { side, tier: level, build, time, active: true, fire: flash(side) });
        c.restore();
      }
    }
    c.restore();
  });
}
let last = 0;
function animate(now: number) {
  if (now - last > 1000 / 30 && (!reduced.matches || now - started < 1900)) {
    paint(now);
    last = now;
  }
  requestAnimationFrame(animate);
}
update('initial');
requestAnimationFrame(animate);
