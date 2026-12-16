// Horizon Drift - Game Catalog & Definitions

window.HD_DATA = {
  CARS: [
    {
      id: 'classic74',
      name: '1974 Klasik Toros',
      era: 'Eski Klasik',
      tag: 'KLASİK',
      price: 0,
      baseSpeed: 215,
      accel: 58,
      handling: 65,
      nitroPower: 60,
      driftFactor: 0.92,
      bodyStyle: 'classic',
      interiorStyle: 'wood',
      defaultColor: '#e63946',
      exhaustDual: false,
      smokeHeavy: true,
      desc: '70’lerin efsanevi klasik sedanı. Ağır egzoz dumanı ve nostaljik ahşap kokpit.'
    },
    {
      id: 'muscle69',
      name: '1969 V8 Şahin GT',
      era: 'Klasik Amerikan',
      tag: 'KLASİK V8',
      price: 1200,
      baseSpeed: 245,
      accel: 70,
      handling: 62,
      nitroPower: 74,
      driftFactor: 1.08,
      bodyStyle: 'muscle',
      interiorStyle: 'classic_sport',
      defaultColor: '#ff7b00',
      exhaustDual: true,
      smokeHeavy: true,
      desc: 'Kükreyen V8 motor, çift krom egzoz ve uzun drift kabiliyeti.'
    },
    {
      id: 'retro86',
      name: '1986 Synth Turbo',
      era: '80’ler Efsanesi',
      tag: 'RETRO 80s',
      price: 2600,
      baseSpeed: 268,
      accel: 76,
      handling: 78,
      nitroPower: 80,
      driftFactor: 1.05,
      bodyStyle: 'wedge',
      interiorStyle: 'retro80',
      defaultColor: '#ff2a85',
      exhaustDual: true,
      smokeHeavy: false,
      desc: '80’lerin ikonik kama tasarımı ve dijital retro gösterge paneli.'
    },
    {
      id: 'jdm95',
      name: '1995 Drift Spec-R',
      era: '90’lar Sokak',
      tag: 'DRİFT',
      price: 4500,
      baseSpeed: 285,
      accel: 82,
      handling: 92,
      nitroPower: 84,
      driftFactor: 1.25,
      bodyStyle: 'jdm',
      interiorStyle: 'sport90',
      defaultColor: '#00d2ff',
      exhaustDual: true,
      smokeHeavy: false,
      desc: 'Sollarken jilet gibi drift atan efsanevi 90’lar sokak makinesi.'
    },
    {
      id: 'modern24',
      name: '2024 Apex Evo RS',
      era: 'Yeni Nesil Spor',
      tag: 'YENİ',
      price: 7800,
      baseSpeed: 315,
      accel: 90,
      handling: 90,
      nitroPower: 92,
      driftFactor: 1.12,
      bodyStyle: 'supercar',
      interiorStyle: 'carbon',
      defaultColor: '#ffd000',
      exhaustDual: true,
      smokeHeavy: false,
      desc: 'Keskin LED stop lambaları, karbon kokpit ve yüksek hız dengesi.'
    },
    {
      id: 'hyper26',
      name: '2026 Hyperion X9',
      era: 'Fütüristik Hiper',
      tag: 'HİPER',
      price: 13500,
      baseSpeed: 350,
      accel: 98,
      handling: 95,
      nitroPower: 100,
      driftFactor: 1.18,
      bodyStyle: 'hyper',
      interiorStyle: 'holo',
      defaultColor: '#7b2cbf',
      exhaustDual: true,
      smokeHeavy: false,
      desc: 'Geleceğin teknolojisi, aktif aero kanat ve holografik iç kamera.'
    }
  ],

  PAINTS: [
    { id: 'crimson', name: 'Yarış Kırmızısı', hex: '#e63946', accent: '#ff8fa3', finish: 'gloss', price: 0 },
    { id: 'midnight', name: 'Gece Mavisi', hex: '#1d4ed8', accent: '#60a5fa', finish: 'metallic', price: 350 },
    { id: 'synthpink', name: 'Synthwave Neon', hex: '#ff2a85', accent: '#00f5d4', finish: 'neon', price: 650 },
    { id: 'solar', name: 'Güneş Sarısı', hex: '#ffb703', accent: '#111827', finish: 'stripe', price: 550 },
    { id: 'emerald', name: 'Zümrüt Metalik', hex: '#059669', accent: '#a7f3d0', finish: 'metallic', price: 500 },
    { id: 'matteblack', name: 'Mat Karbon Siyah', hex: '#1f2937', accent: '#ef4444', finish: 'matte', price: 800 },
    { id: 'pearlwhite', name: 'İnci Beyazı', hex: '#f1f5f9', accent: '#38bdf8', finish: 'gloss', price: 450 },
    { id: 'goldchrome', name: 'Altın Krom', hex: '#eab308', accent: '#fef08a', finish: 'chrome', price: 1400 },
    { id: 'violet', name: 'Siber Mor', hex: '#7c3aed', accent: '#f472b6', finish: 'neon', price: 950 }
  ],

  SPOILERS: [
    { id: 'none', name: 'Stok (Yok)', price: 0, gripBonus: 0 },
    { id: 'lip', name: 'Klasik Dudak Kanat', price: 300, gripBonus: 2 },
    { id: 'street', name: 'Sokak Tipi Rüzgarlık', price: 750, gripBonus: 4 },
    { id: 'gtwing', name: 'GT Karbon Kanat', price: 1500, gripBonus: 7 }
  ],

  RIMS: [
    { id: 'steel', name: 'Klasik Çelik Jant', color: '#9ca3af', price: 0 },
    { id: 'sport', name: 'Spor Siyah Alaşım', color: '#374151', price: 400 },
    { id: 'gold', name: 'Altın Ralli Jantı', color: '#facc15', price: 900 },
    { id: 'neon', name: 'Neon Cyan Jant', color: '#00f5d4', price: 1300 }
  ],

  CONSOLE_TRIMS: [
    { id: 'dark_carbon', name: 'Karbon Siyah Konsol', top: '#1e293b', bot: '#090d16', panel: '#111827', price: 0 },
    { id: 'classic_wood', name: 'Klasik Maun Ahşap', top: '#5c2d14', bot: '#291206', panel: '#3b1c0a', price: 350 },
    { id: 'brushed_alu', name: 'Fırçalanmış Alüminyum', top: '#475569', bot: '#1e293b', panel: '#334155', price: 650 },
    { id: 'neon_synth', name: 'Neon Synthwave Mor', top: '#3b0764', bot: '#140529', panel: '#240542', price: 950 },
    { id: 'luxury_cream', name: 'Lüks Krem & Altın', top: '#78350f', bot: '#451a03', panel: '#92400e', price: 1200 }
  ],

  STEERING_WHEELS: [
    { id: 'classic', name: 'Klasik İnce Direksiyon', style: 'classic', rim: '#78350f', spoke: '#cbd5e1', price: 0 },
    { id: 'sport_d', name: 'Spor D-Tipi Deri', style: 'sport_d', rim: '#111827', spoke: '#334155', price: 450 },
    { id: 'alcantara', name: 'Alcantara Yarış', style: 'alcantara', rim: '#1f2937', spoke: '#ef4444', price: 850 },
    { id: 'yoke', name: 'Hiper F1 Yoke', style: 'yoke', rim: '#0f172a', spoke: '#00f5d4', price: 1450 }
  ],

  AMBIENT_COLORS: [
    { id: 'cyan', name: 'Neon Cyan Işık', hex: '#00f5d4', price: 0 },
    { id: 'pink', name: 'Synthwave Pembe', hex: '#ff2a85', price: 300 },
    { id: 'amber', name: 'Altın Turuncu', hex: '#ffb703', price: 350 },
    { id: 'red', name: 'Kızıl Spor', hex: '#ef4444', price: 450 },
    { id: 'violet', name: 'Elektrik Mor', hex: '#a855f7', price: 550 }
  ],

  RADIOS: [
    { id: 'retro_tape', name: '80s Retro Kasetçalar', style: 'retro', desc: 'Klasik turuncu LED ekran ve kaset yuvası', price: 0 },
    { id: 'digital_led', name: 'Dijital Neon Radyo', style: 'digital', desc: 'Canlı ekolayzer çubuklu dijital ekran', price: 500 },
    { id: 'touch_media', name: 'Geniş Dokunmatik Multimedya', style: 'media', desc: 'Geniş renkli ekran ve spektrum analizörü', price: 1100 }
  ],

  RADIO_STATIONS: [
    { id: 'trtfm', short: 'TRT FM', name: 'TRT FM', tempo: 0, urls: ['https://radio-trtfm.medya.trt.com.tr/master.m3u8', 'https://radio-trtfm.live.trt.com.tr/master.m3u8'] },
    { id: 'turku', short: 'TÜRKÜ', name: 'TRT Türkü', tempo: 0, urls: ['https://radio-trtturku.medya.trt.com.tr/master.m3u8', 'https://radio-trtturku.live.trt.com.tr/master.m3u8'] },
    { id: 'kral', short: 'KRAL', name: 'Kral FM', tempo: 0, urls: ['https://dygedge.radyotvonline.net/kralfm/playlist.m3u8', 'https://dygmaster.radyotvonline.net/kralfm/playlist.m3u8'] },
    { id: 'kralpop', short: 'K.POP', name: 'Kral Pop', tempo: 0, urls: ['https://dygedge.radyotvonline.net/kralpop/playlist.m3u8'] },
    { id: 'power', short: 'POWER', name: 'PowerTürk', tempo: 0, urls: ['https://listen.powerapp.com.tr/powerturk/abr/playlist.m3u8', 'http://icast.powergroup.com.tr/PowerTurk/mpeg/128/home'] },
    { id: 'trt1', short: 'RADYO 1', name: 'TRT Radyo 1', tempo: 0, urls: ['https://radio-trtradyo1.medya.trt.com.tr/master.m3u8', 'https://nmicenotrt.mediatriple.net/trt_1.aac'] },
    { id: 'slow', short: 'SLOW', name: 'Slow Türk', tempo: 0, urls: ['https://r3.rocketcdn.com/slowturk/abr/playlist.m3u8', 'https://radyo.duhnet.tv/ak_dtvh_slowturk'] },
    { id: 'no1', short: 'NO.1', name: 'Number1 Türk', tempo: 0, urls: ['https://n10101m.mediatriple.net/videoonlylive/mtkgeuihrlfwlive/u_stream_5c9e30cf8d28e_1/playlist.m3u8'] },
    { id: 'off', short: 'KAPALI', name: 'RADYO KAPALI', tempo: 0, urls: [] }
  ],

  UPGRADES: [
    { id: 'engine', name: 'Motor Gücü', icon: '⚡', desc: 'Maksimum hızı artırır', maxLevel: 5, baseCost: 350, stepCost: 300 },
    { id: 'turbo', name: 'Turbo & Şanzıman', icon: '🚀', desc: 'Kalkış ve ivmelenmeyi hızlandırır', maxLevel: 5, baseCost: 320, stepCost: 280 },
    { id: 'tires', name: 'Lastik & Süspansiyon', icon: '🛞', desc: 'Yol tutuş ve drift kontrolünü artırır', maxLevel: 5, baseCost: 300, stepCost: 260 },
    { id: 'nitro', name: 'Nitro Enjeksiyon', icon: '🔥', desc: 'Nitro süresi ve itiş gücünü artırır', maxLevel: 5, baseCost: 350, stepCost: 300 },
    { id: 'exhaust', name: 'Performans Egzoz', icon: '💨', desc: 'Egzoz alevi, dumanı ve hız tepkisi', maxLevel: 5, baseCost: 280, stepCost: 240 }
  ],

  SEASONS: [
    {
      id: 'spring',
      name: 'İlkbahar',
      icon: '🌸',
      badge: '%10 Drift Bonusu',
      desc: 'Neon sakura vadileri, canlı mor-pembe ufuk ve lazer ızgara.',
      skyTop: '#16093b',
      skyMid: '#9d174d',
      skyBot: '#ff5e9c',
      sunColor: '#fde047',
      grassA: '#134e4a',
      grassB: '#0f3d3a',
      neonGrid: 'rgba(244, 114, 182, 0.55)',
      neonRail: '#00f5d4',
      rumbleA: '#ff2a85',
      rumbleB: '#00f5d4',
      mtnFar: '#31105e',
      mtnNear: '#1b0b3b',
      propType: 'blossom',
      coinMult: 1.0,
      driftMult: 1.1,
      gripMod: 1.0
    },
    {
      id: 'summer',
      name: 'Yaz',
      icon: '☀️',
      badge: '%15 Hız Altını',
      desc: 'Neon palmiyeli Miami sahili, turkuaz şeritler ve altın günbatımı.',
      skyTop: '#120833',
      skyMid: '#be185d',
      skyBot: '#ff7b00',
      sunColor: '#ffe600',
      grassA: '#1b1145',
      grassB: '#140b36',
      neonGrid: 'rgba(0, 245, 212, 0.55)',
      neonRail: '#ff2a85',
      rumbleA: '#00f5d4',
      rumbleB: '#ff2a85',
      mtnFar: '#4c1d95',
      mtnNear: '#2e1065',
      propType: 'palm',
      coinMult: 1.15,
      driftMult: 1.0,
      gripMod: 1.04
    },
    {
      id: 'autumn',
      name: 'Sonbahar',
      icon: '🍂',
      badge: '%20 Sollama Ödülü',
      desc: 'Elektrik moru gökyüzü, ateş turuncusu neon orman ve hızlı virajlar.',
      skyTop: '#1f0836',
      skyMid: '#7e22ce',
      skyBot: '#ff4d4d',
      sunColor: '#ff9f1a',
      grassA: '#3b1526',
      grassB: '#2b0e1b',
      neonGrid: 'rgba(251, 146, 60, 0.58)',
      neonRail: '#facc15',
      rumbleA: '#ff6b00',
      rumbleB: '#facc15',
      mtnFar: '#4a1242',
      mtnNear: '#2b0926',
      propType: 'autumn',
      coinMult: 1.2,
      driftMult: 1.15,
      gripMod: 0.96
    },
    {
      id: 'winter',
      name: 'Kış',
      icon: '❄️',
      badge: '%25 Nitro & Drift',
      desc: 'Kuzey ışıkları, buz mavisi neon zemin ve uzun drift keyfi!',
      skyTop: '#060c26',
      skyMid: '#1e1b4b',
      skyBot: '#06b6d4',
      sunColor: '#e0f2fe',
      grassA: '#172554',
      grassB: '#0f172a',
      neonGrid: 'rgba(56, 189, 248, 0.65)',
      neonRail: '#38bdf8',
      rumbleA: '#38bdf8',
      rumbleB: '#e0f2fe',
      mtnFar: '#1e3a8a',
      mtnNear: '#0f172a',
      propType: 'pine',
      coinMult: 1.25,
      driftMult: 1.25,
      gripMod: 0.88
    }
  ],

  ROADS: [
    {
      id: 'normal',
      name: 'Normal Yol',
      icon: '🛣️',
      desc: 'Açık hava, net görüş ve yüksek hız şeritleri.',
      rewardMult: 1.0,
      gripMod: 1.0,
      fogDensity: 0,
      rain: false,
      night: false,
      desert: false
    },
    {
      id: 'rainy',
      name: 'Yağmurlu Yol',
      icon: '🌧️',
      desc: 'Sağanak yağış, ıslak zemin yansıması ve silecekler.',
      rewardMult: 1.25,
      gripMod: 0.86,
      fogDensity: 0.18,
      rain: true,
      night: false,
      desert: false
    },
    {
      id: 'desert',
      name: 'Çöl Yolu',
      icon: '🏜️',
      desc: 'Kızgın kum tepeleri, kaktüsler ve gün batımı.',
      rewardMult: 1.2,
      gripMod: 0.95,
      fogDensity: 0.08,
      rain: false,
      night: false,
      desert: true
    },
    {
      id: 'foggy',
      name: 'Sisli Yol',
      icon: '🌫️',
      desc: 'Yoğun sis, parlayan stoplar ve yakın sollama heyecanı.',
      rewardMult: 1.3,
      gripMod: 0.94,
      fogDensity: 0.62,
      rain: false,
      night: false,
      desert: false
    },
    {
      id: 'night',
      name: 'Gece Yolu',
      icon: '🌙',
      desc: 'Neon ışıklar, uzun farlar ve yıldızlı gece yarışı.',
      rewardMult: 1.35,
      gripMod: 0.98,
      fogDensity: 0.12,
      rain: false,
      night: true,
      desert: false
    }
  ],

  DAILY_REWARDS: [
    { day: 1, label: '1. Gün', rewardType: 'coins', amount: 250, icon: '🪙', text: '250 Altın' },
    { day: 2, label: '2. Gün', rewardType: 'coins', amount: 450, icon: '🪙', text: '450 Altın' },
    { day: 3, label: '3. Gün', rewardType: 'coins', amount: 700, icon: '💰', text: '700 Altın' },
    { day: 4, label: '4. Gün', rewardType: 'coins', amount: 1000, icon: '💰', text: '1.000 Altın' },
    { day: 5, label: '5. Gün', rewardType: 'paint', paintId: 'synthpink', fallbackCoins: 1200, icon: '🎨', text: 'Neon Boya' },
    { day: 6, label: '6. Gün', rewardType: 'coins', amount: 1600, icon: '💎', text: '1.600 Altın' },
    { day: 7, label: '7. Gün', rewardType: 'coins', amount: 3000, icon: '👑', text: '3.000 Altın' }
  ],

  ACHIEVEMENTS: [
    { id: 'ov_10', title: 'İlk Kıvılcım', desc: 'Toplam 10 araç solla', stat: 'overtakes', target: 10, reward: 200, icon: '🏎️' },
    { id: 'ov_75', title: 'Makas Ustası', desc: 'Toplam 75 araç solla', stat: 'overtakes', target: 75, reward: 600, icon: '⚡' },
    { id: 'ov_250', title: 'Otoyol Efsanesi', desc: 'Toplam 250 araç solla', stat: 'overtakes', target: 250, reward: 1800, icon: '👑' },
    { id: 'drift_10', title: 'Yanlama Başlangıcı', desc: 'Sollarken 10 kez drift yap', stat: 'driftOvertakes', target: 10, reward: 350, icon: '💨' },
    { id: 'drift_50', title: 'Drift Kralı', desc: 'Sollarken 50 kez drift yap', stat: 'driftOvertakes', target: 50, reward: 1200, icon: '🔥' },
    { id: 'speed_260', title: 'Rüzgarı Del', desc: '260 km/s hıza ulaş', stat: 'maxSpeed', target: 260, reward: 400, icon: '🚀' },
    { id: 'speed_330', title: 'Ses Duvarı', desc: '330 km/s hıza ulaş', stat: 'maxSpeed', target: 330, reward: 1500, icon: '🌠' },
    { id: 'dist_10k', title: 'Uzun Yol Şoförü', desc: 'Toplam 10 km yol katet', stat: 'totalDistance', target: 10000, reward: 450, icon: '🛣️' },
    { id: 'dist_50k', title: 'Kıtalararası', desc: 'Toplam 50 km yol katet', stat: 'totalDistance', target: 50000, reward: 1600, icon: '🌍' },
    { id: 'nitro_20', title: 'Nitro Bağımlısı', desc: '20 kez Nitro ateşle', stat: 'nitroUses', target: 20, reward: 400, icon: '🔵' },
    { id: 'night_3', title: 'Gece Şövalyesi', desc: 'Gece yolunda 3 yarış tamamla', stat: 'nightRaces', target: 3, reward: 650, icon: '🌙' },
    { id: 'rain_3', title: 'Fırtına Avcısı', desc: 'Yağmurlu veya Sisli yolda 3 yarış tamamla', stat: 'weatherRaces', target: 3, reward: 650, icon: '🌧️' }
  ]
};

