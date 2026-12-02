// Synth sound effects with WebAudio: no audio files, no network. The context
// is created on the first player input, as browsers require. M toggles mute.

export function createSoundBank() {
  let context = null;
  let master = null;
  const bank = { muted: false };

  function ensureContext() {
    if (context !== null) {
      if (context.state === 'suspended') context.resume();
      return true;
    }
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return false;
    context = new AudioCtor();
    master = context.createGain();
    master.gain.value = 0.5;
    master.connect(context.destination);
    return true;
  }

  function tone(frequency, seconds, type, volume, slideTo) {
    if (bank.muted || !ensureContext()) return;
    const now = context.currentTime;
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(volume, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + seconds);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + seconds + 0.02);
  }

  function noiseBurst(seconds, volume) {
    if (bank.muted || !ensureContext()) return;
    const now = context.currentTime;
    const length = Math.max(1, Math.floor(context.sampleRate * seconds));
    const buffer = context.createBuffer(1, length, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = context.createBufferSource();
    source.buffer = buffer;
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(gain);
    gain.connect(master);
    source.start(now);
  }

  bank.collectShard = () => tone(880, 0.12, 'sine', 0.35, 1320);
  bank.nearMiss = () => tone(1560, 0.07, 'triangle', 0.22, 1900);
  bank.riskBonus = () => {
    tone(660, 0.1, 'square', 0.16);
    tone(990, 0.16, 'square', 0.14);
  };
  bank.playerHit = () => {
    tone(220, 0.3, 'sawtooth', 0.4, 55);
    noiseBurst(0.25, 0.3);
  };
  bank.dash = () => noiseBurst(0.14, 0.18);
  bank.waveClear = () => {
    tone(523, 0.12, 'triangle', 0.3);
    tone(784, 0.12, 'triangle', 0.3);
    tone(1046, 0.22, 'triangle', 0.3);
  };
  bank.gameOver = () => tone(392, 0.7, 'triangle', 0.35, 98);
  bank.extraLife = () => tone(1174, 0.25, 'sine', 0.3, 1760);
  bank.toggleMute = () => {
    bank.muted = !bank.muted;
    return bank.muted;
  };
  return bank;
}
