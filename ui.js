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
  let tiltBound = false;

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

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
        <h3 class="section-label" style="margin-top:4px;">🎵 Müzik Ekranı</h3>
        <div class="cards-list">${HD_DATA.RADIOS.map((r) => makeItemRow(r, st.ownedRadios, activeCfg.radioType, 'data-radio', r.desc)).join('')}</div>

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

      bindConsoleGroup('data-radio', HD_DATA.RADIOS, st.ownedRadios, 'radioType');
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
        <h3 class="section-label" style="margin-top:0;">🔊 Sesler</h3>
        <div class="setting-row">
          <div>
            <div class="card-title">Motor &amp; Efekt Sesleri</div>
            <div class="card-desc">Egzoz, drift lastiği, nitro ve sollama sesleri</div>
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
        <p class="card-desc">Horizon Drift, retro ruhu modern hızla buluşturan bir yarış oyunu. Trafiği yar, drift at, müziğini aç ve ufka sür.</p>
        <div class="studio-mark">MCT YAZILIM</div>
        <div class="card-desc">Kodla gazladık 🏁</div>
      </div>
    `;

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
    const station = HD_AUDIO.getStation();
    const btn = $('#btn-toggle-radio');
    if (btn && station) {
      btn.innerHTML = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h18v11H3zM6 9l12-6M8 12a2.5 2.5 0 1 0 .01 0M14 13h4M14 16h4"/></svg> <span>${station.short}</span>`;
    }
  }

  function switchRadioInRace() {
    if ($('#radio-panel')) return;
    const st = HD_STORAGE.getState();
    const wasPaused = HD_ENGINE.isPaused();
    HD_ENGINE.setPaused(true);
    const panel = document.createElement('div');
    panel.id = 'radio-panel';
    panel.className = 'overlay-modal';
    panel.innerHTML = `<div class="modal-card"><h3>Müzik Seç</h3><div class="radio-list">${HD_DATA.RADIO_STATIONS.map((r, i) =>
      `<button type="button" class="menu-btn ${i === st.radioStationIndex ? 'on-air' : ''}" data-i="${i}">${r.name}</button>`).join('')}</div></div>`;
    panel.addEventListener('click', (e) => {
      const b = e.target.closest('[data-i]');
      if (!b && e.target !== panel) return;
      if (b) {
        st.radioStationIndex = Number(b.dataset.i);
        st.settings.music = true;
        HD_STORAGE.save();
        HD_AUDIO.unlock();
        HD_AUDIO.syncMusicSetting();
        updateRadioButtonLabel();
      }
      panel.remove();
      HD_ENGINE.setPaused(wasPaused);
    });
    $('#screen-game').appendChild(panel);
  }

  function launchRace(options) {
    lastRaceOptions = options;
    showScreen('game');
    $('#modal-pause').classList.add('hidden');
    $('#modal-result').classList.add('hidden');
    syncGameplayControlsUI();

    if (HD_STORAGE.getState().settings.controlType === 'tilt') {
      requestGyroPermission();
    }

    $('#hud-target').textContent = `${options.targetDistance || 4000}m`;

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
        $('#hud-progress-fill').style.width = `${Math.min(100, (hud.distance / hud.targetDistance) * 100)}%`;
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

  function bindHoldButton(el, inputKey) {
    if (!el) return;
    const onDown = (e) => {
      e.preventDefault();
      HD_AUDIO.unlock();
      el.classList.add('pressed');
      HD_ENGINE.setInput(inputKey, true);
    };
    const onUp = (e) => {
      e.preventDefault();
      el.classList.remove('pressed');
      HD_ENGINE.setInput(inputKey, false);
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('pointerleave', onUp);
  }

  function initControls() {
    bindHoldButton($('#ctrl-left'), 'left');
    bindHoldButton($('#ctrl-right'), 'right');
    bindHoldButton($('#ctrl-drift'), 'drift');
    bindHoldButton($('#ctrl-brake'), 'brake');
    bindHoldButton($('#ctrl-gas'), 'gas');

    const nitroBtn = $('#ctrl-nitro');
    nitroBtn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      HD_AUDIO.unlock();
      nitroBtn.classList.add('pressed');
      HD_ENGINE.triggerNitro();
    });
    nitroBtn.addEventListener('pointerup', () => nitroBtn.classList.remove('pressed'));
    nitroBtn.addEventListener('pointercancel', () => nitroBtn.classList.remove('pressed'));

    // Touch Drag Steering
    const dragZone = $('#touch-drag-zone');
    let dragStartX = null;
    dragZone.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      dragStartX = e.clientX;
      dragZone.setPointerCapture(e.pointerId);
    });
    dragZone.addEventListener('pointermove', (e) => {
      if (dragStartX === null) return;
      const dx = (e.clientX - dragStartX) / 85;
      HD_ENGINE.setInput('dragSteer', Math.max(-1, Math.min(1, dx)));
    });
    const endDrag = () => {
      dragStartX = null;
      HD_ENGINE.setInput('dragSteer', 0);
    };
    dragZone.addEventListener('pointerup', endDrag);
    dragZone.addEventListener('pointercancel', endDrag);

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
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPrompt = e;
    });

    $('#btn-install-pwa').addEventListener('click', () => {
      HD_AUDIO.playTap();
      const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
      const guide = $('#pwa-guide-text');
      const triggerBtn = $('#btn-trigger-install');

      if (deferredPrompt) {
        guide.innerHTML = `<p><strong>Horizon Drift</strong> oyununu telefonunun ana ekranına uygulama olarak ekleyip tam ekran ve kasmadan oynayabilirsin.</p>`;
        triggerBtn.classList.remove('hidden');
      } else if (isIOS) {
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
          <p><strong>Android (Chrome):</strong></p>
          <ol>
            <li>Sağ üstteki <strong>⋮ Menü</strong> simgesine dokun.</li>
            <li><strong>"Ana ekrana ekle"</strong> veya <strong>"Uygulamayı yükle"</strong> seçeneğine bas.</li>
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
    document.addEventListener('pointerdown', () => HD_AUDIO.unlock(), { once: true });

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
      launchRace({
        seasonId: st.selectedSeason,
        roadId: st.selectedRoad,
        targetDistance: 4000,
        isDailyChallenge: false
      });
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
    $('#btn-toggle-radio').addEventListener('click', switchRadioInRace);

    // Tap directly on the Radio Unit inside the Cockpit!
    $('#game-canvas').addEventListener('pointerdown', (e) => {
      if (!HD_ENGINE.isRunning() || HD_STORAGE.getState().cameraMode !== 'interior') return;
      const cvs = $('#game-canvas');
      const rect = cvs.getBoundingClientRect();
      const scaleX = cvs.width / rect.width;
      const scaleY = cvs.height / rect.height;
      const cx = (e.clientX - rect.left) * scaleX;
      const cy = (e.clientY - rect.top) * scaleY;
      const box = HD_RENDERER.getRadioHitBox(cvs.width, cvs.height, false);
      if (cx >= box.x - 10 && cx <= box.x + box.w + 10 && cy >= box.y - 10 && cy <= box.y + box.h + 15) {
        switchRadioInRace();
      }
    });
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
    showScreen('menu');
  });
})();
