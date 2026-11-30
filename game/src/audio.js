// Emberwild — tiny synthesised sounds. No audio files: every blip is one
// oscillator through a gain envelope, made only after the first key press
// (browsers refuse audio before a gesture) and silenced if audio is absent.
let ctx = null;

function ac() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    return ctx;
  } catch {
    return null;
  }
}

function blip(freq, dur, type, vol, slideTo) {
  const c = ac();
  if (!c || c.state === 'suspended') return;
  try {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, c.currentTime);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, c.currentTime + dur);
    g.gain.setValueAtTime(vol, c.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + dur);
    o.connect(g);
    g.connect(c.destination);
    o.start();
    o.stop(c.currentTime + dur);
  } catch {
    // Sound is garnish: a failure here must never break the game.
  }
}

export const sfx = {
  gather() { blip(520, 0.09, 'triangle', 0.12, 760); },
  build() { blip(180, 0.22, 'sine', 0.16, 320); },
  eat() { blip(660, 0.12, 'sine', 0.12, 880); },
  hurt() { blip(140, 0.25, 'sawtooth', 0.14, 70); },
  wolf() { blip(90, 0.5, 'sawtooth', 0.08, 60); },
  dawn() { blip(440, 0.4, 'sine', 0.1, 660); },
};
