import fable from './comics/fable';
import grok from './comics/grok';
import kimi from './comics/kimi';
import deepseek from './comics/deepseek';
import mistral from './comics/mistral';
import glm from './comics/glm';
import neon from './comics/neon';
import muse from './comics/meta';
import astra from './comics/astra';
import { models } from './models';
import { kits } from './game';

interface Lines {
  english: string[];
  local?: { text: string; translation: string }[];
}
export const scripts: Lines[] = [fable, grok, kimi, deepseek, mistral, glm, neon, muse, astra];
const cast = [6, 4, 0, 1, 2, 7, 5, 8, 3];
export function dialogue(i: number, turn: number) {
  const lines = scripts[i]!,
    kit = kits[i]!,
    local = lines.local;
  const offset = i === 4 ? 0 : i === 2 ? 1 : i === 3 ? 2 : 3;
  if (local && turn % 4 === offset) {
    const choices = [...local, kit.local!];
    return { ...choices[Math.floor(turn / 4) % choices.length]!, lang: kit.local!.lang };
  }
  const english = [...lines.english, ...kit.pleas];
  const k = turn - (local ? Math.ceil((turn - offset) / 4) : 0);
  return { text: english[k % english.length]!, translation: '', lang: 'en' };
}

export function comicStrip(strip: HTMLElement, select: (i: number) => void) {
  let cursor = 0;
  let age = 0;
  const phone = matchMedia('(max-width:640px)');
  const visits = cast.map(() => 0);
  const buttons = [...strip.querySelectorAll<HTMLButtonElement>('.frame')];
  function next() {
    age = 0;
    for (const [index, button] of buttons.entries()) {
      button.hidden = index === 1 && phone.matches;
      if (button.hidden) continue;
      const i = cast[cursor++ % cast.length]!,
        m = models[i]!;
      const { text, translation, lang } = dialogue(i, visits[i]!++);
      button.onclick = () => select(i);
      button.style.setProperty('--color', m.color);
      button.querySelector('.actor')!.textContent = m.name;
      const bubble = button.querySelector<HTMLElement>('.speech')!;
      bubble.textContent = text;
      bubble.lang = lang;
      button.querySelector('small')!.textContent = translation;
      const ctx = button.querySelector('canvas')!.getContext('2d')!;
      ctx.clearRect(0, 0, 44, 60);
      ctx.save();
      ctx.translate(22, 53);
      m.drawTower(ctx, { time: 0.25, selected: false, compute: 4, aimX: 12, aimY: 0, fire: 0 });
      ctx.restore();
    }
  }
  phone.addEventListener('change', next);
  next();
  return {
    next,
    tick(dt: number, reduce: boolean) {
      age += dt;
      if (age >= 7) next();
      strip.style.opacity = String(reduce ? 1 : Math.min(1, age * 3, (7 - age) * 3));
    },
  };
}
