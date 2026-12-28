/** Short sounds made by the browser itself, nothing has to be downloaded. */

let audio = null;

const context = () => {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  if (audio.state === 'suspended') audio.resume();
  return audio;
};

const play = ({ type, from, to = from, volume, seconds }) => {
  try {
    const { currentTime: now, destination } = context();
    const tone = audio.createOscillator();
    const loudness = audio.createGain();
    tone.type = type;
    tone.frequency.setValueAtTime(from, now);
    tone.frequency.exponentialRampToValueAtTime(to, now + seconds);
    loudness.gain.setValueAtTime(volume, now);
    loudness.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    tone.connect(loudness);
    loudness.connect(destination);
    tone.start(now);
    tone.stop(now + seconds);
  } catch (error) {
    // No sound on this device: the game goes on without it
  }
};

export const playEngine = () =>
  play({ type: 'sawtooth', from: 120, to: 350, volume: 0.15, seconds: 1.5 });
export const playRedLight = () => play({ type: 'sine', from: 400, volume: 0.2, seconds: 0.5 });
export const playGreenLight = () => play({ type: 'sine', from: 800, volume: 0.2, seconds: 0.8 });
export const playShot = () =>
  play({ type: 'square', from: 320, to: 60, volume: 0.08, seconds: 0.12 });
export const playDefeat = () =>
  play({ type: 'sawtooth', from: 300, to: 60, volume: 0.15, seconds: 0.8 });
