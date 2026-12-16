// Horizon Drift - LocalStorage Persistence & Daily Mission Generator

window.HD_STORAGE = (function () {
  const KEY = 'horizon_drift_save_v1';

  const DEFAULT_STATE = {
    coins: 600,
    selectedCar: 'classic74',
    ownedCars: ['classic74'],
    carConfigs: {
      classic74: {
        paint: 'crimson',
        spoiler: 'none',
        rims: 'steel',
        bodyKit: 'stock',
        consoleTrim: 'classic_wood',
        steeringWheel: 'classic',
        ambientColor: 'amber',
        radioType: 'retro_tape',
        upgrades: { engine: 0, turbo: 0, tires: 0, nitro: 0, exhaust: 0, armor: 0 }
      }
    },
    ownedPaints: ['crimson'],
    ownedSpoilers: ['none'],
    ownedRims: ['steel'],
    ownedBodyKits: ['stock'],
    ownedConsoleTrims: ['dark_carbon', 'classic_wood'],
    ownedWheels: ['classic'],
    ownedAmbients: ['cyan', 'amber'],
    ownedRadios: ['retro_tape'],
    radioStationIndex: 0,
    selectedSeason: 'summer',
    selectedRoad: 'normal',
    selectedRaceMode: 'classic',
    cameraMode: 'exterior', // 'exterior' | 'interior'
    settings: {
      controlType: 'buttons', // 'buttons' | 'drag' | 'tilt'
      theme: 'dusk',
      autoGas: true,
      sfx: true,
      music: true,
      notifications: false,
      vibration: true,
      graphics: 'high', // 'low' | 'medium' | 'high'
      showFps: false,
      cameraShake: true
    },
    stats: {
      overtakes: 0,
      driftOvertakes: 0,
      maxSpeed: 0,
      totalDistance: 0,
      nitroUses: 0,
      racesCompleted: 0,
      nightRaces: 0,
      weatherRaces: 0,
      bestScore: 0
    },
    claimedAchievements: [],
    dailyReward: {
      streak: 0,
      lastClaimDate: null
    },
    dailyMissions: {
      date: null,
      missions: [],
      challengeCompleted: false
    }
  };

  let state = load();

  function deepClone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return deepClone(DEFAULT_STATE);
      const parsed = JSON.parse(raw);
      return {
        ...deepClone(DEFAULT_STATE),
        ...parsed,
        ownedBodyKits: Array.isArray(parsed.ownedBodyKits) ? parsed.ownedBodyKits : ['stock'],
        settings: { ...DEFAULT_STATE.settings, ...(parsed.settings || {}) },
        stats: { ...DEFAULT_STATE.stats, ...(parsed.stats || {}) },
        dailyReward: { ...DEFAULT_STATE.dailyReward, ...(parsed.dailyReward || {}) },
        dailyMissions: { ...DEFAULT_STATE.dailyMissions, ...(parsed.dailyMissions || {}) }
      };
    } catch (e) {
      return deepClone(DEFAULT_STATE);
    }
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch (e) {
      // Ignore quota errors cleanly
    }
  }

  function ensureCarConfig(carId) {
    if (!state.carConfigs[carId]) {
      const car = HD_DATA.CARS.find((c) => c.id === carId) || HD_DATA.CARS[0];
      const isClassic = car.bodyStyle === 'classic' || car.bodyStyle === 'muscle';
      state.carConfigs[carId] = {
        paint: car.paint || 'crimson',
        spoiler: 'none',
        rims: 'steel',
        consoleTrim: isClassic ? 'classic_wood' : 'dark_carbon',
        steeringWheel: 'classic',
        ambientColor: isClassic ? 'amber' : 'cyan',
        radioType: 'retro_tape',
        upgrades: { engine: 0, turbo: 0, tires: 0, nitro: 0, exhaust: 0, armor: 0 }
      };
    } else {
      const cfg = state.carConfigs[carId];
      if (!cfg.upgrades) cfg.upgrades = { engine: 0, turbo: 0, tires: 0, nitro: 0, exhaust: 0 };
      if (cfg.upgrades.armor == null) cfg.upgrades.armor = 0;
      if (!cfg.bodyKit) cfg.bodyKit = 'stock';
      if (!cfg.consoleTrim) cfg.consoleTrim = 'dark_carbon';
      if (!cfg.steeringWheel) cfg.steeringWheel = 'classic';
      if (!cfg.ambientColor) cfg.ambientColor = 'cyan';
      if (!cfg.radioType) cfg.radioType = 'retro_tape';
    }
    return state.carConfigs[carId];
  }

  function ensureDailyMissions() {
    const today = todayStr();
    if (state.dailyMissions.date === today && state.dailyMissions.missions.length === 3) {
      return state.dailyMissions;
    }
    // Seed from date digits
    const seed = today.split('-').reduce((acc, v) => acc * 31 + parseInt(v, 10), 7);
    const pool = [
      { id: 'dm_ov', title: 'Günün Makasçısı', desc: 'Bugün 18 araç solla', type: 'overtakes', target: 18, reward: 450 },
      { id: 'dm_dr', title: 'Günlük Drift', desc: 'Sollarken 6 kez drift at', type: 'driftOvertakes', target: 6, reward: 500 },
      { id: 'dm_dist', title: 'Günlük Mesafe', desc: 'Toplam 5.000 m sür', type: 'distance', target: 5000, reward: 400 },
      { id: 'dm_nit', title: 'Nitro Ateşi', desc: '8 kez Nitro kullan', type: 'nitro', target: 8, reward: 380 },
      { id: 'dm_race', title: 'Günlük Görev Yarışı', desc: 'Günlük Görev modunda 1 yarış bitir', type: 'dailyChallenge', target: 1, reward: 750 }
    ];
    const picked = [
      pool[seed % 2],
      pool[2 + (seed % 2)],
      pool[4]
    ].map((m) => ({ ...m, progress: 0, claimed: false }));

    state.dailyMissions = {
      date: today,
      missions: picked,
      challengeCompleted: false
    };
    save();
    return state.dailyMissions;
  }

  function getDailyChallengeConfig() {
    const today = todayStr();
    const seed = today.split('-').reduce((acc, v) => acc + parseInt(v, 10), 0);
    const season = HD_DATA.SEASONS[seed % HD_DATA.SEASONS.length];
    const road = HD_DATA.ROADS[(seed + 2) % HD_DATA.ROADS.length];
    return { season, road, targetDistance: 3500, bonusCoins: 900 };
  }

  function canClaimDailyReward() {
    const today = todayStr();
    return state.dailyReward.lastClaimDate !== today;
  }

  function claimDailyReward() {
    if (!canClaimDailyReward()) return null;
    const today = todayStr();
    const nextIdx = state.dailyReward.streak % HD_DATA.DAILY_REWARDS.length;
    const reward = HD_DATA.DAILY_REWARDS[nextIdx];
    let message = reward.text;

    if (reward.rewardType === 'coins') {
      state.coins += reward.amount;
    } else if (reward.rewardType === 'paint') {
      if (!state.ownedPaints.includes(reward.paintId)) {
        state.ownedPaints.push(reward.paintId);
      } else {
        state.coins += reward.fallbackCoins;
        message = `${reward.fallbackCoins} Altın`;
      }
    }

    state.dailyReward.streak = nextIdx + 1;
    state.dailyReward.lastClaimDate = today;
    save();
    return { reward, message };
  }

  function getEffectiveCarStats(carId) {
    const car = HD_DATA.CARS.find((c) => c.id === carId) || HD_DATA.CARS[0];
    const cfg = ensureCarConfig(car.id);
    const up = cfg.upgrades;
    const spoiler = HD_DATA.SPOILERS.find((s) => s.id === cfg.spoiler) || HD_DATA.SPOILERS[0];
    return {
      topSpeed: car.baseSpeed + up.engine * 14 + up.exhaust * 4,
      accel: Math.min(100, car.accel + up.turbo * 5 + up.engine * 2),
      handling: Math.min(100, car.handling + up.tires * 5 + spoiler.gripBonus),
      nitroPower: Math.min(100, car.nitroPower + up.nitro * 6),
      nitroDuration: 2.6 + up.nitro * 0.45,
      exhaustLevel: up.exhaust,
      armorLevel: up.armor || 0,
      collisionRecovery: Math.min(0.82, 0.42 + (up.armor || 0) * 0.08),
      collisionStun: Math.max(0.55, 1.25 - (up.armor || 0) * 0.1),
      driftFactor: car.driftFactor + up.tires * 0.04
    };
  }

  function addRaceResults(summary) {
    state.coins += summary.coinsEarned;
    state.stats.overtakes += summary.overtakes;
    state.stats.driftOvertakes += summary.driftOvertakes;
    state.stats.totalDistance += Math.round(summary.distance);
    state.stats.nitroUses += summary.nitroUses;
    state.stats.racesCompleted += 1;
    if (summary.maxSpeed > state.stats.maxSpeed) {
      state.stats.maxSpeed = Math.round(summary.maxSpeed);
    }
    if (summary.score > state.stats.bestScore) {
      state.stats.bestScore = Math.round(summary.score);
    }
    if (summary.roadId === 'night') state.stats.nightRaces += 1;
    if (summary.roadId === 'rainy' || summary.roadId === 'foggy') state.stats.weatherRaces += 1;

    // Update daily missions
    const dm = ensureDailyMissions();
    dm.missions.forEach((m) => {
      if (m.claimed) return;
      if (m.type === 'overtakes') m.progress = Math.min(m.target, m.progress + summary.overtakes);
      if (m.type === 'driftOvertakes') m.progress = Math.min(m.target, m.progress + summary.driftOvertakes);
      if (m.type === 'distance') m.progress = Math.min(m.target, m.progress + Math.round(summary.distance));
      if (m.type === 'nitro') m.progress = Math.min(m.target, m.progress + summary.nitroUses);
      if (m.type === 'dailyChallenge' && summary.isDailyChallenge && summary.finished) {
        m.progress = m.target;
        dm.challengeCompleted = true;
      }
    });

    save();
  }

  ensureDailyMissions();

  return {
    getState: () => state,
    save,
    ensureCarConfig,
    ensureDailyMissions,
    getDailyChallengeConfig,
    canClaimDailyReward,
    claimDailyReward,
    getEffectiveCarStats,
    addRaceResults
  };
})();