// Yeni araçlar: id, ad, sınıf, gövde, fiyat, hız, ivme, yol tutuş, renk, açıklama
[
  ['hm124', 'Hacı Murat 124', 'NOSTALJİ', 'sedan', 500, 205, 55, 66, 'emerald', 'Mahallenin emektarı, küçük ama inatçı.'],
  ['sahin', 'Şahin S', 'EFSANE', 'sedan', 900, 228, 64, 66, 'pearlwhite', 'Modifiye kültürünün yıldızı.'],
  ['kartal', 'Kartal SLX', 'STATION', 'wagon', 1600, 232, 62, 70, 'midnight', 'Bagajı geniş, gönlü geniş.'],
  ['torossw', 'Toros Station', 'STATION', 'wagon', 2000, 225, 66, 68, 'solar', 'Yayla yollarının yorulmaz aracı.'],
  ['dolmus', 'Dolmuş Minibüs', 'DOLMUŞ', 'van', 2400, 238, 72, 60, 'solar', 'Müsait bir yerde inecek var!'],
  ['pikap', 'Anadolu Pikap', 'PİKAP', 'pickup', 3200, 255, 74, 72, 'crimson', 'Yükü de taşır, drifti de atar.'],
  ['voltsuv', 'Yerli Volt SUV', 'ELEKTRİKLİ', 'suv', 6500, 295, 92, 82, 'midnight', 'Yerli ruhlu sessiz roket.'],
  ['voltsedan', 'Yerli Volt Sedan', 'ELEKTRİKLİ', 'fastback', 7200, 308, 93, 86, 'pearlwhite', 'Akıcı hatlar, anında tork.'],
  ['yildizs', 'Alman Yıldızı S', 'LÜKS', 'fastback', 9000, 320, 88, 88, 'matteblack', 'Makam konforu, otoban gücü.'],
  ['yildizg', 'Alman Yıldızı G', 'ARAZİ', 'suv', 11000, 300, 86, 80, 'matteblack', 'Köşeli, heybetli, durdurulamaz.']
].forEach(([id, name, tag, shape, price, baseSpeed, accel, handling, paint, desc]) => {
  const modern = price >= 6500;
  HD_DATA.CARS.push({
    id, name, tag, shape, price, baseSpeed, accel, handling, paint, desc,
    era: modern ? 'Yeni Nesil' : 'Yerli Klasik',
    nitroPower: accel, driftFactor: 1.05,
    bodyStyle: modern ? 'jdm' : 'classic',
    interiorStyle: modern ? 'carbon' : 'wood',
    defaultColor: '#e63946', exhaustDual: modern, smokeHeavy: !modern
  });
});
