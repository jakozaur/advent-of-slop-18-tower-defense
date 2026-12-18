const soundKey = 'virus-siege-ii.sound';
let context: AudioContext | undefined;

function savedSound() {
  try {
    return localStorage.getItem(soundKey) === 'on';
  } catch {
    return false;
  }
}

export let audible = savedSound();

// Browsers require a user gesture even when the player previously enabled sound.
export function resumeSound() {
  if (!audible) return;
  context ??= new AudioContext();
  if (context.state !== 'running') void context.resume();
}

export function toggleSound() {
  audible = !audible;
  try {
    localStorage.setItem(soundKey, audible ? 'on' : 'off');
  } catch {
    // Storage can be blocked for local files. Keep the setting for this session.
  }
  resumeSound();
  tune([523, 784]);
}

function tone(hz: number, duration: number, gain: number, delay = 0, end = hz) {
  if (!audible || !context) return;
  const at = context.currentTime + delay;
  const osc = context.createOscillator();
  const amp = context.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(hz, at);
  osc.frequency.exponentialRampToValueAtTime(end, at + duration);
  amp.gain.setValueAtTime(gain, at);
  amp.gain.exponentialRampToValueAtTime(0.0001, at + duration);
  osc.connect(amp).connect(context.destination);
  osc.start(at);
  osc.stop(at + duration);
}
export function tune(notes: number[]) {
  notes.forEach((note, i) => tone(note, 0.36, 0.19, i * 0.093));
}
export function shot(index: number) {
  tone(380 + index * 94, 0.095, 0.08, 0, 110);
}
export function pop() {
  tone(160, 0.11, 0.15, 0, 530);
}
