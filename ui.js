// Horizon Drift - Complete Mobile UI, Shop, Settings, Achievements & Input Controller

(function () {
  let currentScreen = 'menu';
  let currentShopTab = 'cars';
  let shopPreviewView = 'exterior'; // 'exterior' | 'interior'
  let previewShopCarId = null;
  let lastRaceOptions = null;
  let deferredPrompt = null;
  let popupTimer = null;
  let toastTimer = null;
  let previewRaf = null;
  let selectedRaceMode = null;
  let tiltBound = false;
  const activeTouchBindings = [];
  const activeNitroPointers = new Set();
  const controlResetCallbacks = [];

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const UI_PALETTES = [
    { id: 'dusk', name: 'Alacakaranlık', colors: ['#11171a', '#90aaa6', '#c8795c'], meta: '#182126' },
    { id: 'lagoon', name: 'Lagün', colors: ['#101b22', '#a0c2bf', '#63a2ad'], meta: '#152b35' },
    { id: 'forest', name: 'Orman', colors: ['#121a16', '#9ab493', '#b88368'], meta: '#1c2a21' },
    { id: 'ember', name: 'Gün Batımı', colors: ['#1c1514', '#b1a18a', '#d48262'], meta: '#2a201d' }
  ];

  function applyPalette(id) {
    const theme = UI_PALETTES.find((item) => item.id === id) || UI_PALETTES[0];
    document.documentElement.dataset.palette = theme.id;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.meta);
  }


  function showToast(msg) {
    const el = $('#toast');
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
  }

  function updateCoinsUI() {
    const coins = HD_STORAGE.getState().coins;
    const formatted = coins.toLocaleString('tr-TR');
    const mc = $('#menu-coins');
    if (mc) mc.textContent = formatted;
    $$('.coin-val').forEach((el) => {
      el.textContent = formatted;
    });
  }

  function updateBadges() {
    const st = HD_STORAGE.getState();
    const canDaily = HD_STORAGE.canClaimDailyReward();
    $('#daily-reward-badge').classList.toggle('hidden', !canDaily);

    const hasUnclaimedAch = HD_DATA.ACHIEVEMENTS.some(
      (a) => !st.claimedAchievements.includes(a.id) && (st.stats[a.stat] || 0) >= a.target
    );
    $('#ach-badge').classList.toggle('hidden', !hasUnclaimedAch);
  }

  function showScreen(name) {
    HD_AUDIO.unlock();
    HD_AUDIO.playTap();
    currentScreen = name;
    document.body.classList.toggle('in-game', name === 'game');
    $$('.screen').forEach((s) => s.classList.remove('active'));
    $(`#screen-${name}`).classList.add('active');
    updateCoinsUI();
    updateBadges();

    if (name === 'menu') {
      const st = HD_STORAGE.getState();
      const car = HD_DATA.CARS.find((c) => c.id === st.selectedCar) || HD_DATA.CARS[0];
      $('#menu-car-label').textContent = `${car.name} • ${car.era}`;
      startPreviewLoop();
    } else if (name === 'play') {
      stopPreviewLoop();
      renderPlayScreen();
    } else if (name === 'shop') {
      previewShopCarId = HD_STORAGE.getState().selectedCar;
      renderShop();
      startPreviewLoop();
    } else if (name === 'achievements') {
      stopPreviewLoop();
      renderAchievements();
    } else if (name === 'settings') {
      stopPreviewLoop();
      renderSettings();
    } else if (name === 'game') {
      stopPreviewLoop();
    }
  }

  function startPreviewLoop() {
    if (previewRaf) return;
    function tick(now) {
      if (currentScreen !== 'menu' && currentScreen !== 'shop') {
        previewRaf = null;
        return;
      }
      const t = now / 1000;
      const st = HD_STORAGE.getState();
      if (currentScreen === 'menu') {
        const cfg = HD_STORAGE.ensureCarConfig(st.selectedCar);
        HD_RENDERER.renderCarPreview($('#menu-car-canvas'), st.selectedCar, cfg, t);
      } else if (currentScreen === 'shop') {
        const cid = previewShopCarId || st.selectedCar;
        const cfg = HD_STORAGE.ensureCarConfig(cid);
        if (shopPreviewView === 'interior') {
          HD_RENDERER.renderInteriorPreview($('#shop-car-canvas'), cid, cfg, t);
        } else {
          HD_RENDERER.renderCarPreview($('#shop-car-canvas'), cid, cfg, t);
        }
      }
      previewRaf = requestAnimationFrame(tick);
    }
    previewRaf = requestAnimationFrame(tick);
  }

  function stopPreviewLoop() {
    if (previewRaf) {
      cancelAnimationFrame(previewRaf);
      previewRaf = null;
    }
  }

  /* ==================== OYUNA BAŞLA (SEASONS, ROADS & DAILY) ==================== */
  function renderPlayScreen() {
    const st = HD_STORAGE.getState();
    selectedRaceMode = st.selectedRaceMode || selectedRaceMode || 'classic';

    // Seasons Grid
    const sGrid = $('#seasons-grid');
    sGrid.innerHTML = HD_DATA.SEASONS.map((s) => {
      const sel = st.selectedSeason === s.id ? 'selected' : '';
      return `
        <div class="select-card ${sel}" data-season="${s.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:1.4rem;">${s.icon}</span>
            <span class="mini-tag cyan">${s.badge}</span>
          </div>
          <div class="card-title">${s.name}</div>
          <div class="card-desc">${s.desc}</div>
        </div>
      `;
    }).join('');

    sGrid.querySelectorAll('[data-season]').forEach((el) => {
      el.addEventListener('click', () => {
        HD_AUDIO.playTap();
        st.selectedSeason = el.dataset.season;
        HD_STORAGE.save();
        renderPlayScreen();
      });
    });

    $$('#race-mode-grid [data-race-mode]').forEach((el) => {
      el.classList.toggle('active', el.dataset.raceMode === selectedRaceMode);
      el.onclick = () => {
        selectedRaceMode = el.dataset.raceMode;
        st.selectedRaceMode = selectedRaceMode;
        HD_AUDIO.playTap();
        HD_STORAGE.save();
        renderPlayScreen();
      };
    });

    const modeCopy = {
      classic: ['🔥 KLASİK YARIŞA BAŞLA • 4 KM', 'Dengeli ve hızlı bir yarış.'],
      sprint: ['⚡ SPRINT YARIŞINA BAŞLA • 1,8 KM', 'Kısa mesafe, tempolu mücadele.'],
      endurance: ['🏁 DAYANIKLILIK YARIŞINA BAŞLA • 12 KM', 'Uzun mesafe, sabırlı sürüş.'],
      endless: ['🌄 SONSUZ SÜRÜŞE BAŞLA • SINIRSIZ', 'Mesafe sınırı yok; durdurmak için Duraklat > Çıkış.']
    };
    const selectedMode = modeCopy[selectedRaceMode] || modeCopy.classic;
    $('#btn-start-season-race').textContent = selectedMode[0];
    $('#btn-start-season-race').setAttribute('aria-label', `${selectedMode[0]}. ${selectedMode[1]}`);

    // Roads Grid
    const rGrid = $('#roads-grid');
    rGrid.innerHTML = HD_DATA.ROADS.map((r) => {
      const sel = st.selectedRoad === r.id ? 'selected' : '';
      const multPct = Math.round((r.rewardMult - 1) * 100);
      const badge = multPct > 0 ? `+${multPct}% Altın` : 'Standart';
      return `
        <div class="select-card row-card ${sel}" data-road="${r.id}">
          <div class="row-card-left">
            <span class="row-icon">${r.icon}</span>
            <div>
              <div class="card-title">${r.name}</div>
              <div class="card-desc">${r.desc}</div>
            </div>
          </div>
          <span class="mini-tag">${badge}</span>
        </div>
      `;
    }).join('');

    rGrid.querySelectorAll('[data-road]').forEach((el) => {
      el.addEventListener('click', () => {
        HD_AUDIO.playTap();
        st.selectedRoad = el.dataset.road;
        HD_STORAGE.save();
        renderPlayScreen();
      });
    });

    // Camera preference buttons
    $$('.cam-choice-btn').forEach((btn) => {
      btn.classList.toggle('selected', btn.dataset.cam === st.cameraMode);
    });

    // Daily Challenge & Missions
    renderDailyModePanel();
  }

  function renderDailyModePanel() {
    const cfg = HD_STORAGE.getDailyChallengeConfig();
    const dm = HD_STORAGE.ensureDailyMissions();
    const box = $('#daily-challenge-box');
    box.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;">
        <span class="mini-tag">GÜNÜN ÖZEL YARIŞI</span>
        <span class="mini-tag cyan">+${cfg.bonusCoins} 🪙 Bonus</span>
      </div>
      <h3 style="margin:8px 0 4px;">${cfg.season.icon} ${cfg.season.name} • ${cfg.road.icon} ${cfg.road.name}</h3>
      <p class="card-desc" style="margin:0 0 10px;">Mesafe: ${cfg.targetDistance.toLocaleString('tr-TR')} m • ${dm.challengeCompleted ? 'Bugün tamamlandı!' : 'Tamamla ve büyük ödülü kap!'}</p>
      <button id="btn-start-daily-race" class="action-big-btn" style="margin-top:0;" type="button">
        ⚡ GÜNLÜK GÖREV YARIŞINA ÇIK
      </button>
    `;
    $('#btn-start-daily-race').addEventListener('click', () => {
      launchRace({
        seasonId: cfg.season.id,
        roadId: cfg.road.id,
        targetDistance: cfg.targetDistance,
        isDailyChallenge: true
      });
    });

    const list = $('#daily-missions-list');
    list.innerHTML = dm.missions.map((m) => {
      const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
      const done = m.progress >= m.target;
      let btnHtml = `<span class="mini-tag">${m.progress}/${m.target}</span>`;
      if (m.claimed) {
        btnHtml = `<span class="mini-tag cyan">✓ Alındı</span>`;
      } else if (done) {
        btnHtml = `<button class="buy-btn" data-claim-dm="${m.id}" type="button">Al +${m.reward} 🪙</button>`;
      }
      return `
        <div class="shop-item-card">
          <div class="shop-item-head">
            <div>
              <div class="card-title">${m.title}</div>
              <div class="card-desc">${m.desc}</div>
            </div>
            ${btnHtml}
          </div>
          <div class="progress-mini"><div style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-claim-dm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const m = dm.missions.find((x) => x.id === btn.dataset.claimDm);
        if (m && !m.claimed && m.progress >= m.target) {
          m.claimed = true;
          HD_STORAGE.getState().coins += m.reward;
          HD_STORAGE.save();
          HD_AUDIO.playReward();
          updateCoinsUI();
          renderDailyModePanel();
          showToast(`+${m.reward} Altın kazanıldı!`);
        }
      });
    });
  }

  /* ==================== MAĞAZA & MODİFİYE ==================== */
  function renderShop() {
    const st = HD_STORAGE.getState();
    const carId = previewShopCarId || st.selectedCar;
    const carDef = HD_DATA.CARS.find((c) => c.id === carId) || HD_DATA.CARS[0];
    const stats = HD_STORAGE.getEffectiveCarStats(carDef.id);

    $('#shop-car-tag').textContent = `${carDef.tag} • ${carDef.era}`;
    $('#shop-car-name').textContent = carDef.name;
    $('#shop-mini-stats').innerHTML = `
      <span>Hız: ${stats.topSpeed}</span>
      <span>İvme: ${stats.accel}</span>
      <span>Drift: ${stats.handling}</span>
    `;

    $$('.shop-tab').forEach((t) => t.classList.toggle('active', t.dataset.shoptab === currentShopTab));
    $('#btn-shop-view-ext').classList.toggle('active', shopPreviewView === 'exterior');
    $('#btn-shop-view-int').classList.toggle('active', shopPreviewView === 'interior');
    const container = $('#shop-content');

    if (currentShopTab === 'cars') {
      container.innerHTML = `<div class="cards-list">${HD_DATA.CARS.map((c) => {
        const owned = st.ownedCars.includes(c.id);
        const equipped = st.selectedCar === c.id;
        let btn = '';
        if (equipped) {
          btn = `<button class="buy-btn equipped" type="button">Seçili ✓</button>`;
        } else if (owned) {
          btn = `<button class="buy-btn select-only" data-select-car="${c.id}" type="button">Seç</button>`;
        } else {
          btn = `<button class="buy-btn" data-buy-car="${c.id}" type="button">${c.price.toLocaleString('tr-TR')} 🪙</button>`;
        }
        return `
          <div class="shop-item-card ${carId === c.id ? 'active-item' : ''}" data-preview-car="${c.id}">
            <div class="shop-item-head">
              <div>
                <span class="mini-tag">${c.era}</span>
                <div class="card-title" style="margin-top:3px;">${c.name}</div>
                <div class="card-desc">${c.desc}</div>
              </div>
              ${btn}
            </div>
            <div class="stat-bars">
              <div class="stat-row"><span>Hız (${c.baseSpeed} km/s)</span><div class="stat-track"><div class="stat-fill" style="width:${(c.baseSpeed / 360) * 100}%"></div></div></div>
              <div class="stat-row"><span>İvmelenme</span><div class="stat-track"><div class="stat-fill" style="width:${c.accel}%"></div></div></div>
              <div class="stat-row"><span>Yol Tutuş &amp; Drift</span><div class="stat-track"><div class="stat-fill" style="width:${c.handling}%"></div></div></div>
              <div class="stat-row"><span>Nitro Gücü</span><div class="stat-track"><div class="stat-fill" style="width:${c.nitroPower}%"></div></div></div>
            </div>
          </div>
        `;
      }).join('')}</div>`;

      container.querySelectorAll('[data-preview-car]').forEach((card) => {
        card.addEventListener('click', (e) => {
          if (e.target.closest('button')) return;
          HD_AUDIO.playTap();
          previewShopCarId = card.dataset.previewCar;
          renderShop();
        });
      });
      container.querySelectorAll('[data-select-car]').forEach((b) => {
        b.addEventListener('click', () => {
          st.selectedCar = b.dataset.selectCar;
          previewShopCarId = st.selectedCar;
          HD_STORAGE.ensureCarConfig(st.selectedCar);
          HD_STORAGE.save();
          HD_AUDIO.playTap();
          renderShop();
          showToast('Araç garajda seçildi!');
        });
      });
      container.querySelectorAll('[data-buy-car]').forEach((b) => {
        b.addEventListener('click', () => {
          const target = HD_DATA.CARS.find((c) => c.id === b.dataset.buyCar);
          if (!target) return;
          if (st.coins < target.price) {
            showToast('Yetersiz altın! Yarışarak altın kazan.');
            return;
          }
          st.coins -= target.price;
          st.ownedCars.push(target.id);
          st.selectedCar = target.id;
          previewShopCarId = target.id;
          HD_STORAGE.ensureCarConfig(target.id);
          HD_STORAGE.save();
          HD_AUDIO.playReward();
          updateCoinsUI();
          renderShop();
          showToast(`${target.name} satın alındı!`);
        });
      });
    } else if (currentShopTab === 'upgrades') {
      const activeCfg = HD_STORAGE.ensureCarConfig(st.selectedCar);
      previewShopCarId = st.selectedCar;
      container.innerHTML = `<div class="cards-list">${HD_DATA.UPGRADES.map((u) => {
        const lvl = activeCfg.upgrades[u.id] || 0;
        const cost = u.baseCost + lvl * u.stepCost;
        const pips = Array.from({ length: u.maxLevel }, (_, i) => `<span class="pip ${i < lvl ? 'on' : ''}"></span>`).join('');
        const btn = lvl >= u.maxLevel
          ? `<button class="buy-btn equipped" type="button">MAKS ✓</button>`
          : `<button class="buy-btn" data-upgrade="${u.id}" type="button">Yükselt ${cost} 🪙</button>`;
        return `
          <div class="shop-item-card">
            <div class="shop-item-head">
              <div>
                <div class="card-title">${u.icon} ${u.name} (Sv.${lvl}/${u.maxLevel})</div>
                <div class="card-desc">${u.desc}</div>
                <div class="pips" style="margin-top:7px;">${pips}</div>
              </div>
              ${btn}
            </div>
          </div>
        `;
      }).join('')}</div>`;

      container.querySelectorAll('[data-upgrade]').forEach((b) => {
        b.addEventListener('click', () => {
          const u = HD_DATA.UPGRADES.find((x) => x.id === b.dataset.upgrade);
          const lvl = activeCfg.upgrades[u.id] || 0;
          if (lvl >= u.maxLevel) return;
          const cost = u.baseCost + lvl * u.stepCost;
          if (st.coins < cost) {
            showToast('Yetersiz altın!');
            return;
          }
          st.coins -= cost;
          activeCfg.upgrades[u.id] = lvl + 1;
          HD_STORAGE.save();
          HD_AUDIO.playReward();
          updateCoinsUI();
          renderShop();
          showToast(`${u.name} Sv.${lvl + 1} oldu!`);
        });
      });
    } else if (currentShopTab === 'paints') {
      const activeCfg = HD_STORAGE.ensureCarConfig(st.selectedCar);
      previewShopCarId = st.selectedCar;
      container.innerHTML = `<div class="paint-grid">${HD_DATA.PAINTS.map((p) => {
        const owned = st.ownedPaints.includes(p.id);
        const equipped = activeCfg.paint === p.id;
        return `
          <div class="paint-card ${equipped ? 'selected' : ''}" data-paint="${p.id}">
            <div class="swatch" style="background:linear-gradient(135deg, ${p.hex} 60%, ${p.accent} 100%);"></div>
            <div style="font-size:0.75rem;font-weight:800;">${p.name}</div>
            <span class="mini-tag ${equipped ? 'cyan' : ''}">${equipped ? 'Takılı ✓' : owned ? 'Seç' : `${p.price} 🪙`}</span>
          </div>
        `;
      }).join('')}</div>`;

      container.querySelectorAll('[data-paint]').forEach((card) => {
        card.addEventListener('click', () => {
          const p = HD_DATA.PAINTS.find((x) => x.id === card.dataset.paint);
          if (!p) return;
          if (!st.ownedPaints.includes(p.id)) {
            if (st.coins < p.price) {
              showToast('Bu boya için yeterli altın yok!');
              return;
            }
            st.coins -= p.price;
            st.ownedPaints.push(p.id);
            HD_AUDIO.playReward();
            showToast(`${p.name} satın alındı ve uygulandı!`);
          } else {
            HD_AUDIO.playTap();
          }
          activeCfg.paint = p.id;
          HD_STORAGE.save();
          updateCoinsUI();
          renderShop();
        });
      });
    } else if (currentShopTab === 'console') {
      const activeCfg = HD_STORAGE.ensureCarConfig(st.selectedCar);
      previewShopCarId = st.selectedCar;

      const makeItemRow = (item, ownedArr, equippedId, dataAttr, extraDesc, swatchHex) => {
        const owned = ownedArr.includes(item.id);
        const eq = equippedId === item.id;
        return `
          <div class="shop-item-card ${eq ? 'active-item' : ''}">
            <div class="shop-item-head">
              <div style="display:flex;align-items:center;gap:10px;">
                ${swatchHex ? `<span class="swatch" style="width:26px;height:26px;background:${swatchHex};"></span>` : ''}
                <div>
                  <div class="card-title">${item.name}</div>
                  <div class="card-desc">${extraDesc}</div>
                </div>
              </div>
              <button class="buy-btn ${eq ? 'equipped' : owned ? 'select-only' : ''}" ${dataAttr}="${item.id}" type="button">
                ${eq ? 'Takılı ✓' : owned ? 'Tak' : `${item.price} 🪙`}
              </button>
            </div>
          </div>
        `;
      };

      container.innerHTML = `
        <h3 class="section-label">🪵 Konsol Kaplaması</h3>
        <div class="cards-list">${HD_DATA.CONSOLE_TRIMS.map((t) => makeItemRow(t, st.ownedConsoleTrims, activeCfg.consoleTrim, 'data-ctrim', 'İç konsol materyali', t.top)).join('')}</div>

        <h3 class="section-label">🛞 Direksiyon Tasarımı</h3>
        <div class="cards-list">${HD_DATA.STEERING_WHEELS.map((w) => makeItemRow(w, st.ownedWheels, activeCfg.steeringWheel, 'data-wheel', 'Kokpit direksiyon stili', w.rim)).join('')}</div>

        <h3 class="section-label">💡 Konsol Ambiyans Işığı</h3>
        <div class="cards-list">${HD_DATA.AMBIENT_COLORS.map((a) => makeItemRow(a, st.ownedAmbients, activeCfg.ambientColor, 'data-ambient', 'İç mekan LED aydınlatma', a.hex)).join('')}</div>
      `;

      const bindConsoleGroup = (attr, list, ownedArr, fieldKey) => {
        container.querySelectorAll(`[${attr}]`).forEach((b) => {
          b.addEventListener('click', () => {
            const id = b.getAttribute(attr);
            const item = list.find((x) => x.id === id);
            if (!item) return;
            if (!ownedArr.includes(item.id)) {
              if (st.coins < item.price) return showToast('Yetersiz altın!');
              st.coins -= item.price;
              ownedArr.push(item.id);
              HD_AUDIO.playReward();
            } else {
              HD_AUDIO.playTap();
            }
            activeCfg[fieldKey] = item.id;
            HD_STORAGE.save();
            updateCoinsUI();
            renderShop();
          });
        });
      };

      bindConsoleGroup('data-ctrim', HD_DATA.CONSOLE_TRIMS, st.ownedConsoleTrims, 'consoleTrim');
      bindConsoleGroup('data-wheel', HD_DATA.STEERING_WHEELS, st.ownedWheels, 'steeringWheel');
      bindConsoleGroup('data-ambient', HD_DATA.AMBIENT_COLORS, st.ownedAmbients, 'ambientColor');
    } else if (currentShopTab === 'parts') {
      const activeCfg = HD_STORAGE.ensureCarConfig(st.selectedCar);
      previewShopCarId = st.selectedCar;
      const spoilersHtml = HD_DATA.SPOILERS.map((sp) => {
        const owned = st.ownedSpoilers.includes(sp.id);
        const eq = activeCfg.spoiler === sp.id;
        return `
          <div class="shop-item-card ${eq ? 'active-item' : ''}">
            <div class="shop-item-head">
              <div>
                <div class="card-title">🪶 ${sp.name}</div>
                <div class="card-desc">Yol tutuş bonusu: +${sp.gripBonus}</div>
              </div>
              <button class="buy-btn ${eq ? 'equipped' : owned ? 'select-only' : ''}" data-spoiler="${sp.id}" type="button">
                ${eq ? 'Takılı ✓' : owned ? 'Tak' : `${sp.price} 🪙`}
              </button>
            </div>
          </div>
        `;
      }).join('');

      const kitsHtml = HD_DATA.BODY_KITS.map((kit) => {
        const owned = st.ownedBodyKits.includes(kit.id);
        const eq = (activeCfg.bodyKit || 'stock') === kit.id;
        return `<div class="shop-item-card ${eq ? 'active-item' : ''}"><div class="shop-item-head"><div><div class="card-title">🧰 ${kit.name}</div><div class="card-desc">${kit.desc}</div></div><button class="buy-btn ${eq ? 'equipped' : owned ? 'select-only' : ''}" data-kit="${kit.id}" type="button">${eq ? 'Takılı ✓' : owned ? 'Tak' : `${kit.price} 🪙`}</button></div></div>`;
      }).join('');

      const rimsHtml = HD_DATA.RIMS.map((rm) => {
        const owned = st.ownedRims.includes(rm.id);
        const eq = activeCfg.rims === rm.id;
        return `
          <div class="shop-item-card ${eq ? 'active-item' : ''}">
            <div class="shop-item-head">
              <div style="display:flex;align-items:center;gap:10px;">
                <span class="swatch" style="width:26px;height:26px;background:${rm.color};"></span>
                <div>
                  <div class="card-title">${rm.name}</div>
                  <div class="card-desc">Görsel Jant Modifiyesi</div>
                </div>
              </div>
              <button class="buy-btn ${eq ? 'equipped' : owned ? 'select-only' : ''}" data-rim="${rm.id}" type="button">
                ${eq ? 'Takılı ✓' : owned ? 'Tak' : `${rm.price} 🪙`}
              </button>
            </div>
          </div>
        `;
      }).join('');

      container.innerHTML = `
        <h3 class="section-label">Rüzgarlıklar (Spoiler)</h3>
        <div class="cards-list">${spoilersHtml}</div>
        <h3 class="section-label">Jantlar</h3>
        <div class="cards-list">${rimsHtml}</div>
        <h3 class="section-label">Gövde Kitleri</h3>
        <div class="cards-list">${kitsHtml}</div>
      `;

      container.querySelectorAll('[data-spoiler]').forEach((b) => {
        b.addEventListener('click', () => {
          const sp = HD_DATA.SPOILERS.find((x) => x.id === b.dataset.spoiler);
          if (!st.ownedSpoilers.includes(sp.id)) {
            if (st.coins < sp.price) return showToast('Yetersiz altın!');
            st.coins -= sp.price;
            st.ownedSpoilers.push(sp.id);
            HD_AUDIO.playReward();
          } else {
            HD_AUDIO.playTap();
          }
          activeCfg.spoiler = sp.id;
          HD_STORAGE.save();
          updateCoinsUI();
          renderShop();
        });
      });

      container.querySelectorAll('[data-kit]').forEach((b) => {
        b.addEventListener('click', () => {
          const kit = HD_DATA.BODY_KITS.find((x) => x.id === b.dataset.kit);
          if (!st.ownedBodyKits.includes(kit.id)) {
            if (st.coins < kit.price) return showToast('Yetersiz altın!');
            st.coins -= kit.price; st.ownedBodyKits.push(kit.id); HD_AUDIO.playReward();
          } else HD_AUDIO.playTap();
          activeCfg.bodyKit = kit.id; HD_STORAGE.save(); updateCoinsUI(); renderShop();
        });
      });

      container.querySelectorAll('[data-rim]').forEach((b) => {
        b.addEventListener('click', () => {
          const rm = HD_DATA.RIMS.find((x) => x.id === b.dataset.rim);
          if (!st.ownedRims.includes(rm.id)) {
            if (st.coins < rm.price) return showToast('Yetersiz altın!');
            st.coins -= rm.price;
            st.ownedRims.push(rm.id);
            HD_AUDIO.playReward();
          } else {
            HD_AUDIO.playTap();
          }
          activeCfg.rims = rm.id;
          HD_STORAGE.save();
          updateCoinsUI();
          renderShop();
        });
      });
    }
  }

  /* ==================== BAŞARIMLAR ==================== */
  function renderAchievements() {
    const st = HD_STORAGE.getState();
    const s = st.stats;

    $('#stats-summary-grid').innerHTML = `
      <div class="stat-box"><small>Toplam Sollama</small><strong>${s.overtakes}</strong></div>
      <div class="stat-box"><small>Drift Sollama</small><strong>${s.driftOvertakes}</strong></div>
      <div class="stat-box"><small>Maksimum Hız</small><strong>${s.maxSpeed} km/s</strong></div>
      <div class="stat-box"><small>Toplam Mesafe</small><strong>${(s.totalDistance / 1000).toFixed(1)} km</strong></div>
    `;

    const list = $('#achievements-list');
    list.innerHTML = HD_DATA.ACHIEVEMENTS.map((a) => {
      const val = s[a.stat] || 0;
      const pct = Math.min(100, Math.round((val / a.target) * 100));
      const claimed = st.claimedAchievements.includes(a.id);
      const unlocked = val >= a.target;

      let actionHtml = `<span class="mini-tag">${Math.min(val, a.target)} / ${a.target}</span>`;
      if (claimed) actionHtml = `<span class="mini-tag cyan">Tamamlandı ✓</span>`;
      else if (unlocked) actionHtml = `<button class="buy-btn" data-claim-ach="${a.id}" type="button">Ödül Al +${a.reward} 🪙</button>`;

      return `
        <div class="shop-item-card ${unlocked && !claimed ? 'active-item' : ''}">
          <div class="shop-item-head">
            <div style="display:flex;gap:10px;align-items:center;">
              <span style="font-size:1.6rem;">${a.icon}</span>
              <div>
                <div class="card-title">${a.title}</div>
                <div class="card-desc">${a.desc}</div>
              </div>
            </div>
            ${actionHtml}
          </div>
          <div class="progress-mini"><div style="width:${pct}%"></div></div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('[data-claim-ach]').forEach((b) => {
      b.addEventListener('click', () => {
        const ach = HD_DATA.ACHIEVEMENTS.find((x) => x.id === b.dataset.claimAch);
        if (!ach || st.claimedAchievements.includes(ach.id)) return;
        st.claimedAchievements.push(ach.id);
        st.coins += ach.reward;
        HD_STORAGE.save();
        HD_AUDIO.playReward();
        updateCoinsUI();
        updateBadges();
        renderAchievements();
        showToast(`${ach.title} ödülü: +${ach.reward} 🪙`);
      });
    });
  }

  /* ==================== AYARLAR ==================== */
  function renderSettings() {
    const st = HD_STORAGE.getState();
    const cfg = st.settings;
    applyPalette(cfg.theme || 'dusk');

    $('#settings-body').innerHTML = `
      <div class="setting-group">
        <h3 class="section-label" style="margin-top:0;">🎮 Kontroller</h3>
        <div>
          <div class="card-title">Direksiyon Modu</div>
          <div class="seg-3" id="set-ctrl-type">
            <button data-val="buttons" class="${cfg.controlType === 'buttons' ? 'active' : ''}" type="button">Butonlar</button>
            <button data-val="drag" class="${cfg.controlType === 'drag' ? 'active' : ''}" type="button">Sürükle</button>
            <button data-val="tilt" class="${cfg.controlType === 'tilt' ? 'active' : ''}" type="button">Eğim (Jiro)</button>
          </div>
        </div>
        <div class="setting-row" style="margin-top:8px;">
          <div>
            <div class="card-title">Otomatik Gaz</div>
            <div class="card-desc">Açıkken araç otomatik hızlanır, sen yön ve drifte odaklanırsın</div>
          </div>
          <button class="toggle-switch ${cfg.autoGas ? 'on' : ''}" data-toggle="autoGas" type="button"></button>
        </div>
      </div>

      <div class="setting-group">
        <h3 class="section-label" style="margin-top:0;">🎨 Oyun Teması</h3>
        <p class="card-desc">Arayüzün renk paletini seç; tercih bu cihazda saklanır.</p>
        <div class="theme-options" id="theme-options">${UI_PALETTES.map((theme) => `
          <button class="theme-option" type="button" data-theme="${theme.id}" aria-pressed="${(cfg.theme || 'dusk') === theme.id}" aria-label="${theme.name} temasını seç">
            <span class="theme-swatches">${theme.colors.map((color) => `<i style="background:${color}"></i>`).join('')}</span>
            <span>${theme.name}</span>
          </button>`).join('')}
        </div>
      </div>

      <div class="setting-group">
        <h3 class="section-label" style="margin-top:0;">🔊 Sesler</h3>
        <div class="setting-row">
          <div>
            <div class="card-title">Motor &amp; Efekt Sesleri</div>
            <div class="card-desc">Giriş melodisi, motor, drift lastiği, nitro ve sollama sesleri</div>
          </div>
          <button class="toggle-switch ${cfg.sfx ? 'on' : ''}" data-toggle="sfx" type="button"></button>
        </div>
        <div class="setting-row">
          <div>
            <div class="card-title">Synthwave Yarış Müziği</div>
            <div class="card-desc">Retro elektronik arka plan müziği</div>
          </div>
          <button class="toggle-switch ${cfg.music ? 'on' : ''}" data-toggle="music" type="button"></button>
        </div>
      </div>

      <div class="setting-group">
        <h3 class="section-label" style="margin-top:0;">🔔 Bildirimler &amp; Titreşim</h3>
        <div class="setting-row">
          <div>
            <div class="card-title">Bildirimler</div>
            <div class="card-desc">Günlük ödül ve görev hatırlatmaları</div>
          </div>
          <button class="toggle-switch ${cfg.notifications ? 'on' : ''}" data-toggle="notifications" type="button"></button>
        </div>
        <div class="setting-row">
          <div>
            <div class="card-title">Titreşim (Haptic)</div>
            <div class="card-desc">Nitro, drift sollama ve çarpışmalarda telefon titreşimi</div>
          </div>
          <button class="toggle-switch ${cfg.vibration ? 'on' : ''}" data-toggle="vibration" type="button"></button>
        </div>
      </div>

      <div class="setting-group">
        <h3 class="section-label" style="margin-top:0;">🖥️ Grafik Bölümü</h3>
        <div>
          <div class="card-title">Grafik Kalitesi (Performans)</div>
          <div class="card-desc">Kasma olmadan akıcı FPS için cihazına göre seç</div>
          <div class="seg-3" id="set-graphics">
            <button data-val="low" class="${cfg.graphics === 'low' ? 'active' : ''}" type="button">Düşük (En Hızlı)</button>
            <button data-val="medium" class="${cfg.graphics === 'medium' ? 'active' : ''}" type="button">Orta</button>
            <button data-val="high" class="${cfg.graphics === 'high' ? 'active' : ''}" type="button">Yüksek</button>
          </div>
        </div>
        <div class="setting-row" style="margin-top:8px;">
          <div>
            <div class="card-title">Kamera Sarsıntısı</div>
            <div class="card-desc">Nitro ve çarpışma anında dinamik sarsıntı</div>
          </div>
          <button class="toggle-switch ${cfg.cameraShake ? 'on' : ''}" data-toggle="cameraShake" type="button"></button>
        </div>
        <div class="setting-row">
          <div>
            <div class="card-title">FPS Sayacını Göster</div>
            <div class="card-desc">Oyun içi kare hızını ekranda göster</div>
          </div>
          <button class="toggle-switch ${cfg.showFps ? 'on' : ''}" data-toggle="showFps" type="button"></button>
        </div>
      </div>
      <div class="setting-group">
        <h3 class="section-label" style="margin-top:0;">📲 Uygulama</h3>
        <button id="set-install" class="action-big-btn" type="button">Oyunu Ana Ekrana Ekle</button>
      </div>
      <div class="setting-group about-box">
        <h3 class="section-label" style="margin-top:0;">ℹ️ Hakkında</h3>
        <p class="card-desc">Horizon Drift, retro ruhu modern hızla buluşturan bir yarış oyunu. Trafiği yar, drift at, yol müziğini dinle ve ufka sür.</p>
        <div class="studio-mark">MCT YAZILIM</div>
        <div class="card-desc">Kodla gazladık 🏁</div>
      </div>
    `;

    $('#theme-options').querySelectorAll('[data-theme]').forEach((button) => {
      button.addEventListener('click', () => {
        cfg.theme = button.dataset.theme;
        applyPalette(cfg.theme);
        HD_STORAGE.save();
        HD_AUDIO.playTap();
        renderSettings();
      });
    });

    $('#set-install').addEventListener('click', () => $('#btn-install-pwa').click());

    $('#set-ctrl-type').querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        HD_AUDIO.playTap();
        cfg.controlType = b.dataset.val;
        if (cfg.controlType === 'tilt') requestGyroPermission();
        HD_STORAGE.save();
        renderSettings();
      });
    });

    $('#set-graphics').querySelectorAll('button').forEach((b) => {
      b.addEventListener('click', () => {
        HD_AUDIO.playTap();
        cfg.graphics = b.dataset.val;
        HD_STORAGE.save();
        renderSettings();
      });
    });

    $('#settings-body').querySelectorAll('[data-toggle]').forEach((sw) => {
      sw.addEventListener('click', async () => {
        HD_AUDIO.playTap();
        const key = sw.dataset.toggle;
        if (key === 'notifications' && !cfg.notifications && 'Notification' in window) {
          try {
            const perm = await Notification.requestPermission();
            if (perm === 'granted') {
              cfg.notifications = true;
              showToast('Bildirimler etkinleştirildi!');
            } else {
              cfg.notifications = false;
              showToast('Tarayıcı bildirim izni verilmedi.');
            }
          } catch (e) {
            cfg.notifications = !cfg.notifications;
          }
        } else {
          cfg[key] = !cfg[key];
        }
        HD_STORAGE.save();
        if (key === 'music') HD_AUDIO.syncMusicSetting();
        renderSettings();
      });
    });
  }

  function requestGyroPermission() {
    if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
      DeviceOrientationEvent.requestPermission().then((res) => {
        if (res === 'granted') bindGyro();
        else showToast('Jiroskop izni reddedildi, butonlara dönebilirsiniz.');
      }).catch(() => {});
    } else {
      bindGyro();
    }
  }

  function bindGyro() {
    if (tiltBound) return;
    tiltBound = true;
    window.addEventListener('deviceorientation', (e) => {
      if (HD_STORAGE.getState().settings.controlType !== 'tilt') return;
      const isLandscape = window.innerWidth > window.innerHeight;
      const raw = isLandscape ? (e.beta || 0) : (e.gamma || 0);
      const norm = Math.max(-1, Math.min(1, raw / 28));
      HD_ENGINE.setInput('tiltSteer', Math.abs(norm) < 0.08 ? 0 : norm);
    });
  }

  /* ==================== GÜNLÜK ÖDÜLLER MODALI ==================== */
  function openDailyRewardsModal() {
    HD_AUDIO.playTap();
    const st = HD_STORAGE.getState();
    const canClaim = HD_STORAGE.canClaimDailyReward();
    const curIdx = st.dailyReward.streak % HD_DATA.DAILY_REWARDS.length;

    $('#daily-rewards-grid').innerHTML = HD_DATA.DAILY_REWARDS.map((r, idx) => {
      const claimed = idx < curIdx;
      const current = idx === curIdx;
      return `
        <div class="daily-cell ${claimed ? 'claimed' : ''} ${current ? 'current' : ''}">
          <strong>${r.label}</strong>
          <span class="d-icon">${r.icon}</span>
          <span>${r.text}</span>
        </div>
      `;
    }).join('');

    const btn = $('#btn-claim-daily');
    btn.disabled = !canClaim;
    btn.textContent = canClaim ? '🎁 Bugünün Ödülünü Al' : '✓ Bugünün Ödülü Alındı';
    $('#modal-daily-rewards').classList.remove('hidden');
  }

  /* ==================== OYNANIŞ & KONTROLLER ==================== */
  function syncGameplayControlsUI() {
    const st = HD_STORAGE.getState();
    const s = st.settings;
    $('#steer-buttons-group').classList.toggle('hidden', s.controlType !== 'buttons');
    $('#touch-drag-zone').classList.toggle('hidden', s.controlType !== 'drag');
    $('#ctrl-gas').classList.toggle('hidden', s.autoGas);
    $('#hud-fps').classList.toggle('hidden', !s.showFps);
    updateCameraButtonLabel();
    updateRadioButtonLabel();
  }

  function updateCameraButtonLabel() {
    const cam = HD_STORAGE.getState().cameraMode;
    $('#btn-toggle-cam').innerHTML = cam === 'interior' ? '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3zM12 10a3.5 3.5 0 1 0 .01 0"/></svg> <span>İç</span>' : '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7h4l2-3h6l2 3h4v13H3zM12 10a3.5 3.5 0 1 0 .01 0"/></svg> <span>Dış</span>';
  }

  function updateRadioButtonLabel() {
    const btn = $('#btn-toggle-radio');
    if (btn) btn.classList.add('hidden');
  }


  function launchRace(options) {
    clearTouchInputs();
    lastRaceOptions = options;
    const orientation = window.screen && window.screen.orientation;
    if (orientation && typeof orientation.lock === 'function') orientation.lock('landscape').catch(() => {});
    showScreen('game');
    $('#modal-pause').classList.add('hidden');
    $('#modal-result').classList.add('hidden');
    syncGameplayControlsUI();

    if (HD_STORAGE.getState().settings.controlType === 'tilt') {
      requestGyroPermission();
    }

    $('#hud-target').textContent = options.mode === 'endless' ? '∞' : `${options.targetDistance || 4000}m`;

    HD_ENGINE.startRace({
      ...options,
      canvas: $('#game-canvas'),
      onHudUpdate: (hud) => {
        $('#hud-speed').textContent = hud.speedKmh;
        $('#hud-overtakes').textContent = hud.overtakes;
        $('#hud-distance').textContent = `${hud.distance}m`;
        $('#hud-score').textContent = hud.score.toLocaleString('tr-TR');
        $('#hud-nitro-fill').style.width = `${hud.nitro}%`;
        $('#ctrl-nitro').classList.toggle('ready', hud.nitro >= 22 && !hud.nitroActive);
        $('#hud-progress-fill').style.width = options.mode === 'endless' ? '0%' : `${Math.min(100, (hud.distance / hud.targetDistance) * 100)}%`;
        if (HD_STORAGE.getState().settings.showFps) {
          $('#hud-fps').textContent = `${hud.fps} FPS`;
        }
      },
      onPopupEvent: (text, kind) => {
        const pop = $('#hud-popup');
        pop.textContent = text;
        pop.className = `hud-popup ${kind || ''}`;
        clearTimeout(popupTimer);
        popupTimer = setTimeout(() => pop.classList.add('hidden'), 1200);
      },
      onRaceEnd: (summary) => {
        $('#result-title').textContent = summary.finished ? 'Yarış Tamamlandı!' : 'Yarış Bitti';
        $('#result-subtitle').textContent = `${summary.seasonName} • ${summary.roadName}`;
        $('#result-stats').innerHTML = `
          <div class="res-stat"><small>Mesafe</small><strong>${summary.distance} m</strong></div>
          <div class="res-stat"><small>Sollama</small><strong>${summary.overtakes} araç</strong></div>
          <div class="res-stat"><small>Drift Sollama</small><strong>${summary.driftOvertakes}x</strong></div>
          <div class="res-stat"><small>Maks. Hız</small><strong>${summary.maxSpeed} km/s</strong></div>
        `;
        $('#result-coins').textContent = `+${summary.coinsEarned.toLocaleString('tr-TR')} 🪙`;
        $('#modal-result').classList.remove('hidden');
        updateCoinsUI();
        updateBadges();
      }
    });
  }

  function clearTouchInputs() {
    activeTouchBindings.forEach(({ element, key, pointers }) => {
      pointers.clear();
      element.classList.remove('pressed');
      HD_ENGINE.setInput(key, false);
    });
    activeNitroPointers.clear();
    controlResetCallbacks.forEach((reset) => reset());
    const nitro = $('#ctrl-nitro');
    if (nitro) nitro.classList.remove('pressed');
    ['left', 'right', 'gas', 'brake', 'drift'].forEach((key) => HD_ENGINE.setInput(key, false));
    HD_ENGINE.setInput('dragSteer', 0);
  }

  function bindHoldButton(el, inputKey) {
    if (!el) return;
    const pointers = new Set();
    const binding = { element: el, key: inputKey, pointers };
    activeTouchBindings.push(binding);

    const onDown = (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!HD_ENGINE.isRunning() || HD_ENGINE.isPaused()) return;
      e.preventDefault();
      if (pointers.has(e.pointerId)) return;
      pointers.add(e.pointerId);
      try { el.setPointerCapture(e.pointerId); } catch (_) {}
      HD_AUDIO.unlock();
      el.classList.add('pressed');
      HD_ENGINE.setInput(inputKey, true);
    };
    const onUp = (e) => {
      if (e && e.cancelable) e.preventDefault();
      if (!pointers.delete(e.pointerId)) return;
      const isHeld = pointers.size > 0;
      el.classList.toggle('pressed', isHeld);
      HD_ENGINE.setInput(inputKey, isHeld);
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('lostpointercapture', onUp);
  }

  function initControls() {
    bindHoldButton($('#ctrl-left'), 'left');
    bindHoldButton($('#ctrl-right'), 'right');
    bindHoldButton($('#ctrl-drift'), 'drift');
    bindHoldButton($('#ctrl-brake'), 'brake');
    bindHoldButton($('#ctrl-gas'), 'gas');

    const nitroBtn = $('#ctrl-nitro');
    const releaseNitro = (e) => {
      if (e && e.cancelable) e.preventDefault();
      activeNitroPointers.delete(e.pointerId);
      nitroBtn.classList.toggle('pressed', activeNitroPointers.size > 0);
    };
    nitroBtn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (!HD_ENGINE.isRunning() || HD_ENGINE.isPaused()) return;
      e.preventDefault();
      if (activeNitroPointers.has(e.pointerId)) return;
      activeNitroPointers.add(e.pointerId);
      try { nitroBtn.setPointerCapture(e.pointerId); } catch (_) {}
      HD_AUDIO.unlock();
      nitroBtn.classList.add('pressed');
      HD_ENGINE.triggerNitro();
    });
    nitroBtn.addEventListener('pointerup', releaseNitro);
    nitroBtn.addEventListener('pointercancel', releaseNitro);
    nitroBtn.addEventListener('lostpointercapture', releaseNitro);

    // Touch drag steering: use one captured pointer and scale sensitivity to the screen.
    const dragZone = $('#touch-drag-zone');
    let dragStartX = null;
    let dragPointerId = null;
    controlResetCallbacks.push(() => { dragStartX = null; dragPointerId = null; });
    dragZone.addEventListener('pointerdown', (e) => {
      if (!HD_ENGINE.isRunning() || HD_ENGINE.isPaused() || dragPointerId !== null) return;
      e.preventDefault();
      dragPointerId = e.pointerId;
      dragStartX = e.clientX;
      try { dragZone.setPointerCapture(e.pointerId); } catch (_) {}
      HD_AUDIO.unlock();
    });
    dragZone.addEventListener('pointermove', (e) => {
      if (dragStartX === null || e.pointerId !== dragPointerId) return;
      const travel = Math.max(78, dragZone.clientWidth * 0.22);
      const dx = (e.clientX - dragStartX) / travel;
      const value = Math.max(-1, Math.min(1, dx));
      HD_ENGINE.setInput('dragSteer', Math.abs(value) < 0.045 ? 0 : value);
    });
    const endDrag = (e) => {
      if (e && e.pointerId !== dragPointerId) return;
      dragStartX = null;
      dragPointerId = null;
      HD_ENGINE.setInput('dragSteer', 0);
    };
    dragZone.addEventListener('pointerup', endDrag);
    dragZone.addEventListener('pointercancel', endDrag);
    dragZone.addEventListener('lostpointercapture', endDrag);

    // Release held controls when a call, tab switch, or app backgrounding interrupts pointer events.
    window.addEventListener('blur', clearTouchInputs);
    window.addEventListener('pagehide', clearTouchInputs);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearTouchInputs();
    });
    $('#screen-game').addEventListener('contextmenu', (e) => e.preventDefault());

    // Keyboard Support (for desktop testing & tablets with keyboard)
    window.addEventListener('keydown', (e) => {
      if (!HD_ENGINE.isRunning()) return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') HD_ENGINE.setInput('left', true);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') HD_ENGINE.setInput('right', true);
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') HD_ENGINE.setInput('gas', true);
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') HD_ENGINE.setInput('brake', true);
      if (e.key === ' ') HD_ENGINE.setInput('drift', true);
      if (e.key === 'Shift' || e.key === 'n' || e.key === 'N') HD_ENGINE.triggerNitro();
      if (e.key === 'c' || e.key === 'C') toggleCameraInRace();
    });
    window.addEventListener('keyup', (e) => {
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') HD_ENGINE.setInput('left', false);
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') HD_ENGINE.setInput('right', false);
      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') HD_ENGINE.setInput('gas', false);
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') HD_ENGINE.setInput('brake', false);
      if (e.key === ' ') HD_ENGINE.setInput('drift', false);
    });
  }

  function toggleCameraInRace() {
    const st = HD_STORAGE.getState();
    st.cameraMode = st.cameraMode === 'exterior' ? 'interior' : 'exterior';
    HD_STORAGE.save();
    HD_AUDIO.playTap();
    updateCameraButtonLabel();
    const pop = $('#hud-popup');
    pop.textContent = st.cameraMode === 'interior' ? '🛞 Araba İçi Kamera' : '🚗 Araç Dışı Kamera';
    pop.className = 'hud-popup';
    clearTimeout(popupTimer);
    popupTimer = setTimeout(() => pop.classList.add('hidden'), 1100);
  }

  /* ==================== PWA & INIT ==================== */
  function initPWA() {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    const installButton = $('#btn-install-pwa');
    const isStandalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
    if (isStandalone) installButton.classList.add('hidden');
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
    });
    window.addEventListener('appinstalled', () => {
      deferredPrompt = null;
      installButton.classList.add('hidden');
      showToast('Horizon Drift ana ekrana eklendi!');
    });

    installButton.addEventListener('click', async () => {
      HD_AUDIO.playTap();
      if (deferredPrompt) {
        const promptEvent = deferredPrompt;
        deferredPrompt = null;
        promptEvent.prompt();
        const result = await promptEvent.userChoice;
        if (result && result.outcome === 'accepted') showToast('Horizon Drift ana ekrana ekleniyor.');
        return;
      }
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
      const guide = $('#pwa-guide-text');
      const triggerBtn = $('#btn-trigger-install');

      if (isIOS) {
        guide.innerHTML = `
          <p><strong>iPhone / iPad (Safari):</strong></p>
          <ol>
            <li>Alt menüdeki <strong>Paylaş (⬆️)</strong> simgesine dokun.</li>
            <li>Listeden <strong>"Ana Ekrana Ekle"</strong> seçeneğini seç.</li>
            <li>Sağ üstten <strong>"Ekle"</strong> butonuna dokun — oyun ikonun ana ekrana eklenecek!</li>
          </ol>`;
        triggerBtn.classList.add('hidden');
      } else {
        guide.innerHTML = `
          <p><strong>Android (Chrome / Edge):</strong></p>
          <ol>
            <li>Sağ üstteki <strong>⋮ Menü</strong> simgesine dokun.</li>
            <li><strong>"Uygulamayı yükle"</strong> ya da <strong>"Ana ekrana ekle"</strong> seçeneğine bas.</li>
            <li>Oyun ikonu telefonuna eklenecek ve tam ekran çalışacak!</li>
          </ol>`;
        triggerBtn.classList.add('hidden');
      }
      $('#modal-pwa').classList.remove('hidden');
    });

    $('#btn-trigger-install').addEventListener('click', async () => {
      if (!deferredPrompt) return;
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      $('#modal-pwa').classList.add('hidden');
    });
    $('#btn-close-pwa').addEventListener('click', () => $('#modal-pwa').classList.add('hidden'));
  }

  function initEvents() {
    // Unlock audio on first interaction anywhere
    document.addEventListener('pointerdown', () => {
      HD_AUDIO.unlock();
      const intro = $('#intro-overlay');
      if (intro && !intro.classList.contains('dismissed')) HD_AUDIO.playIntroCue();
    }, { once: true });

    // Navigation
    $('#nav-play').addEventListener('click', () => showScreen('play'));
    $('#nav-shop').addEventListener('click', () => showScreen('shop'));
    $('#nav-achievements').addEventListener('click', () => showScreen('achievements'));
    $('#nav-settings').addEventListener('click', () => showScreen('settings'));

    $$('[data-back]').forEach((b) => {
      b.addEventListener('click', () => showScreen(b.dataset.back));
    });

    // Play Mode Tabs
    $('#tab-mode-seasons').addEventListener('click', () => {
      HD_AUDIO.playTap();
      $('#tab-mode-seasons').classList.add('active');
      $('#tab-mode-daily').classList.remove('active');
      $('#panel-mode-seasons').classList.remove('hidden');
      $('#panel-mode-daily').classList.add('hidden');
    });
    $('#tab-mode-daily').addEventListener('click', () => {
      HD_AUDIO.playTap();
      $('#tab-mode-daily').classList.add('active');
      $('#tab-mode-seasons').classList.remove('active');
      $('#panel-mode-daily').classList.remove('hidden');
      $('#panel-mode-seasons').classList.add('hidden');
      renderDailyModePanel();
    });

    // Pre-race camera toggle
    $$('.cam-choice-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        HD_AUDIO.playTap();
        HD_STORAGE.getState().cameraMode = btn.dataset.cam;
        HD_STORAGE.save();
        renderPlayScreen();
      });
    });

    // Start Season Race
    $('#btn-start-season-race').addEventListener('click', () => {
      const st = HD_STORAGE.getState();
      const distances = { classic: 4000, sprint: 1800, endurance: 12000, endless: Infinity };
      launchRace({ mode: selectedRaceMode, seasonId: st.selectedSeason, roadId: st.selectedRoad, targetDistance: distances[selectedRaceMode], isDailyChallenge: false });
    });

    // Shop Tabs & Preview View Switch
    $$('.shop-tab').forEach((t) => {
      t.addEventListener('click', () => {
        HD_AUDIO.playTap();
        currentShopTab = t.dataset.shoptab;
        if (currentShopTab === 'console') shopPreviewView = 'interior';
        else if (currentShopTab === 'cars' || currentShopTab === 'paints' || currentShopTab === 'parts') shopPreviewView = 'exterior';
        renderShop();
      });
    });

    $('#btn-shop-view-ext').addEventListener('click', () => {
      HD_AUDIO.playTap();
      shopPreviewView = 'exterior';
      renderShop();
    });
    $('#btn-shop-view-int').addEventListener('click', () => {
      HD_AUDIO.playTap();
      shopPreviewView = 'interior';
      renderShop();
    });

    // Daily Rewards Modal
    $('#btn-daily-rewards').addEventListener('click', openDailyRewardsModal);
    $('#btn-close-daily').addEventListener('click', () => $('#modal-daily-rewards').classList.add('hidden'));
    $('#btn-claim-daily').addEventListener('click', () => {
      const res = HD_STORAGE.claimDailyReward();
      if (res) {
        HD_AUDIO.playReward();
        updateCoinsUI();
        updateBadges();
        openDailyRewardsModal();
        showToast(`🎁 Günlük Ödül: ${res.message} alındı!`);
      }
    });

    // In-game buttons
    $('#btn-toggle-cam').addEventListener('click', toggleCameraInRace);
    // Internet-radio controls removed; the game uses a quiet local ambient score.

    $('#btn-pause').addEventListener('click', () => {
      HD_AUDIO.playTap();
      HD_ENGINE.setPaused(true);
      $('#modal-pause').classList.remove('hidden');
    });
    $('#btn-resume').addEventListener('click', () => {
      HD_AUDIO.playTap();
      $('#modal-pause').classList.add('hidden');
      HD_ENGINE.setPaused(false);
    });
    $('#btn-restart-race').addEventListener('click', () => {
      HD_ENGINE.stopRace();
      launchRace(lastRaceOptions);
    });
    $('#btn-quit-race').addEventListener('click', () => {
      if (lastRaceOptions && lastRaceOptions.mode === 'endless') { HD_ENGINE.finishRace(false); $('#modal-pause').classList.add('hidden'); return; }
      HD_ENGINE.stopRace();
      $('#modal-pause').classList.add('hidden');
      showScreen('menu');
    });
    $('#btn-result-replay').addEventListener('click', () => {
      $('#modal-result').classList.add('hidden');
      launchRace(lastRaceOptions);
    });
    $('#btn-result-menu').addEventListener('click', () => {
      $('#modal-result').classList.add('hidden');
      showScreen('menu');
    });
  }

  // Boot
  window.addEventListener('DOMContentLoaded', () => {
    initEvents();
    initControls();
    initPWA();
    applyPalette(HD_STORAGE.getState().settings.theme || 'dusk');
    showScreen('menu');
    const intro = $('#intro-overlay');
    const closeIntro = () => intro && intro.classList.add('dismissed');
    $('#intro-skip').addEventListener('click', closeIntro);
    window.setTimeout(closeIntro, 2800);
  });
})();
