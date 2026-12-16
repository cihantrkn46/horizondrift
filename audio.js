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

  function getStation() {
    const stations = HD_DATA.RADIO_STATIONS;
    const idx = (HD_STORAGE.getState().radioStationIndex || 0) % stations.length;
    return stations[idx];
  }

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

  let musicTimer = null, musicGain = null, trackId = null, step = 0, nextTime = 0, noise = null;

  function voice(freq, t, dur, type, vol, slideTo) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(musicGain);
    o.start(t); o.stop(t + dur);
  }

  function hit(t, dur, vol, freq) {
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = noise; f.type = 'highpass'; f.frequency.value = freq;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(f); f.connect(g); g.connect(musicGain);
    src.start(t); src.stop(t + dur);
  }

  function schedule(tr) {
    const len = 15 / tr.bpm;
    const note = (d, mult) => tr.root * mult * Math.pow(2, tr.scale[d] / 12);
    if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
    while (nextTime < ctx.currentTime + 0.15) {
      const i = step % 16, bar = Math.floor(step / 16) % 8;
      if (tr.kick[i] === 'x') voice(140, nextTime, 0.14, 'sine', 0.3, 45);
      if (tr.snare[i] === 'x') hit(nextTime, 0.1, 0.12, 1500);
      if (i % 2 === 0) {
        hit(nextTime, 0.03, 0.04, 7000);
        const b = tr.bass[i / 2];
        if (b >= 0) voice(note(b, 0.5), nextTime, len * 1.7, 'sawtooth', 0.07);
      }
      const l = tr.lead[i];
      if (l >= 0 && bar > 1) voice(note(l, bar > 5 ? 4 : 2), nextTime, len * 1.8, 'triangle', 0.09);
      nextTime += len;
      step++;
    }
  }

  function startMusic() {
    if (!HD_STORAGE.getState().settings.music || !ctx) return;
    const tr = getStation();
    if (tr.id === 'off') return stopMusic();
    if (musicTimer && trackId === tr.id) return;
    stopMusic();
    trackId = tr.id;
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.55;
    musicGain.connect(masterGain);
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate / 4, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    step = 0;
    nextTime = 0;
    musicTimer = setInterval(() => schedule(tr), 30);
  }

  function stopMusic() {
    clearInterval(musicTimer);
    musicTimer = null;
    if (musicGain) musicGain.disconnect();
    musicGain = null;
  }

  document.addEventListener('visibilitychange', () => {
    if (ctx) (document.hidden ? ctx.suspend() : ctx.resume()).catch(() => {});
  });

  function syncMusicSetting() {
    stopMusic();
    if (HD_STORAGE.getState().settings.music && isUnlocked) {
      startMusic();
    }
  }

  function cycleRadioStation() {
    const st = HD_STORAGE.getState();
    st.radioStationIndex = ((st.radioStationIndex || 0) + 1) % HD_DATA.RADIO_STATIONS.length;
    HD_STORAGE.save();
    playTap();
    syncMusicSetting();
    return getStation();
  }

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
    syncMusicSetting,
    cycleRadioStation,
    getStation
  };
})();
