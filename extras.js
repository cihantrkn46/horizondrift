// Ek paket: yeni araçlar, başarımlar, manuel gaz, tuş düzeni, start ışıkları, kaza efekti
(function () {
  const st = HD_STORAGE.getState(), $ = (s) => document.querySelector(s);
  if (!st.manualGasV2) { st.settings.autoGas = false; st.manualGasV2 = true; HD_STORAGE.save(); }

  HD_DATA.CARS.forEach((c) => { c.price = Math.round(c.price * 1.6 / 50) * 50; });
  [['kamyonet', 'Nakliyeci Kamyonet', 'pickup', 5200, 250, 70, 70], ['minivan', 'Aile Minivanı', 'van', 7800, 268, 78, 76],
   ['dagci', 'Dağ Canavarı 4x4', 'suv', 14000, 312, 90, 84], ['simsek', 'Anadolu Şimşeği', 'fastback', 26000, 355, 96, 94]
  ].forEach(([id, name, shape, price, baseSpeed, accel, handling]) => HD_DATA.CARS.push({
    id, name, shape, price, baseSpeed, accel, handling, tag: 'YENİ', era: 'Yeni Nesil', nitroPower: accel, driftFactor: 1.08,
    bodyStyle: 'jdm', interiorStyle: 'carbon', defaultColor: '#e63946', paint: 'crimson', exhaustDual: true, smokeHeavy: false, desc: name + ' garajda.'
  }));
  [['race_5', 'Acemi Şoför', 'racesCompleted', 5, 150], ['race_50', 'Yolların Ustası', 'racesCompleted', 50, 900],
   ['ov_1000', 'Trafik Canavarı', 'overtakes', 1000, 3000], ['dist_100k', 'Anadolu Turu', 'totalDistance', 100000, 2000],
   ['nit_100', 'Nitro Tutkunu', 'nitroUses', 100, 700]
  ].forEach(([id, title, stat, target, reward]) => HD_DATA.ACHIEVEMENTS.push({ id, title, desc: `Hedef: ${target}`, stat, target, reward, icon: '🏅' }));

  const css = document.createElement('style');
  css.textContent = `
  .fx{position:absolute;inset:0;pointer-events:none;z-index:11}
  .lights{display:flex;gap:14px;justify-content:center;align-items:flex-start;padding-top:22vh}
  .lights i{width:44px;height:44px;border-radius:50%;background:#222;border:4px solid #000}
  .lights i.r{background:#ff2a50;box-shadow:0 0 24px #ff2a50}.lights i.g{background:#22e06b;box-shadow:0 0 24px #22e06b}
  .crack{background:repeating-conic-gradient(from 7deg at 62% 45%,transparent 0 17deg,rgba(255,255,255,.55) 17deg 17.5deg),radial-gradient(circle at 62% 45%,#fff8,transparent 18%,#f0002066)}
  #rot{display:none;position:fixed;inset:0;z-index:200;background:#090616;color:#fff;align-items:center;justify-content:center;font-size:1.3rem;text-align:center}
  @media (orientation:portrait) and (pointer:coarse){body:has(#screen-game.active) #rot{display:flex}}
  @media (orientation:landscape) and (max-height:520px){.ctrl-pad{width:62px!important;height:62px!important;min-width:0!important}.action-col{flex-direction:column}.hud-subbar{transform:scale(.85)}}
  body.editing .ctrl-pad{outline:2px dashed #ffd000;touch-action:none}
  #edit-bar{position:fixed;top:40%;left:50%;transform:translateX(-50%);z-index:150;display:flex;gap:8px}`;
  document.head.appendChild(css);
  document.body.insertAdjacentHTML('beforeend', '<div id="rot">📱↻<br>Telefonu yan çevir</div>');

  function fx(cls, html, ms) {
    const d = document.createElement('div'); d.className = 'fx ' + cls; d.innerHTML = html || '';
    $('#screen-game').appendChild(d); setTimeout(() => d.remove(), ms);
  }
  const start = HD_ENGINE.startRace;
  HD_ENGINE.startRace = (o) => {
    document.documentElement.requestFullscreen?.().then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
    start({ ...o, onPopupEvent: (text, kind) => {
      o.onPopupEvent(text, kind);
      const n = Number(text), go = text.includes('BAŞLA');
      if (n || go) fx('lights', [1, 2, 3].map((i) => `<i class="${go ? 'g' : i <= 4 - n ? 'r' : ''}"></i>`).join(''), 900);
      if (kind === 'crash') fx('crack', '', 800);
    } });
  };
  window.addEventListener('resize', () => { if (innerHeight > innerWidth && HD_ENGINE.isRunning() && !HD_ENGINE.isPaused()) $('#btn-pause').click(); });

  // Tuş yerleşimi
  const KEY = 'hd_layout';
  let pos = {}; try { pos = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
  const pads = [...document.querySelectorAll('.ctrl-pad')];
  const apply = () => pads.forEach((b) => { const p = pos[b.id]; b.style.translate = p ? `${p[0]}px ${p[1]}px` : ''; });
  apply();
  let drag = null;
  pads.forEach((b) => b.addEventListener('pointerdown', (e) => {
    if (!document.body.classList.contains('editing')) return;
    const p = pos[b.id] || [0, 0]; drag = { b, x: e.clientX - p[0], y: e.clientY - p[1] }; b.setPointerCapture(e.pointerId);
  }));
  window.addEventListener('pointermove', (e) => { if (drag) { pos[drag.b.id] = [e.clientX - drag.x, e.clientY - drag.y]; apply(); } });
  window.addEventListener('pointerup', () => { drag = null; });

  function edit() {
    const game = $('#screen-game'), set = $('#screen-settings');
    set.classList.remove('active'); game.classList.add('active'); document.body.classList.add('editing');
    ['#steer-buttons-group', '#ctrl-gas'].forEach((s) => $(s).classList.remove('hidden'));
    document.body.insertAdjacentHTML('beforeend', '<div id="edit-bar"><button class="action-big-btn" id="ed-ok">Kaydet</button><button class="menu-btn" id="ed-reset">Sıfırla</button></div>');
    $('#ed-reset').onclick = () => { pos = {}; apply(); };
    $('#ed-ok').onclick = () => {
      try { localStorage.setItem(KEY, JSON.stringify(pos)); } catch (e) {}
      document.body.classList.remove('editing'); $('#edit-bar').remove(); game.classList.remove('active'); set.classList.add('active');
    };
  }
  const body = $('#settings-body');
  new MutationObserver(() => {
    if ($('#btn-edit-layout') || !body.firstElementChild) return;
    body.insertAdjacentHTML('afterbegin', '<button id="btn-edit-layout" class="action-big-btn" type="button">🕹️ Tuş yerlerini değiştir</button>');
    $('#btn-edit-layout').onclick = edit;
  }).observe(body, { childList: true });
})();
