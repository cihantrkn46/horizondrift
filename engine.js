// Horizon Drift - Gameplay Physics, Traffic, Drift-Overtake & Particle Engine

window.HD_ENGINE = (function () {
  const SEGMENT_LEN = 200;
  const TRACK_SEGMENTS = 1200;
  const TRAFFIC_COLORS = ['#ef4444', '#3b82f6', '#eab308', '#10b981', '#f97316', '#cbd5e1', '#8b5cf6'];

  let canvas = null;
  let ctx = null;
  let rafId = null;
  let running = false;
  let paused = false;

  // Race config
  let activeSeason = null;
  let activeRoad = null;
  let activeCar = null;
  let activeCarConfig = null;
  let effectiveStats = null;
  let isDailyChallenge = false;
  let targetDistance = 4000; // meters
  let effectiveGraphics = 'high';

  // Track & entities
  let segments = [];
  let trackLength = 0;
  let traffic = [];
  let particles = [];
  let pickups = [];
  let picked = 0;
  let countdown = 0;
  let lastCount = 0;
  let skidmarks = [];

  // Player state
  let playerZ = 0;
  let playerX = 0; // -1.2 to +1.2 (road edge at +/-1.0)
  let speed = 0; // world units/sec
  let steer = 0;
  let driftAngle = 0;
  let isDrifting = false;
  let nitro = 100; // 0..100
  let nitroTimer = 0;
  let invulnTimer = 0;
  let skyOffset = 0;
  let timeSec = 0;
  let shakeTime = 0;

  // Race metrics
  let distanceMeters = 0;
  let overtakes = 0;
  let driftOvertakes = 0;
  let driftScore = 0;
  let nitroUses = 0;
  let maxSpeedReached = 0;
  let score = 0;
  let comboCount = 0;
  let comboTimer = 0;
  let collisions = 0;

  // Input state
  const input = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    drift: false,
    nitroPressed: false,
    dragSteer: 0, // -1..1
    tiltSteer: 0  // -1..1
  };

  // FPS tracking
  let fpsCounter = 60;
  let fpsFrames = 0;
  let fpsTimer = 0;

  // Callbacks to UI
  let onHudUpdate = null;
  let onPopupEvent = null;
  let onRaceEnd = null;

  function buildTrack() {
    segments = [];
    let lastY = 0;
    for (let i = 0; i < TRACK_SEGMENTS; i++) {
      // Smooth procedural curves and hills
      let curve = 0;
      if (i > 40 && i < 160) curve = 1.6;
      else if (i > 200 && i < 310) curve = -2.1;
      else if (i > 360 && i < 470) curve = 2.4;
      else if (i > 540 && i < 660) curve = -1.7;
      else if (i > 720 && i < 860) curve = 2.2;
      else if (i > 920 && i < 1080) curve = -2.5;

      const hillWave = Math.sin(i * 0.035) * 45 + Math.cos(i * 0.015) * 30;
      const y1 = lastY;
      const y2 = hillWave * 18;
      lastY = y2;

      const hasProp = i % 6 === 0;
      const propSide = i % 12 === 0 ? -1 : 1;

      segments.push({
        index: i,
        p1: { z: i * SEGMENT_LEN, y: y1 },
        p2: { z: (i + 1) * SEGMENT_LEN, y: y2 },
        curve,
        prop: hasProp,
        propSide
      });
    }
    trackLength = segments.length * SEGMENT_LEN;
  }

  function spawnTraffic(quality) {
    traffic = [];
    const count = quality === 'low' ? 22 : quality === 'medium' ? 32 : 44;
    const lanes = [-0.58, 0, 0.58];
    const step = trackLength / count;

    for (let i = 0; i < count; i++) {
      const z = (i * step + 4000 + Math.random() * (step * 0.55)) % trackLength;
      const laneIdx = (i * 2 + Math.floor(Math.random() * 2)) % 3;
      const kind = i % 5 === 0 ? 'truck' : i % 7 === 3 ? 'minibus' : i % 6 === 2 ? 'taxi' : i % 4 === 1 ? 'suv' : 'sedan';
      traffic.push({
        id: i,
        z,
        offset: lanes[laneIdx],
        targetOffset: lanes[laneIdx],
        speed: kind === 'truck' ? 2800 + Math.random() * 900 : 3400 + Math.random() * 1400,
        color: kind === 'taxi' ? '#facc15' : TRAFFIC_COLORS[i % TRAFFIC_COLORS.length],
        kind,
        overtakenCooldown: 0
      });
    }
  }

  function resizeCanvas() {
    if (!canvas) return;
    const settings = HD_STORAGE.getState().settings;
    const dpr = window.devicePixelRatio || 1;
    const mobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || Math.min(window.innerWidth, window.innerHeight) < 700;
    const lowEnd = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    const scaleCap = settings.graphics === 'low' ? 1.0 : settings.graphics === 'medium' ? 1.35 : (mobile ? (lowEnd ? 1.0 : 1.35) : 1.8);
    const effDpr = Math.min(dpr, scaleCap);
    const rect = canvas.getBoundingClientRect();
    const w = Math.max(320, Math.round(rect.width * effDpr));
    const h = Math.max(240, Math.round(rect.height * effDpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
  }

  function vibrate(ms) {
    if (HD_STORAGE.getState().settings.vibration && navigator.vibrate) {
      try {
        navigator.vibrate(ms);
      } catch (e) {}
    }
  }

  function crashFlash() {
    const el = document.getElementById('screen-game');
    if (el && el.animate) el.animate([
      { transform: 'translateX(0)', filter: 'brightness(1.8) sepia(1) hue-rotate(-50deg) saturate(5)' },
      { transform: 'translateX(-5px)' }, { transform: 'translateX(4px)' },
      { transform: 'translateX(-2px)' }, { transform: 'translateX(0)', filter: 'none' }
    ], { duration: 420 });
  }

  function emitExhaustSmoke(w, h, nitroActive, speedKmh) {
    const settings = HD_STORAGE.getState().settings;
    const cap = effectiveGraphics === 'low' ? 22 : effectiveGraphics === 'medium' ? 38 : 56;
    if (particles.length >= cap) return;
    if (HD_STORAGE.getState().cameraMode !== 'exterior') return;

    const carScale = Math.max(0.76, Math.min(w / 480, h / 340));
    const carW = 138 * carScale;
    const carH = 76 * carScale;
    const carY = h * 0.84;

    const pipes = activeCar.exhaustDual ? [-0.31, 0.31] : [-0.26];
    const smokeDensity = activeCar.smokeHeavy ? 0.55 : 0.3 + effectiveStats.exhaustLevel * 0.08;

    if (Math.random() < smokeDensity && speedKmh > 15) {
      const px = pipes[Math.floor(Math.random() * pipes.length)];
      const dark = activeCar.smokeHeavy ? '110,115,125' : '185,195,210';
      particles.push({
        x: w * 0.5 + carW * px + (Math.random() - 0.5) * 6,
        y: carY - carH * 0.08,
        vx: (Math.random() - 0.5) * 28 - steer * 40,
        vy: 38 + Math.random() * 45,
        r: (activeCar.smokeHeavy ? 6 : 4) * carScale,
        alpha: nitroActive ? 0.45 : 0.36,
        decay: 1.5,
        grow: 18,
        color: nitroActive ? 'rgba(120,235,255,ALPHA)' : `rgba(${dark},ALPHA)`
      });
    }

    // Tire Drift Smoke
    if (isDrifting && speedKmh > 65) {
      for (const tx of [-0.38, 0.38]) {
        if (particles.length >= cap) break;
        particles.push({
          x: w * 0.5 + carW * tx + (Math.random() - 0.5) * 10,
          y: carY + carH * 0.05,
          vx: -steer * 55 + (Math.random() - 0.5) * 35,
          vy: 25 + Math.random() * 35,
          r: 8 * carScale,
          alpha: 0.52,
          decay: 1.35,
          grow: 24,
          color: activeRoad.rain ? 'rgba(186,230,253,ALPHA)' : 'rgba(235,235,245,ALPHA)'
        });
      }
      if (skidmarks.length < 28) {
        skidmarks.push({ x: w * 0.5, y: carY + 2, alpha: 0.45 });
      }
    }
  }

  function startRace(options) {
    canvas = options.canvas;
    ctx = canvas.getContext('2d');
    onHudUpdate = options.onHudUpdate;
    onPopupEvent = options.onPopupEvent;
    onRaceEnd = options.onRaceEnd;

    const st = HD_STORAGE.getState();
    const mobileDevice = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || Math.min(window.innerWidth, window.innerHeight) < 700;
    const lowEndDevice = (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 4) || (navigator.deviceMemory && navigator.deviceMemory <= 4);
    effectiveGraphics = st.settings.graphics === 'high' && mobileDevice && lowEndDevice ? 'medium' : st.settings.graphics;
    activeSeason = HD_DATA.SEASONS.find((s) => s.id === (options.seasonId || st.selectedSeason)) || HD_DATA.SEASONS[0];
    activeRoad = HD_DATA.ROADS.find((r) => r.id === (options.roadId || st.selectedRoad)) || HD_DATA.ROADS[0];
    activeCar = HD_DATA.CARS.find((c) => c.id === st.selectedCar) || HD_DATA.CARS[0];
    activeCarConfig = HD_STORAGE.ensureCarConfig(activeCar.id);
    effectiveStats = HD_STORAGE.getEffectiveCarStats(activeCar.id);

    isDailyChallenge = !!options.isDailyChallenge;
    targetDistance = options.targetDistance || 4000;

    buildTrack();
    spawnTraffic(effectiveGraphics);
    particles = [];
    skidmarks = [];
    picked = 0;
    countdown = 3;
    lastCount = 0;
    // 5'li altın dizileri
    pickups = [];
    for (let g = 0; g < 26; g++) {
      const lane = [-0.58, 0, 0.58][Math.floor(Math.random() * 3)];
      for (let k = 0; k < 5; k++) pickups.push({ kind: 'coin', z: 6000 + g * 8800 + k * 420, offset: lane });
    }

    playerZ = 0;
    playerX = 0;
    speed = 0;
    steer = 0;
    driftAngle = 0;
    isDrifting = false;
    nitro = 100;
    nitroTimer = 0;
    invulnTimer = 0;
    skyOffset = 0;
    timeSec = 0;
    shakeTime = 0;

    Object.keys(input).forEach((key) => { input[key] = typeof input[key] === 'number' ? 0 : false; });
    distanceMeters = 0;
    overtakes = 0;
    driftOvertakes = 0;
    driftScore = 0;
    nitroUses = 0;
    maxSpeedReached = 0;
    score = 0;
    comboCount = 0;
    comboTimer = 0;
    collisions = 0;

    paused = false;
    running = true;

    resizeCanvas();
    HD_AUDIO.startEngine();

    let lastTime = performance.now();
    function loop(now) {
      if (!running) return;
      rafId = requestAnimationFrame(loop);

      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);

      fpsFrames++;
      fpsTimer += rawDt;
      if (fpsTimer >= 0.5) {
        fpsCounter = Math.round(fpsFrames / fpsTimer);
        fpsFrames = 0;
        fpsTimer = 0;
      }

      if (!paused) {
        update(dt);
      }
      render();
    }
    rafId = requestAnimationFrame(loop);
  }

  function update(dt) {
    const st = HD_STORAGE.getState();
    const settings = st.settings;
    timeSec += dt;

    if (countdown > 0) {
      const n = Math.ceil(countdown);
      if (n !== lastCount) {
        lastCount = n;
        HD_AUDIO.playTap();
        if (onPopupEvent) onPopupEvent(`${n}`, 'nitro');
      }
      countdown -= dt;
      if (countdown <= 0 && onPopupEvent) onPopupEvent('🏁 BAŞLA!', 'drift');
      input.nitroPressed = false;
      return;
    }

    if (invulnTimer > 0) invulnTimer -= dt;
    if (shakeTime > 0) shakeTime -= dt;
    if (comboTimer > 0) {
      comboTimer -= dt;
      if (comboTimer <= 0) comboCount = 0;
    }

    // Trigger Nitro
    if (input.nitroPressed && nitro >= 22 && nitroTimer <= 0) {
      nitroTimer = effectiveStats.nitroDuration;
      nitro = Math.max(0, nitro - 38);
      nitroUses++;
      shakeTime = 0.28;
      HD_AUDIO.playNitro();
      vibrate(35);
      if (onPopupEvent) onPopupEvent('🔥 NİTRO ATEŞLENDİ!', 'nitro');
    }
    input.nitroPressed = false;

    const nitroActive = nitroTimer > 0;
    if (nitroActive) {
      nitroTimer -= dt;
    } else {
      nitro = Math.min(100, nitro + dt * 3.8);
    }

    // Speed & Acceleration (world units: 1 km/h ~= 38 world units/sec)
    const maxKmh = effectiveStats.topSpeed * (nitroActive ? 1.26 : 1.0);
    const maxWorldSpeed = maxKmh * 38;
    const accelRate = (1400 + effectiveStats.accel * 42) * (nitroActive ? 2.1 : 1.0);

    const accelerating = input.gas || settings.autoGas;
    if (input.brake) {
      speed = Math.max(0, speed - 7500 * dt);
    } else if (accelerating) {
      speed = Math.min(maxWorldSpeed, speed + accelRate * dt);
    } else {
      speed = Math.max(0, speed - 2200 * dt);
    }

    // Offroad slowdown
    if (Math.abs(playerX) > 1.02) {
      speed = Math.max(maxWorldSpeed * 0.42, speed - 4800 * dt);
    }

    const speedKmh = speed / 38;
    if (speedKmh > maxSpeedReached) maxSpeedReached = speedKmh;
    const speedRatio = Math.min(1, speed / maxWorldSpeed);

    // Steering Input (Buttons + Drag + Tilt)
    let targetSteer = 0;
    if (input.left) targetSteer -= 1;
    if (input.right) targetSteer += 1;
    if (settings.controlType === 'drag' && Math.abs(input.dragSteer) > 0.02) {
      targetSteer = Math.max(-1, Math.min(1, input.dragSteer));
    } else if (settings.controlType === 'tilt' && Math.abs(input.tiltSteer) > 0.02) {
      targetSteer = Math.max(-1, Math.min(1, input.tiltSteer));
    }

    const grip = (effectiveStats.handling / 100) * activeSeason.gripMod * activeRoad.gripMod;
    steer += (targetSteer - steer) * Math.min(1, dt * (7 + grip * 5));

    // Drift state
    isDrifting = input.drift && speedKmh > 65 && Math.abs(steer) > 0.16;
    const targetDriftAngle = isDrifting ? steer * effectiveStats.driftFactor * 0.85 : 0;
    driftAngle += (targetDriftAngle - driftAngle) * Math.min(1, dt * 8);

    if (isDrifting) {
      const driftPts = dt * 120 * activeSeason.driftMult;
      driftScore += driftPts;
      score += driftPts;
      nitro = Math.min(100, nitro + dt * 8.5);
    }

    // Advance along track
    const prevZ = playerZ;
    playerZ = (playerZ + speed * dt) % trackLength;
    const deltaMeters = (speed * dt) / 52;
    distanceMeters += deltaMeters;
    score += deltaMeters * (speedKmh / 120);

    // Track curve centrifugal push
    const baseSeg = segments[Math.floor(playerZ / SEGMENT_LEN) % segments.length];
    const lateralSpeed = (1.55 + grip * 0.85) * (isDrifting ? 1.28 : 1.0);
    playerX += steer * dt * lateralSpeed * (0.35 + speedRatio * 0.75);
    playerX -= baseSeg.curve * speedRatio * dt * 0.34;
    playerX = Math.max(-1.35, Math.min(1.35, playerX));

    skyOffset += baseSeg.curve * speedRatio * dt * 180;

    // Update traffic & check overtakes / collisions
    for (let i = 0; i < traffic.length; i++) {
      const tc = traffic[i];
      const oldTcZ = tc.z;
      tc.z = (tc.z + tc.speed * dt) % trackLength;
      if (tc.overtakenCooldown > 0) tc.overtakenCooldown -= dt;

      // Distance delta forward along looped track
      let dz = tc.z - (playerZ + 1100);
      if (dz < -trackLength / 2) dz += trackLength;
      if (dz > trackLength / 2) dz -= trackLength;

      // Overtake detection: traffic car just passed behind player within close lateral distance
      if (tc.overtakenCooldown <= 0 && dz < -60 && dz > -340) {
        const dx = Math.abs(playerX - tc.offset);
        if (dx < 0.75 && speedKmh > 70) {
          tc.overtakenCooldown = 3.0;
          overtakes++;
          comboCount++;
          comboTimer = 3.2;

          if (isDrifting) {
            driftOvertakes++;
            const bonus = Math.round(250 * activeSeason.driftMult * (1 + comboCount * 0.15));
            score += bonus;
            driftScore += bonus;
            nitro = Math.min(100, nitro + 18);
            HD_AUDIO.playOvertake(true);
            vibrate(20);
            if (onPopupEvent) onPopupEvent(`🔥 DRİFT SOLLAMA! +${bonus}`, 'drift');
          } else {
            const bonus = Math.round(90 * (1 + comboCount * 0.1));
            score += bonus;
            nitro = Math.min(100, nitro + 7);
            HD_AUDIO.playOvertake(false);
            if (dx < 0.40 && onPopupEvent) {
              onPopupEvent(`⚡ YAKIN SOLLAMA x${comboCount}! +${bonus}`, 'overtake');
            }
          }
        }
      }

      // Collision check
      if (invulnTimer <= 0 && Math.abs(dz) < 135) {
        const hitWidth = tc.kind === 'truck' ? 0.44 : 0.40;
        if (Math.abs(playerX - tc.offset) < hitWidth) {
          invulnTimer = effectiveStats.collisionStun || 1.25;
          collisions++;
          comboCount = 0;
          speed = Math.max(1200, speed * (effectiveStats.collisionRecovery || 0.42));
          shakeTime = 0.42;
          HD_AUDIO.playCrash();
          vibrate(90);
          crashFlash();
          if (onPopupEvent) onPopupEvent('💥 ÇARPIŞMA!', 'crash');
        }
      }
    }

    for (let i = pickups.length - 1; i >= 0; i--) {
      const c = pickups[i];
      if (Math.abs(c.z - (playerZ + 1100)) < 220 && Math.abs(playerX - c.offset) < 0.3) {
        pickups.splice(i, 1);
        picked++;
        score += 25;
        HD_AUDIO.playOvertake(false);
      }
    }

    // Update particles & skidmarks
    emitExhaustSmoke(canvas.width, canvas.height, nitroActive, speedKmh);
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.r += p.grow * dt;
      p.alpha -= p.decay * dt;
      if (p.alpha <= 0) particles.splice(i, 1);
    }
    for (let i = skidmarks.length - 1; i >= 0; i--) {
      skidmarks[i].y += 280 * dt;
      skidmarks[i].alpha -= 0.9 * dt;
      if (skidmarks[i].alpha <= 0) skidmarks.splice(i, 1);
    }

    HD_AUDIO.updateEngine(speedRatio, nitroActive, isDrifting, activeCar.bodyStyle === 'classic' || activeCar.bodyStyle === 'muscle');

    if (onHudUpdate) {
      onHudUpdate({
        speedKmh: Math.round(speedKmh),
        distance: Math.round(distanceMeters),
        targetDistance,
        overtakes,
        driftOvertakes,
        score: Math.round(score),
        nitro: Math.round(nitro),
        nitroActive,
        isDrifting,
        comboCount,
        fps: fpsCounter
      });
    }

    if (Number.isFinite(targetDistance) && distanceMeters >= targetDistance) {
      finishRace(true);
    }
  }

  function render() {
    if (!ctx || !canvas) return;
    resizeCanvas();
    const st = HD_STORAGE.getState();
    const shakeAmp = st.settings.cameraShake && shakeTime > 0 ? shakeTime * 6 : 0;

    HD_RENDERER.renderGame(ctx, canvas.width, canvas.height, {
      segments,
      trackLength,
      segmentLength: SEGMENT_LEN,
      playerZ,
      playerX,
      cameraHeight: 1000,
      cameraDepth: 0.84,
      season: activeSeason,
      road: activeRoad,
      carDef: activeCar,
      carConfig: activeCarConfig,
      traffic: traffic.concat(pickups),
      particles,
      skidmarks,
      cameraMode: st.cameraMode,
      speedKmh: speed / 38,
      maxSpeed: effectiveStats.topSpeed,
      steer,
      driftAngle,
      nitroActive: nitroTimer > 0,
      braking: input.brake,
      skyOffset,
      timeSec,
      quality: effectiveGraphics,
      shakeX: (Math.random() - 0.5) * shakeAmp,
      shakeY: (Math.random() - 0.5) * shakeAmp
    });
  }

  function finishRace(completed) {
    if (!running) return;
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    HD_AUDIO.stopEngine();

    const baseCoins = Math.round(distanceMeters * 0.05 + overtakes * 14 + driftOvertakes * 30);
    const mult = activeSeason.coinMult * activeRoad.rewardMult;
    const challengeBonus = completed && isDailyChallenge ? HD_STORAGE.getDailyChallengeConfig().bonusCoins : 0;
    const cleanBonus = completed && collisions === 0 ? 180 : 0;
    const coinsEarned = Math.max(40, Math.round(baseCoins * mult + challengeBonus + cleanBonus + picked * 5));

    const summary = {
      finished: completed,
      isDailyChallenge,
      seasonName: activeSeason.name,
      roadName: activeRoad.name,
      roadId: activeRoad.id,
      distance: Math.round(distanceMeters),
      overtakes,
      driftOvertakes,
      driftScore: Math.round(driftScore),
      nitroUses,
      maxSpeed: Math.round(maxSpeedReached),
      collisions,
      cleanBonus,
      challengeBonus,
      score: Math.round(score),
      coinsEarned
    };

    HD_STORAGE.addRaceResults(summary);
    if (completed) HD_AUDIO.playReward();
    if (onRaceEnd) onRaceEnd(summary);
  }

  function stopRace() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    HD_AUDIO.stopEngine();
  }

  function setPaused(val) {
    paused = val;
    if (paused) HD_AUDIO.updateEngine(0, false, false, false);
  }

  function setInput(key, val) {
    input[key] = val;
  }

  function triggerNitro() {
    input.nitroPressed = true;
  }

  return {
    startRace,
    stopRace,
    finishRace,
    setPaused,
    setInput,
    triggerNitro,
    isRunning: () => running,
    isPaused: () => paused
  };
})();
