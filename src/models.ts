import astra from './territories/astra';
import fable from './territories/fable';
import grok from './territories/grok';
import kimi from './territories/kimi';
import deepseek from './territories/deepseek';
import mistral from './territories/mistral';
import glm from './territories/glm';
import neon from './territories/neon';
import muse from './territories/meta';
import type { Territory } from './territory';

export const models: Territory[] = [fable, grok, kimi, deepseek, mistral, glm, neon, muse, astra];
export const names = [
  'Claude Fable 5.2',
  'Grok 4.7',
  'Kimi K3',
  'DeepSeek V4.1 Flash',
  'Mistral 5 Flash',
  'GLM 5.3',
  'Gemini 4 Neon',
  'Meta Muse Ember 1.1',
  'Codex Astra',
];
