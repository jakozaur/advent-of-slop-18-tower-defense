let context: AudioContext | undefined;
export let audible = false;
export function toggleSound() {
  context ??= new AudioContext();
  void context.resume();
  audible = !audible;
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
