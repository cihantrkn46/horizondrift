// Horizon Drift - Procedural Web Audio Engine (Zero External Assets, Mobile Safe)

window.HD_AUDIO = (function () {
  let ctx = null;
  let masterGain = null;
  let engineOsc = null;
  let engineSubOsc = null;
  let engineFilter = null;
  let engineGain = null;
  let driftNoise = null;
  let driftGain = null;
  let isUnlocked = false;
  let engineActive = false;

  function getStation() { return null; }


  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = 0.7;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    isUnlocked = true;
    return ctx;
  }

  function unlock() {
    const c = ensureContext();
    if (c && HD_STORAGE.getState().settings.music) {
      startMusic();
    }
  }

  function startEngine() {
    const c = ensureContext();
    if (!c || engineActive) return;
    engineActive = true;

    engineOsc = c.createOscillator();
    engineSubOsc = c.createOscillator();
    engineFilter = c.createBiquadFilter();
    engineGain = c.createGain();

    engineOsc.type = 'sawtooth';
    engineSubOsc.type = 'triangle';
    engineOsc.frequency.value = 55;
    engineSubOsc.frequency.value = 27.5;

    engineFilter.type = 'lowpass';
    engineFilter.frequency.value = 260;

    engineGain.gain.value = 0;

    engineOsc.connect(engineFilter);
    engineSubOsc.connect(engineFilter);
    engineFilter.connect(engineGain);
    engineGain.connect(masterGain);

    engineOsc.start();
    engineSubOsc.start();

    // Drift noise loop
    const bufSize = c.sampleRate;
    const noiseBuf = c.createBuffer(1, bufSize, c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;

    driftNoise = c.createBufferSource();
    driftNoise.buffer = noiseBuf;
    driftNoise.loop = true;

    const driftFilter = c.createBiquadFilter();
    driftFilter.type = 'bandpass';
    driftFilter.frequency.value = 1400;
    driftFilter.Q.value = 1.6;

    driftGain = c.createGain();
    driftGain.gain.value = 0;

    driftNoise.connect(driftFilter);
    driftFilter.connect(driftGain);
    driftGain.connect(masterGain);
    driftNoise.start();
  }

  function updateEngine(speedRatio, isNitro, isDrifting, isClassic) {
    if (!ctx || !engineActive || !engineGain) return;
    const sfxOn = HD_STORAGE.getState().settings.sfx;
    const now = ctx.currentTime;

    if (!sfxOn) {
      engineGain.gain.setTargetAtTime(0, now, 0.05);
      if (driftGain) driftGain.gain.setTargetAtTime(0, now, 0.05);
      return;
    }

    const baseFreq = isClassic ? 42 : 54;
    const maxFreq = isClassic ? 155 : 210;
    const nitroBoost = isNitro ? 42 : 0;
    // Simulated gear shift pitch curve
    const gearPhase = (speedRatio * 4.2) % 1;
    const pitch = baseFreq + speedRatio * (maxFreq - baseFreq) * 0.72 + gearPhase * 34 + nitroBoost;

    engineOsc.frequency.setTargetAtTime(pitch, now, 0.04);
    engineSubOsc.frequency.setTargetAtTime(pitch * 0.5, now, 0.04);
    engineFilter.frequency.setTargetAtTime(220 + speedRatio * 750 + (isNitro ? 500 : 0), now, 0.05);
    engineGain.gain.setTargetAtTime(0.06 + speedRatio * 0.055 + (isNitro ? 0.03 : 0), now, 0.05);

    if (driftGain) {
      driftGain.gain.setTargetAtTime(isDrifting && speedRatio > 0.2 ? 0.055 : 0, now, 0.04);
    }
  }

  function stopEngine() {
    engineActive = false;
    try {
      if (engineOsc) engineOsc.stop();
      if (engineSubOsc) engineSubOsc.stop();
      if (driftNoise) driftNoise.stop();
    } catch (e) {}
    engineOsc = null;
    engineSubOsc = null;
    driftNoise = null;
    engineGain = null;
    driftGain = null;
  }

  function playTone(freq, duration, type, volume, slideTo) {
    if (!HD_STORAGE.getState().settings.sfx) return;
    const c = ensureContext();
    if (!c) return;
    const now = c.currentTime;
    const osc = c.createOscillator();
    const g = c.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    g.gain.setValueAtTime(volume || 0.12, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + duration);
  }

  function playTap() {
    playTone(540, 0.05, 'triangle', 0.07, 680);
  }

  function playOvertake(isDrift) {
    if (isDrift) {
      playTone(523.25, 0.11, 'triangle', 0.12, 783.99);
      setTimeout(() => playTone(783.99, 0.16, 'sine', 0.12, 1046.5), 65);
    } else {
      playTone(440, 0.09, 'sine', 0.09, 660);
    }
  }

  function playNitro() {
    playTone(180, 0.35, 'sawtooth', 0.11, 520);
  }

  function playCrash() {
    if (!HD_STORAGE.getState().settings.sfx) return;
    const c = ensureContext();
    if (!c) return;
    playTone(110, 0.24, 'sawtooth', 0.18, 35);
  }

  function playReward() {
    playTone(523.25, 0.12, 'triangle', 0.12);
    setTimeout(() => playTone(659.25, 0.12, 'triangle', 0.12), 90);
    setTimeout(() => playTone(783.99, 0.22, 'triangle', 0.14), 180);
  }

  function playIntroCue() {
    if (!HD_STORAGE.getState().settings.sfx) return;
    const c = ensureContext();
    if (!c || !masterGain) return;
    const start = c.currentTime + 0.04;
    [220.0, 329.63, 440.0].forEach((frequency, index) => {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = index === 2 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(frequency, start + index * 0.11);
      gain.gain.setValueAtTime(0.0001, start + index * 0.11);
      gain.gain.linearRampToValueAtTime(index === 2 ? 0.045 : 0.028, start + index * 0.11 + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.45);
      osc.connect(gain); gain.connect(masterGain);
      osc.start(start + index * 0.11);
      osc.stop(start + 1.5);
    });
  }

  let musicTimer = null;
  let musicStep = 0;
  const musicNotes = [220, 261.63, 329.63, 293.66, 196, 246.94, 293.66, 246.94];

  function playMusicNote() {
    if (!ctx || !masterGain || !HD_STORAGE.getState().settings.music) return;
    const now = ctx.currentTime;
    const root = musicNotes[musicStep % musicNotes.length];
    musicStep++;
    [root, root * 1.25, root * 1.5].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = i === 0 ? 'triangle' : 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(i === 0 ? 0.024 : 0.010, now + 0.16);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.1);
      osc.connect(gain); gain.connect(masterGain);
      osc.start(now); osc.stop(now + 2.15);
    });
  }

  function startMusic() {
    if (!HD_STORAGE.getState().settings.music) return;
    ensureContext();
    if (!ctx || musicTimer) return;
    musicStep = 0;
    playMusicNote();
    musicTimer = window.setInterval(playMusicNote, 1900);
  }

  function stopMusic() {
    if (musicTimer) window.clearInterval(musicTimer);
    musicTimer = null;
  }

  function syncMusicSetting() {
    stopMusic();
    if (HD_STORAGE.getState().settings.music && isUnlocked) startMusic();
  }

  function cycleRadioStation() { return null; }

  return {
    unlock,
    startEngine,
    updateEngine,
    stopEngine,
    playTap,
    playOvertake,
    playNitro,
    playCrash,
    playReward,
    playIntroCue,
    syncMusicSetting,
    cycleRadioStation,
    getStation
  };
})();
