// audio.js — suara Kebun Warna Pak Beni, disintesis WebAudio saja.
// Tanpa file suara eksternal: tiap efek adalah osilator pendek dengan
// amplop volume, plus melodi kecil saat hari berganti.
let audioCtx = null;
let muted = false;

function ctx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  return audioCtx;
}

export function setMuted(value) {
  muted = !!value;
}

export function isMuted() {
  return muted;
}

/** Satu nada pendek: frekuensi, durasi detik, bentuk gelombang, volume. */
export function tone(freq, dur, type, vol) {
  if (muted) return;
  const ac = ctx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type || 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur + 0.02);
}

export function playPlant() {
  tone(320, 0.12, 'triangle', 0.14);
  setTimeout(() => tone(420, 0.1, 'triangle', 0.1), 70);
}

export function playWater() {
  const ac = ctx();
  if (muted || !ac) return;
  for (let i = 0; i < 6; i++) {
    setTimeout(() => tone(900 + Math.random() * 500, 0.06, 'sine', 0.05), i * 45);
  }
}

export function playHarvest() {
  tone(523, 0.1, 'square', 0.08);
  setTimeout(() => tone(659, 0.1, 'square', 0.08), 80);
  setTimeout(() => tone(784, 0.16, 'square', 0.08), 160);
}

export function playCoin() {
  tone(988, 0.09, 'sine', 0.12);
  setTimeout(() => tone(1319, 0.18, 'sine', 0.12), 90);
}

export function playError() {
  tone(180, 0.18, 'sawtooth', 0.07);
}

export function playDay() {
  const notes = [523, 659, 784, 1047];
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.16, 'triangle', 0.1), i * 110));
}

export function playSeason() {
  const notes = [392, 523, 659, 784, 1047, 1319];
  notes.forEach((f, i) => setTimeout(() => tone(f, 0.2, 'triangle', 0.1), i * 120));
}
