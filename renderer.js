// Horizon Drift - Neon Pseudo-3D Road, Weather, Exhaust & Wide Customizable Radio Cockpit Renderer

window.HD_RENDERER = (function () {
  const STARS = Array.from({ length: 56 }, () => ({
    x: Math.random(),
    y: Math.random() * 0.52,
    r: 0.8 + Math.random() * 1.5,
    phase: Math.random() * Math.PI * 2
  }));

  const SKYLINE = Array.from({ length: 28 }, (_, i) => ({
    wFrac: 0.025 + ((i * 17) % 10) * 0.0025,
    hFrac: 0.22 + ((i * 29) % 13) * 0.055,
    winColor: i % 3 === 0 ? '#00f5d4' : i % 3 === 1 ? '#ff2a85' : '#fde047'
  }));

  function shadeColor(hex, percent) {
    const num = parseInt(hex.replace('#', ''), 16);
    const amt = Math.round(2.55 * percent);
    const R = Math.max(0, Math.min(255, (num >> 16) + amt));
    const G = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
    const B = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
    return `rgb(${R},${G},${B})`;
  }

  function drawSkyAndHorizon(ctx, w, h, horizonY, season, road, skyOffset, timeSec, quality) {
    const grad = ctx.createLinearGradient(0, 0, 0, horizonY);
    if (road.night) {
      grad.addColorStop(0, '#050218');
      grad.addColorStop(0.5, '#1e0845');
      grad.addColorStop(1, '#9d174d');
    } else if (road.rain) {
      grad.addColorStop(0, '#0b1026');
      grad.addColorStop(0.55, '#1e1b4b');
      grad.addColorStop(1, '#0891b2');
    } else if (road.desert) {
      grad.addColorStop(0, '#1e1042');
      grad.addColorStop(0.45, '#be123c');
      grad.addColorStop(1, '#f59e0b');
    } else if (road.fogDensity > 0.4) {
      grad.addColorStop(0, '#1e1b4b');
      grad.addColorStop(0.55, '#4c1d95');
      grad.addColorStop(1, '#38bdf8');
    } else {
      grad.addColorStop(0, season.skyTop);
      grad.addColorStop(0.55, season.skyMid);
      grad.addColorStop(1, season.skyBot);
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, horizonY + 2);

    // Stars & Aurora glow
    if (road.night || season.id === 'winter') {
      for (let i = 0; i < STARS.length; i++) {
        const s = STARS[i];
        const alpha = 0.4 + 0.6 * Math.sin(timeSec * 2.4 + s.phase);
        ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        ctx.fillRect(((s.x * w - skyOffset * 0.14) % w + w) % w, s.y * horizonY * 1.6, s.r, s.r);
      }
    }

    // Retro Segmented Sun / Moon with outer neon halo
    const sunX = w * 0.5 - ((skyOffset * 0.22) % (w * 0.38));
    const sunR = Math.min(w, h) * 0.15;
    const sunY = horizonY - sunR * 0.52;

    if (road.fogDensity < 0.55) {
      const halo = ctx.createRadialGradient(sunX, sunY, sunR * 0.6, sunX, sunY, sunR * 2.1);
      halo.addColorStop(0, road.id === 'neon_tunnel' ? 'rgba(119, 172, 180, 0.18)' : 'rgba(203, 143, 112, 0.12)');
      halo.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR * 2.1, 0, Math.PI * 2);
      ctx.fill();

      ctx.save();
      ctx.beginPath();
      ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
      ctx.clip();

      const sunGrad = ctx.createLinearGradient(0, sunY - sunR, 0, sunY + sunR);
      if (road.night) {
        sunGrad.addColorStop(0, '#e0f2fe');
        sunGrad.addColorStop(1, '#c084fc');
      } else if (road.desert) {
        sunGrad.addColorStop(0, '#fef08a');
        sunGrad.addColorStop(1, '#ca765f');
      } else {
        sunGrad.addColorStop(0, season.sunColor);
        sunGrad.addColorStop(1, '#ff2a85');
      }
      ctx.fillStyle = sunGrad;
      ctx.fillRect(sunX - sunR, sunY - sunR, sunR * 2, sunR * 2);

      // Synthwave cuts
      ctx.fillStyle = road.night ? '#4c1d95' : road.desert ? '#be123c' : season.skyMid;
      for (let k = 0; k < 5; k++) {
        const sliceY = sunY + sunR * (0.08 + k * 0.18);
        ctx.fillRect(sunX - sunR, sliceY, sunR * 2, 2 + k * 1.4);
      }
      ctx.restore();
    }

    // Parallax Mountains
    drawMountains(ctx, w, horizonY, skyOffset * 0.32, sunR * 0.95, road.night ? '#1a0b38' : road.desert ? '#6d1b3b' : season.mtnFar, 1.0);
    if (quality !== 'low') {
      drawMountains(ctx, w, horizonY, skyOffset * 0.62, sunR * 0.6, road.night ? '#0f0624' : road.desert ? '#3f0e25' : season.mtnNear, 1.45);
      // Neon City Skyline Silhouettes
      drawNeonSkyline(ctx, w, horizonY, skyOffset * 0.78, sunR * 0.55);
    }

    // Vivid Neon Horizon Laser Line
    const hGlow = ctx.createLinearGradient(0, horizonY - 8, 0, horizonY + 4);
    hGlow.addColorStop(0, 'rgba(0, 245, 212, 0)');
    hGlow.addColorStop(0.7, road.id === 'neon_tunnel' ? 'rgba(119, 172, 180, 0.3)' : 'rgba(203, 143, 112, 0.18)');
    hGlow.addColorStop(1, 'rgba(150, 124, 112, 0.08)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, horizonY - 6, w, 9);
  }

  function drawNeonSkyline(ctx, w, horizonY, offset, maxH) {
    const bx = -((offset % w) + w) % w;
    for (let pass = 0; pass < 2; pass++) {
      let curX = bx + pass * w;
      for (let i = 0; i < SKYLINE.length; i++) {
        const b = SKYLINE[i];
        const bw = b.wFrac * w;
        const bh = b.hFrac * maxH;
        if (curX + bw > 0 && curX < w) {
          ctx.fillStyle = '#0c0622';
          ctx.fillRect(curX, horizonY - bh, bw - 2, bh);
          ctx.fillStyle = b.winColor;
          ctx.fillRect(curX + 2, horizonY - bh, bw - 6, 2);
          if (bh > 16) {
            ctx.fillRect(curX + 4, horizonY - bh + 6, 3, 3);
            if (bw > 14) ctx.fillRect(curX + bw - 9, horizonY - bh + 12, 3, 3);
          }
        }
        curX += bw;
      }
    }
  }

  function drawMountains(ctx, w, horizonY, offset, amp, color, freq) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, horizonY);
    const steps = 16;
    for (let i = 0; i <= steps; i++) {
      const px = (i / steps) * w;
      const worldX = px + offset;
      const mh =
        (Math.sin(worldX * 0.004 * freq) * 0.5 +
          Math.cos(worldX * 0.011 * freq) * 0.35 +
          Math.sin(worldX * 0.023 * freq) * 0.15 +
          1) *
        0.5 *
        amp;
      ctx.lineTo(px, horizonY - mh);
    }
    ctx.lineTo(w, horizonY);
    ctx.closePath();
    ctx.fill();
  }

  function drawQuad(ctx, x1, y1, w1, x2, y2, w2, color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1 - w1, y1);
    ctx.lineTo(x2 - w2, y2);
    ctx.lineTo(x2 + w2, y2);
    ctx.lineTo(x1 + w1, y1);
    ctx.closePath();
    ctx.fill();
  }

  function drawNeonArch(ctx, cx, y, halfW, scale, season, road) {
    if (halfW < 18) return;
    const archH = halfW * 0.85;
    const col = road.desert ? '#facc15' : season.neonRail || '#00f5d4';
    const col2 = '#ff2a85';
    ctx.save();
    ctx.strokeStyle = col;
    ctx.lineWidth = Math.max(2, scale * 10);
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 1.15, y);
    ctx.lineTo(cx - halfW * 1.05, y - archH);
    ctx.lineTo(cx + halfW * 1.05, y - archH);
    ctx.lineTo(cx + halfW * 1.15, y);
    ctx.stroke();

    ctx.strokeStyle = col2;
    ctx.lineWidth = Math.max(1.5, scale * 5);
    ctx.beginPath();
    ctx.moveTo(cx - halfW * 0.9, y - archH * 0.92);
    ctx.lineTo(cx + halfW * 0.9, y - archH * 0.92);
    ctx.stroke();
    ctx.restore();
  }

  function drawRoadsideProp(ctx, type, x, y, scale, night) {
    const size = scale * 138;
    if (size < 3 || size > 440) return;

    if (type === 'lamp' || night) {
      const poleH = size * 1.18;
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(x - size * 0.04, y - poleH, Math.max(2, size * 0.08), poleH);
      ctx.fillStyle = '#00f5d4';
      ctx.fillRect(x - size * 0.18, y - poleH, size * 0.36, Math.max(2, size * 0.09));
      ctx.fillStyle = 'rgba(0, 245, 212, 0.2)';
      ctx.beginPath();
      ctx.arc(x, y - poleH, size * 0.45, 0, Math.PI * 2);
      ctx.fill();
      if (type === 'lamp') return;
    }

    if (type === 'cactus') {
      ctx.fillStyle = '#10b981';
      const cw = Math.max(3, size * 0.16);
      ctx.fillRect(x - cw / 2, y - size * 0.85, cw, size * 0.85);
      ctx.fillRect(x - cw * 1.8, y - size * 0.6, cw * 1.4, cw * 0.7);
      ctx.fillRect(x - cw * 1.8, y - size * 0.78, cw * 0.7, size * 0.22);
      ctx.fillRect(x + cw * 0.4, y - size * 0.5, cw * 1.4, cw * 0.7);
      ctx.fillRect(x + cw * 1.1, y - size * 0.7, cw * 0.7, size * 0.24);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(x - cw * 0.3, y - size * 0.92, cw * 0.6, cw * 0.5);
      return;
    }

    if (type === 'palm') {
      ctx.fillStyle = '#6f604d';
      ctx.fillRect(x - size * 0.05, y - size * 0.92, Math.max(2, size * 0.1), size * 0.92);
      ctx.fillStyle = '#566c50';
      for (let a = -2; a <= 2; a++) {
        ctx.beginPath();
        ctx.ellipse(x + a * size * 0.17, y - size * 0.9 + Math.abs(a) * size * 0.05, size * 0.24, size * 0.065, a * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      return;
    }

    if (type === 'pine') {
      ctx.fillStyle = '#5a5042';
      ctx.fillRect(x - size * 0.06, y - size * 0.25, Math.max(2, size * 0.12), size * 0.25);
      ctx.fillStyle = '#31543a';
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.lineTo(x - size * 0.36, y - size * 0.22);
      ctx.lineTo(x + size * 0.36, y - size * 0.22);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#b8c3b8';
      ctx.beginPath();
      ctx.moveTo(x, y - size);
      ctx.lineTo(x - size * 0.18, y - size * 0.62);
      ctx.lineTo(x + size * 0.18, y - size * 0.62);
      ctx.closePath();
      ctx.fill();
      return;
    }

    // Seasonal roadside trees in subdued, natural colors
    ctx.fillStyle = '#5a4737';
    ctx.fillRect(x - size * 0.06, y - size * 0.45, Math.max(2, size * 0.12), size * 0.45);
    ctx.fillStyle = type === 'blossom' ? '#b77976' : '#9b744b';
    ctx.beginPath();
    ctx.arc(x, y - size * 0.65, size * 0.33, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = type === 'blossom' ? '#d8b0a7' : '#c0a071';
    ctx.beginPath();
    ctx.arc(x - size * 0.12, y - size * 0.72, size * 0.18, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawTrafficCar(ctx, car, x, y, roadW, night, fogAlpha) {
    const w = roadW * (car.kind === 'truck' ? 0.54 : 0.46);
    const h = w * 0.56;
    if (w < 4) return;

    if (car.kind === 'coin') {
      const r = roadW * 0.09;
      ctx.fillStyle = '#ffd000';
      ctx.strokeStyle = '#fff3a3';
      ctx.lineWidth = Math.max(1, r * 0.22);
      ctx.beginPath();
      ctx.ellipse(x, y - r * 1.4, r * (0.35 + 0.65 * Math.abs(Math.sin(performance.now() / 220))), r, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      return;
    }

    ctx.save();
    ctx.translate(x, y);

    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.56, h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#090d16';
    ctx.fillRect(-w * 0.48, -h * 0.25, w * 0.16, h * 0.26);
    ctx.fillRect(w * 0.32, -h * 0.25, w * 0.16, h * 0.26);

    if (car.kind === 'minibus') {
      ctx.fillStyle = car.color;
      ctx.fillRect(-w * 0.45, -h * 1.22, w * 0.9, h * 1.04);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-w * 0.36, -h * 1.12, w * 0.72, h * 0.42);
    } else if (car.kind === 'suv') {
      ctx.fillStyle = car.color;
      ctx.fillRect(-w * 0.46, -h * 1.08, w * 0.92, h * 0.9);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-w * 0.34, -h * 0.98, w * 0.68, h * 0.34);
    } else if (car.kind === 'truck') {
      ctx.fillStyle = car.color;
      ctx.fillRect(-w * 0.46, -h * 1.35, w * 0.92, h * 1.15);
      ctx.fillStyle = shadeColor(car.color, -25);
      ctx.fillRect(-w * 0.40, -h * 1.25, w * 0.80, h * 0.62);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-w * 0.46, -h * 0.32, w * 0.92, h * 0.14);
    } else {
      ctx.fillStyle = car.color;
      ctx.beginPath();
      ctx.moveTo(-w * 0.48, -h * 0.18);
      ctx.lineTo(-w * 0.43, -h * 0.62);
      ctx.lineTo(-w * 0.28, -h * 0.98);
      ctx.lineTo(w * 0.28, -h * 0.98);
      ctx.lineTo(w * 0.43, -h * 0.62);
      ctx.lineTo(w * 0.48, -h * 0.18);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.moveTo(-w * 0.30, -h * 0.62);
      ctx.lineTo(-w * 0.22, -h * 0.90);
      ctx.lineTo(w * 0.22, -h * 0.90);
      ctx.lineTo(w * 0.30, -h * 0.62);
      ctx.closePath();
      ctx.fill();
    }

    // tampon, plaka ve taksi tabelası
    ctx.fillStyle = '#111827';
    ctx.fillRect(-w * 0.47, -h * 0.24, w * 0.94, h * 0.1);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-w * 0.13, -h * 0.38, w * 0.26, h * 0.12);
    if (car.kind === 'taxi') {
      ctx.fillRect(-w * 0.14, -h * 1.17, w * 0.28, h * 0.18);
      ctx.fillStyle = '#111827';
      ctx.font = `bold ${h * 0.15}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('TAKSİ', 0, -h * 1.02);
    }

    const glow = night || fogAlpha > 0.3 ? 1 : 0.88;
    ctx.fillStyle = `rgba(255, 45, 70, ${glow})`;
    ctx.fillRect(-w * 0.42, -h * 0.50, w * 0.22, h * 0.14);
    ctx.fillRect(w * 0.20, -h * 0.50, w * 0.22, h * 0.14);
    if (night || fogAlpha > 0.25) {
      ctx.fillStyle = 'rgba(150, 121, 111, 0.18)';
      ctx.beginPath();
      ctx.arc(-w * 0.31, -h * 0.43, w * 0.25, 0, Math.PI * 2);
      ctx.arc(w * 0.31, -h * 0.43, w * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawPlayerCarExterior(ctx, cx, cy, scale, carDef, cfg, stateFlags) {
    const paint = HD_DATA.PAINTS.find((p) => p.id === cfg.paint) || HD_DATA.PAINTS[0];
    const rims = HD_DATA.RIMS.find((r) => r.id === cfg.rims) || HD_DATA.RIMS[0];
    const spoilerId = cfg.spoiler || 'none';
    const bodyKit = cfg.bodyKit || 'stock';

    const w = 138 * scale;
    const h = 76 * scale;
    const bodyColor = paint.hex;
    const darkBody = shadeColor(bodyColor, -28);
    const lightBody = shadeColor(bodyColor, 18);

    const driftAngle = stateFlags.driftAngle || 0;
    const steerRoll = (stateFlags.steer || 0) * 0.055;
    const bounce = stateFlags.bounce || 0;

    ctx.save();
    ctx.translate(cx, cy + bounce);
    ctx.rotate(driftAngle * 0.26 + steerRoll);

    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.beginPath();
    ctx.ellipse(0, h * 0.1, w * 0.58, h * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    const tireW = w * 0.17;
    const tireH = h * 0.30;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-w * 0.50, -h * 0.18, tireW, tireH);
    ctx.fillRect(w * 0.50 - tireW, -h * 0.18, tireW, tireH);
    ctx.fillStyle = rims.color;
    ctx.fillRect(-w * 0.48, -h * 0.06, tireW * 0.55, h * 0.07);
    ctx.fillRect(w * 0.48 - tireW * 0.55, -h * 0.06, tireW * 0.55, h * 0.07);

    const isClassic = carDef.bodyStyle === 'classic' || carDef.bodyStyle === 'muscle';
    const isHyper = carDef.bodyStyle === 'supercar' || carDef.bodyStyle === 'hyper';

    // [sağ yarı dış hat], [cam: üst genişlik, üst y, alt genişlik, alt y]
    const SHAPES = {
      sedan: [[[0.48, 0.1], [0.48, 0.6], [0.34, 0.64], [0.27, 1.08]], [0.23, 1.02, 0.29, 0.68]],
      wagon: [[[0.48, 0.1], [0.48, 0.62], [0.42, 1.18], [0.34, 1.24]], [0.34, 1.14, 0.39, 0.7]],
      suv: [[[0.52, 0.1], [0.53, 0.72], [0.43, 1.22], [0.3, 1.3]], [0.32, 1.18, 0.41, 0.78]],
      van: [[[0.5, 0.1], [0.5, 1.3], [0.45, 1.56], [0.3, 1.6]], [0.39, 1.46, 0.41, 0.86]],
      pickup: [[[0.52, 0.1], [0.52, 0.68], [0.3, 0.68], [0.25, 1.22]], [0.21, 1.14, 0.25, 0.76]],
      fastback: [[[0.53, 0.1], [0.5, 0.52], [0.35, 0.72], [0.2, 1.0]], [0.18, 0.95, 0.31, 0.68]]
    };
    const sh = SHAPES[carDef.shape];
    if (sh) {
      const [out, [tw, ty, bw, by]] = sh;
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      out.forEach(([x, y]) => ctx.lineTo(w * x, -h * y));
      [...out].reverse().forEach(([x, y]) => ctx.lineTo(-w * x, -h * y));
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#10162e';
      ctx.beginPath();
      ctx.moveTo(-w * tw, -h * ty);
      ctx.lineTo(w * tw, -h * ty);
      ctx.lineTo(w * bw, -h * by);
      ctx.lineTo(-w * bw, -h * by);
      ctx.closePath();
      ctx.fill();
    } else {
    ctx.fillStyle = bodyColor;
    ctx.beginPath();
    if (isClassic) {
      ctx.moveTo(-w * 0.49, -h * 0.10);
      ctx.lineTo(-w * 0.47, -h * 0.58);
      ctx.lineTo(-w * 0.32, -h * 0.96);
      ctx.lineTo(w * 0.32, -h * 0.96);
      ctx.lineTo(w * 0.47, -h * 0.58);
      ctx.lineTo(w * 0.49, -h * 0.10);
    } else if (isHyper) {
      ctx.moveTo(-w * 0.54, -h * 0.08);
      ctx.lineTo(-w * 0.49, -h * 0.50);
      ctx.lineTo(-w * 0.26, -h * 0.84);
      ctx.lineTo(w * 0.26, -h * 0.84);
      ctx.lineTo(w * 0.49, -h * 0.50);
      ctx.lineTo(w * 0.54, -h * 0.08);
    } else {
      ctx.moveTo(-w * 0.51, -h * 0.10);
      ctx.lineTo(-w * 0.46, -h * 0.54);
      ctx.lineTo(-w * 0.29, -h * 0.88);
      ctx.lineTo(w * 0.29, -h * 0.88);
      ctx.lineTo(w * 0.46, -h * 0.54);
      ctx.lineTo(w * 0.51, -h * 0.10);
    }
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = lightBody;
    ctx.beginPath();
    ctx.moveTo(-w * 0.27, -h * (isClassic ? 0.95 : 0.84));
    ctx.lineTo(w * 0.27, -h * (isClassic ? 0.95 : 0.84));
    ctx.lineTo(w * 0.34, -h * 0.62);
    ctx.lineTo(-w * 0.34, -h * 0.62);
    ctx.closePath();
    ctx.fill();

    }

    if (bodyKit !== 'stock') {
      ctx.fillStyle = bodyKit === 'rally' ? '#343a3d' : darkBody;
      const skirtY = -h * 0.18;
      ctx.fillRect(-w * 0.51, skirtY, w * (bodyKit === 'street' ? 0.14 : 0.09), h * 0.20);
      ctx.fillRect(w * 0.37, skirtY, w * (bodyKit === 'street' ? 0.14 : 0.09), h * 0.20);
      if (bodyKit === 'street') {
        ctx.fillStyle = darkBody;
        ctx.fillRect(-w * 0.57, -h * 0.43, w * 0.12, h * 0.16);
        ctx.fillRect(w * 0.45, -h * 0.43, w * 0.12, h * 0.16);
      } else if (bodyKit === 'track') {
        ctx.fillStyle = '#242b2e'; ctx.fillRect(-w * 0.37, h * 0.01, w * 0.74, h * 0.065);
      } else if (bodyKit === 'rally') {
        ctx.fillStyle = '#a9b2b2'; ctx.fillRect(-w * 0.36, h * 0.015, w * 0.72, h * 0.04);
      }
    }

    if (paint.finish === 'stripe' || paint.finish === 'neon') {
      ctx.fillStyle = paint.accent;
      ctx.fillRect(-w * 0.09, -h * 0.86, w * 0.06, h * 0.74);
      ctx.fillRect(w * 0.03, -h * 0.86, w * 0.06, h * 0.74);
    }

    ctx.fillStyle = '#0b132b';
    ctx.beginPath();
    ctx.moveTo(-w * 0.33, -h * 0.54);
    ctx.lineTo(-w * 0.24, -h * (isClassic ? 0.88 : 0.78));
    ctx.lineTo(w * 0.24, -h * (isClassic ? 0.88 : 0.78));
    ctx.lineTo(w * 0.33, -h * 0.54);
    ctx.closePath();
    ctx.fill();

    if (carDef.bodyStyle === 'wedge') {
      ctx.strokeStyle = darkBody;
      ctx.lineWidth = Math.max(1.5, 2 * scale);
      for (let i = 1; i <= 3; i++) {
        const ly = -h * (0.80 - i * 0.07);
        ctx.beginPath();
        ctx.moveTo(-w * 0.26, ly);
        ctx.lineTo(w * 0.26, ly);
        ctx.stroke();
      }
    }

    if (spoilerId === 'lip') {
      ctx.fillStyle = darkBody;
      ctx.fillRect(-w * 0.42, -h * 0.57, w * 0.84, h * 0.07);
    } else if (spoilerId === 'street' || spoilerId === 'ducktail') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-w * 0.28, -h * 0.67, w * 0.05, h * 0.14);
      ctx.fillRect(w * 0.23, -h * 0.67, w * 0.05, h * 0.14);
      ctx.fillStyle = bodyColor;
      ctx.fillRect(-w * 0.45, -h * 0.73, w * 0.90, h * 0.08);
    } else if (spoilerId === 'gtwing' || spoilerId === 'trackwing' || spoilerId === 'rallywing') {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(-w * 0.26, -h * 0.78, w * 0.05, h * 0.24);
      ctx.fillRect(w * 0.21, -h * 0.78, w * 0.05, h * 0.24);
      ctx.fillStyle = spoilerId === 'rallywing' ? '#4b5563' : '#1e293b';
      ctx.fillRect(-w * (spoilerId === 'trackwing' ? 0.58 : 0.53), -h * 0.84, w * (spoilerId === 'trackwing' ? 1.16 : 1.06), h * 0.09);
      ctx.fillStyle = paint.accent;
      ctx.fillRect(-w * 0.55, -h * 0.86, w * 0.04, h * 0.14);
      ctx.fillRect(w * 0.51, -h * 0.86, w * 0.04, h * 0.14);
    }

    ctx.fillStyle = carDef.bodyStyle === 'classic' ? '#d1d5db' : '#111827';
    ctx.fillRect(-w * 0.47, -h * 0.22, w * 0.94, h * 0.13);

    const braking = stateFlags.braking;
    const tlColor = braking ? '#ff1e1e' : '#ff5a36';
    ctx.fillStyle = tlColor;
    if (carDef.bodyStyle === 'hyper' || carDef.bodyStyle === 'supercar') {
      ctx.fillRect(-w * 0.44, -h * 0.42, w * 0.88, h * 0.08);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(-w * 0.43, -h * 0.40, w * 0.14, h * 0.04);
      ctx.fillRect(w * 0.29, -h * 0.40, w * 0.14, h * 0.04);
    } else if (carDef.bodyStyle === 'jdm') {
      for (const lx of [-0.36, -0.23, 0.23, 0.36]) {
        ctx.beginPath();
        ctx.arc(w * lx, -h * 0.39, w * 0.052, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      ctx.fillRect(-w * 0.44, -h * 0.45, w * 0.22, h * 0.12);
      ctx.fillRect(w * 0.22, -h * 0.45, w * 0.22, h * 0.12);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-w * 0.44, -h * 0.45, w * 0.06, h * 0.12);
      ctx.fillRect(w * 0.38, -h * 0.45, w * 0.06, h * 0.12);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(-w * 0.12, -h * 0.36, w * 0.24, h * 0.11);
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-w * 0.12, -h * 0.36, w * 0.04, h * 0.11);

    const pipes = carDef.exhaustDual ? [-0.31, 0.31] : [-0.26];
    for (const px of pipes) {
      ctx.fillStyle = '#9ca3af';
      ctx.beginPath();
      ctx.arc(w * px, -h * 0.12, w * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09090b';
      ctx.beginPath();
      ctx.arc(w * px, -h * 0.12, w * 0.03, 0, Math.PI * 2);
      ctx.fill();

      if (stateFlags.nitroActive) {
        const fl = (0.85 + Math.random() * 0.45) * h * 0.45;
        ctx.fillStyle = '#00f5d4';
        ctx.beginPath();
        ctx.moveTo(w * px - w * 0.045, -h * 0.12);
        ctx.lineTo(w * px, -h * 0.12 + fl);
        ctx.lineTo(w * px + w * 0.045, -h * 0.12);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.moveTo(w * px - w * 0.02, -h * 0.12);
        ctx.lineTo(w * px, -h * 0.12 + fl * 0.55);
        ctx.lineTo(w * px + w * 0.02, -h * 0.12);
        ctx.closePath();
        ctx.fill();
      }
    }

    ctx.restore();
  }

  function getRadioHitBox(w, h, isPreview) {
    const dashH = h * (isPreview ? 0.56 : 0.37);
    const dashTop = h - dashH;
    const consoleX = w * 0.54;
    const consoleW = Math.min(w * 0.34, dashH * 1.45);
    return {
      x: consoleX,
      y: dashTop + dashH * (isPreview ? 0.22 : 0.14),
      w: consoleW,
      h: dashH * (isPreview ? 0.48 : 0.44)
    };
  }

  function drawInteriorCockpit(ctx, w, h, carDef, cfg, stateFlags, road, timeSec, isPreview) {
    const pick = (list, id) => list.find((x) => x.id === id) || list[0];
    const trim = pick(HD_DATA.CONSOLE_TRIMS, cfg.consoleTrim);
    const wheel = pick(HD_DATA.STEERING_WHEELS, cfg.steeringWheel);
    const amb = pick(HD_DATA.AMBIENT_COLORS, cfg.ambientColor).hex;
    const { steer, speedKmh, nitroActive } = stateFlags;
    const dashH = h * (isPreview ? 0.56 : 0.37);
    const top = h - dashH;
    const R = Math.min(w * 0.105, dashH * 0.2);
    const grad = (y0, y1, a, b) => { const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    const box = (x, y, bw, bh, r, fill) => { ctx.fillStyle = fill; ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, bw, bh, r); else ctx.rect(x, y, bw, bh); ctx.fill(); };
    const neon = (color, lw) => { ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.shadowColor = color; ctx.shadowBlur = lw * 3; ctx.stroke(); ctx.shadowBlur = 0; };
    const text = (t, x, y, size, color) => { ctx.fillStyle = color; ctx.font = `900 ${size}px sans-serif`; ctx.textAlign = 'center'; ctx.fillText(t, x, y); };
    ctx.save();

    // tavan ve ön direkler
    ctx.fillStyle = '#07050f';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(w, 0); ctx.lineTo(w, top); ctx.lineTo(w * 0.965, top);
    ctx.lineTo(w * 0.91, h * 0.05); ctx.quadraticCurveTo(w * 0.5, h * 0.025, w * 0.09, h * 0.05);
    ctx.lineTo(w * 0.035, top); ctx.lineTo(0, top); ctx.closePath(); ctx.fill();

    // dikiz aynası ve nazar boncuğu
    if (!isPreview) {
      const my = h * 0.135, mw = w * 0.3;
      box(w * 0.5 - mw / 2, my, mw, mw * 0.27, mw * 0.08, '#05030b');
      box(w * 0.5 - mw * 0.46, my + mw * 0.025, mw * 0.92, mw * 0.22, mw * 0.06, grad(my, my + mw * 0.25, '#6d28d9', '#f97316'));
      const sway = Math.sin(timeSec * 3) * mw * 0.02 - steer * mw * 0.1;
      const bx = w * 0.5 + sway, by = my + mw * 0.52, br = mw * 0.06;
      ctx.beginPath(); ctx.moveTo(w * 0.5, my + mw * 0.27); ctx.lineTo(bx, by); neon('#cbd5e1', 1.5);
      ['#1d4ed8', '#fff', '#38bdf8', '#020617'].forEach((c, k) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(bx, by + br, br * (1 - k * 0.25), 0, 7); ctx.fill(); });
    }

    // gösterge paneli
    ctx.beginPath();
    ctx.moveTo(0, top + dashH * 0.07); ctx.quadraticCurveTo(w * 0.27, top - dashH * 0.11, w * 0.54, top + dashH * 0.03);
    ctx.lineTo(w, top + dashH * 0.03); ctx.lineTo(w, h); ctx.lineTo(0, h); ctx.closePath();
    ctx.fillStyle = grad(top, h, trim.top, trim.bot); ctx.fill();
    neon(amb, 3);

    // kadranlar: hız ve devir
    const gy = top + R * 1.3;
    const rpm = Math.min(1, ((speedKmh / 340) * 4.2) % 1 * 0.6 + speedKmh / 800);
    [[w * 0.16, Math.min(1, speedKmh / 380), Math.round(speedKmh), 'KM/S'], [w * 0.39, rpm, Math.max(1, Math.min(6, 1 + Math.floor(speedKmh / 55))), 'VİTES']].forEach(([x, v, val, label]) => {
      ctx.fillStyle = '#05040c'; ctx.beginPath(); ctx.arc(x, gy, R * 1.08, 0, 7); ctx.fill(); neon('#475569', 2);
      const a0 = Math.PI * 0.75, a = a0 + v * Math.PI * 1.5;
      ctx.beginPath(); ctx.arc(x, gy, R * 0.88, a0, a0 + Math.PI * 1.5); ctx.lineWidth = R * 0.1; ctx.strokeStyle = '#1e293b'; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, gy, R * 0.88, a0, a); neon(nitroActive ? '#38e8ff' : amb, R * 0.1);
      ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * R * 0.5, gy + Math.sin(a) * R * 0.5); ctx.lineTo(x + Math.cos(a) * R * 0.98, gy + Math.sin(a) * R * 0.98); neon('#ff2a50', R * 0.06);
      text(val, x, gy + R * 0.14, R * 0.48, '#fff');
      text(label, x, gy + R * 0.48, R * 0.2, '#94a3b8');
    });

    // multimedya ekranı (dokununca kanal değişir)
    const m = getRadioHitBox(w, h, isPreview);
    const on = HD_STORAGE.getState().settings.music;
    box(m.x, m.y, m.w, m.h, m.h * 0.12, '#05040c');
    ctx.beginPath(); ctx.rect(m.x + 3, m.y + 3, m.w - 6, m.h - 6); neon(amb, 2);
    text('YOL MÜZİĞİ', m.x + m.w / 2, m.y + m.h * 0.2, m.h * 0.1, '#94a3b8');
    text(on ? 'AMBIENT' : 'SESSİZ', m.x + m.w / 2, m.y + m.h * 0.42, Math.min(m.h * 0.2, m.w * 0.13), '#fff');
    for (let k = 0; k < 14; k++) {
      const bh = on ? m.h * (0.08 + 0.3 * Math.abs(Math.sin(timeSec * 6 + k * 1.7))) : m.h * 0.05;
      box(m.x + m.w * (0.07 + k * 0.063), m.y + m.h * 0.9 - bh, m.w * 0.04, bh, 2, k % 2 ? amb : '#8f7463');
    }
    // havalandırma ızgaraları
    const vy = m.y + m.h + dashH * 0.04;
    [0, 1].forEach((k) => {
      const vx = m.x + k * m.w * 0.54;
      box(vx, vy, m.w * 0.46, dashH * 0.1, 8, '#05040c');
      for (let n = 1; n < 4; n++) box(vx + 6, vy + n * dashH * 0.024, m.w * 0.46 - 12, 3, 1, '#64748b');
    });

    // direksiyon
    const SR = Math.min(w * 0.25, dashH * 0.4);
    ctx.save();
    ctx.translate(w * 0.275, top + dashH * 0.85);
    ctx.rotate(steer * 0.9);
    ctx.beginPath();
    if (wheel.style === 'yoke') ctx.arc(0, 0, SR, Math.PI * 0.9, Math.PI * 2.1); else ctx.arc(0, 0, SR, 0, 7);
    ctx.lineWidth = SR * 0.17; ctx.strokeStyle = wheel.rim; ctx.stroke();
    ctx.lineWidth = SR * 0.03; ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.stroke();
    [Math.PI, 0, Math.PI / 2].forEach((a) => { ctx.save(); ctx.rotate(a); box(0, -SR * 0.07, SR * 0.94, SR * 0.14, SR * 0.06, wheel.spoke); ctx.restore(); });
    ctx.fillStyle = '#0b0d16'; ctx.beginPath(); ctx.arc(0, 0, SR * 0.3, 0, 7); ctx.fill(); neon(amb, 3);
    text('HD', 0, SR * 0.09, SR * 0.24, '#fff');
    box(-SR * 0.06, -SR * 1.085, SR * 0.12, SR * 0.17, 3, amb);
    ctx.restore();

    // silecek
    if (road && road.rain) {
      const a = -Math.PI / 2 + Math.sin(timeSec * 3.2) * 0.9;
      ctx.beginPath(); ctx.moveTo(w * 0.5, top); ctx.lineTo(w * 0.5 + Math.cos(a) * w * 0.42, top + Math.sin(a) * w * 0.42);
      ctx.lineWidth = 6; ctx.strokeStyle = '#020617'; ctx.stroke();
    }
    ctx.restore();
  }

  function drawEffects(ctx, w, h, s) {
    const k = w / 420;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    // hız çizgileri
    if (s.quality !== 'low' && (s.nitroActive || s.speedKmh > 230)) {
      ctx.strokeStyle = s.nitroActive ? 'rgba(120,235,255,.55)' : 'rgba(255,255,255,.2)';
      ctx.lineWidth = 1.5 * k;
      ctx.beginPath();
      for (let i = 0; i < (s.nitroActive ? 28 : 10); i++) {
        const a = Math.random() * Math.PI * 2;
        const r = 0.55 + Math.random() * 0.2;
        const cx = w / 2, cy = h * 0.46;
        ctx.moveTo(cx + Math.cos(a) * w * r, cy + Math.sin(a) * h * r * 0.8);
        ctx.lineTo(cx + Math.cos(a) * w * (r + 0.25), cy + Math.sin(a) * h * (r + 0.25) * 0.8);
      }
      ctx.stroke();
    }
    if (s.cameraMode === 'exterior') {
      const sc = Math.max(0.76, Math.min(w / 480, h / 340));
      const y = h * 0.84;
      // nitro alevi
      if (s.nitroActive) {
        for (const px of s.carDef.exhaustDual ? [-0.31, 0.31] : [-0.26]) {
          const x = w / 2 + 138 * sc * px;
          const len = (26 + Math.random() * 20) * sc;
          [['#2563eb', 9], ['#22d3ee', 6], ['#ffffff', 3]].forEach(([c, r], n) => {
            ctx.fillStyle = c;
            ctx.beginPath();
            ctx.moveTo(x - r * sc, y - 8 * sc);
            ctx.lineTo(x, y - 8 * sc + len * (1 - n * 0.25));
            ctx.lineTo(x + r * sc, y - 8 * sc);
            ctx.fill();
          });
        }
      }
      // drift kıvılcımı
      if (Math.abs(s.driftAngle) > 0.12) {
        ctx.fillStyle = '#ffd000';
        for (let i = 0; i < 14; i++) {
          const x = w / 2 - Math.sign(s.driftAngle) * (52 * sc + Math.random() * 40 * sc);
          ctx.fillRect(x, y + (Math.random() - 0.7) * 24 * sc, 3 * k, 3 * k);
        }
      }
    }
    ctx.restore();
  }

  function renderGame(ctx, w, h, state) {
    const {
      segments,
      trackLength,
      segmentLength,
      playerZ,
      playerX,
      cameraHeight,
      cameraDepth,
      season,
      road,
      carDef,
      carConfig,
      traffic,
      particles,
      skidmarks,
      cameraMode,
      speedKmh,
      steer,
      driftAngle,
      nitroActive,
      braking,
      skyOffset,
      timeSec,
      quality,
      shakeX,
      shakeY
    } = state;

    ctx.save();
    ctx.translate(shakeX, shakeY);

    const drawDistance = quality === 'low' ? 95 : quality === 'medium' ? 140 : 185;
    const baseSegmentIdx = Math.floor(playerZ / segmentLength) % segments.length;
    const basePercent = (playerZ % segmentLength) / segmentLength;
    const baseSeg = segments[baseSegmentIdx];
    const nextSeg = segments[(baseSegmentIdx + 1) % segments.length];
    const playerY = baseSeg.p1.y + (nextSeg.p1.y - baseSeg.p1.y) * basePercent;

    const effDepth = cameraDepth * (nitroActive ? 0.88 : 1.0);
    const horizonBase = h * (cameraMode === 'interior' ? 0.42 : 0.46);

    drawSkyAndHorizon(ctx, w, h, horizonBase, season, road, skyOffset, timeSec, quality);

    ctx.fillStyle = road.desert ? '#7a594b' : road.mountain ? '#263d35' : road.coastal ? '#587564' : road.night ? '#11191d' : season.grassB;
    ctx.fillRect(0, horizonBase, w, h - horizonBase);

    let maxy = h;
    let x = 0;
    let dx = -(baseSeg.curve * basePercent);
    const roadWidth = 1050;
    const camY = playerY + (cameraMode === 'interior' ? 540 : cameraHeight);

    const projected = [];
    const pts = [];

    for (let n = 0; n < drawDistance; n++) {
      const idx = (baseSegmentIdx + n) % segments.length;
      const seg = segments[idx];
      const looped = idx < baseSegmentIdx;
      const zOffset = looped ? trackLength : 0;

      const camZ = seg.p1.z + zOffset - playerZ;
      if (camZ <= 10) continue;

      const scale = effDepth / camZ;
      const screenX = w / 2 + scale * (x - playerX * roadWidth) * (w / 2);
      const screenY = horizonBase - scale * (seg.p1.y - camY) * (h / 2);
      const screenW = scale * roadWidth * (w / 2);

      pts[n] = { x, y: seg.p1.y, clip: maxy };
      x += dx;
      dx += seg.curve;

      if (screenY >= maxy) continue;
      projected.push({ seg, idx, scale, screenX, screenY, screenW });
      maxy = screenY;
    }

    for (let i = projected.length - 1; i > 0; i--) {
      const p1 = projected[i - 1];
      const p2 = projected[i];
      const seg = p1.seg;
      const alt = Math.floor(p1.idx / 3) % 2 === 0;
      const gridLine = p1.idx % 4 === 0;

      const grassColor = road.desert
        ? (alt ? '#876150' : '#735344')
        : road.mountain ? (alt ? '#304d40' : '#263d35')
        : road.coastal ? (alt ? '#648473' : '#587564')
        : road.night ? (alt ? '#182125' : '#11191d')
        : (alt ? season.grassA : season.grassB);

      const rumbleColor = road.id === 'neon_tunnel'
        ? (alt ? '#718d93' : '#4c6069')
        : road.desert ? (alt ? '#b28a63' : '#7c6556')
        : (alt ? '#a6a69f' : '#777f80');

      const roadColor = road.rain
        ? (alt ? '#1a1f3c' : '#131730')
        : road.night
          ? (alt ? '#17122e' : '#110d24')
          : (alt ? '#221c38' : '#1b162e');

      ctx.fillStyle = grassColor;
      ctx.fillRect(0, p2.screenY, w, p1.screenY - p2.screenY + 1);
      if (gridLine && quality !== 'low') {
        ctx.fillStyle = road.id === 'neon_tunnel' ? 'rgba(136, 177, 182, 0.2)' : road.mountain ? 'rgba(207, 218, 208, 0.16)' : road.coastal ? 'rgba(228, 235, 226, 0.18)' : 'rgba(212, 214, 210, 0.18)';
        ctx.fillRect(0, p1.screenY - 1, w, 1.5);
      }

      drawQuad(ctx, p1.screenX, p1.screenY, p1.screenW * 1.16, p2.screenX, p2.screenY, p2.screenW * 1.16, rumbleColor);
      drawQuad(ctx, p1.screenX, p1.screenY, p1.screenW, p2.screenX, p2.screenY, p2.screenW, roadColor);

      const railCol = road.id === 'neon_tunnel' ? '#718f95' : road.desert ? '#a38b66' : '#7d898b';
      drawQuad(ctx, p1.screenX - p1.screenW * 0.98, p1.screenY, p1.screenW * 0.035, p2.screenX - p2.screenW * 0.98, p2.screenY, p2.screenW * 0.035, railCol);
      drawQuad(ctx, p1.screenX + p1.screenW * 0.98, p1.screenY, p1.screenW * 0.035, p2.screenX + p2.screenW * 0.98, p2.screenY, p2.screenW * 0.035, railCol);

      if (road.rain && quality !== 'low') {
        drawQuad(
          ctx,
          p1.screenX,
          p1.screenY,
          p1.screenW * 0.52,
          p2.screenX,
          p2.screenY,
          p2.screenW * 0.52,
          alt ? 'rgba(169, 190, 193, 0.10)' : 'rgba(196, 170, 155, 0.08)'
        );
      }

      if (alt) {
        const laneW1 = p1.screenW * 0.028;
        const laneW2 = p2.screenW * 0.028;
        const laneCol = road.night ? 'rgba(250, 204, 21, 0.92)' : 'rgba(255, 255, 255, 0.88)';
        drawQuad(ctx, p1.screenX - p1.screenW * 0.34, p1.screenY, laneW1, p2.screenX - p2.screenW * 0.34, p2.screenY, laneW2, laneCol);
        drawQuad(ctx, p1.screenX + p1.screenW * 0.34, p1.screenY, laneW1, p2.screenX + p2.screenW * 0.34, p2.screenY, laneW2, laneCol);
      }

      if (road.id === 'neon_tunnel' && p1.idx % 96 === 0 && quality !== 'low') {
        drawNeonArch(ctx, p1.screenX, p1.screenY, p1.screenW, p1.scale, season, road);
      }

      if (seg.prop) {
        const propScale = p1.screenW * 0.0052;
        const px = p1.screenX + seg.propSide * p1.screenW * 1.55;
        const propType = road.desert ? 'cactus' : road.night ? 'lamp' : road.mountain ? 'pine' : road.coastal ? 'palm' : season.propType;
        drawRoadsideProp(ctx, propType, px, p1.screenY, propScale, road.night);
      }

      if (road.fogDensity > 0) {
        const distRatio = i / projected.length;
        const fogA = Math.min(0.85, distRatio * distRatio * road.fogDensity * 1.3);
        if (fogA > 0.03) {
          ctx.fillStyle = road.night ? `rgba(22, 8, 52, ${fogA.toFixed(2)})` : `rgba(148, 163, 215, ${fogA.toFixed(2)})`;
          ctx.fillRect(0, p2.screenY, w, p1.screenY - p2.screenY + 1);
        }
      }

    }

    // Trafik: her aracın gerçek mesafesinden tek tek izdüşüm (atlama ve yanıp sönme olmaz)
    const visible = [];
    for (const tc of traffic) {
      let rel = tc.z - playerZ;
      if (rel < -trackLength / 2) rel += trackLength;
      if (rel > trackLength / 2) rel -= trackLength;
      const pos = basePercent + rel / segmentLength;
      const n = Math.floor(pos);
      if (rel > 200 && pts[n] && pts[n + 1]) visible.push({ tc, rel, n, f: pos - n });
    }
    visible.sort((a, b) => b.rel - a.rel);
    for (const { tc, rel, n, f } of visible) {
      const a = pts[n];
      const b = pts[n + 1];
      const sc = effDepth / rel;
      const wx = a.x + (b.x - a.x) * f;
      const wy = a.y + (b.y - a.y) * f;
      const roadW = sc * roadWidth * (w / 2);
      const cx = w / 2 + sc * (wx - playerX * roadWidth) * (w / 2) + tc.offset * roadW;
      const cy = horizonBase - sc * (wy - camY) * (h / 2);
      const fog = road.fogDensity * (n / drawDistance);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, w, a.clip + 2); // tepenin arkasında kalan kısım gizlenir
      ctx.clip();
      ctx.globalAlpha = 1 - fog * 0.6;
      drawTrafficCar(ctx, tc, cx, cy, roadW, road.night, fog);
      ctx.restore();
    }

    if (road.night) {
      const beamTopY = horizonBase + (h - horizonBase) * 0.14;
      const beamBotY = cameraMode === 'interior' ? h * 0.66 : h * 0.86;
      const beamGrad = ctx.createLinearGradient(0, beamBotY, 0, beamTopY);
      beamGrad.addColorStop(0, 'rgba(255, 250, 210, 0.28)');
      beamGrad.addColorStop(1, 'rgba(255, 250, 210, 0.0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - w * 0.12, beamBotY);
      ctx.lineTo(w * 0.5 - w * 0.36, beamTopY);
      ctx.lineTo(w * 0.5 + w * 0.36, beamTopY);
      ctx.lineTo(w * 0.5 + w * 0.12, beamBotY);
      ctx.closePath();
      ctx.fill();
    }

    if (cameraMode === 'exterior' && skidmarks.length > 0) {
      for (let i = 0; i < skidmarks.length; i++) {
        const sm = skidmarks[i];
        ctx.fillStyle = `rgba(15, 15, 20, ${sm.alpha.toFixed(2)})`;
        ctx.fillRect(sm.x - 16, sm.y, 8, 10);
        ctx.fillRect(sm.x + 8, sm.y, 8, 10);
      }
    }

    for (let i = 0; i < particles.length; i++) {
      const pt = particles[i];
      ctx.fillStyle = pt.color.replace('ALPHA', pt.alpha.toFixed(2));
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (cameraMode === 'exterior') {
      const carScale = Math.max(0.76, Math.min(w / 480, h / 340));
      const carY = h * 0.84;
      const bounce = (speedKmh > 25 ? Math.sin(timeSec * 18) * 0.35 : 0) + (nitroActive ? (Math.random() - 0.5) * 0.7 : 0);
      // arabanın altında neon ışık
      const amb = (HD_DATA.AMBIENT_COLORS.find((c) => c.id === carConfig.ambientColor) || HD_DATA.AMBIENT_COLORS[0]).hex;
      const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 100 * carScale);
      glow.addColorStop(0, amb + 'aa');
      glow.addColorStop(1, amb + '00');
      ctx.save();
      ctx.translate(w * 0.5, carY);
      ctx.scale(1, 0.3);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, 100 * carScale, 0, 7);
      ctx.fill();
      ctx.restore();
      drawPlayerCarExterior(ctx, w * 0.5, carY, carScale, carDef, carConfig, {
        steer,
        driftAngle,
        nitroActive,
        braking,
        bounce
      });
    } else {
      drawInteriorCockpit(
        ctx,
        w,
        h,
        carDef,
        carConfig,
        { steer, driftAngle, speedKmh, nitroActive, braking },
        road,
        timeSec,
        false
      );
    }

    if (road.rain) {
      const count = quality === 'low' ? 28 : quality === 'medium' ? 50 : 75;
      ctx.strokeStyle = 'rgba(203, 213, 225, 0.45)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const rx = (i * 97 + timeSec * 220) % w;
        const ry = (i * 157 + timeSec * 920) % h;
        ctx.moveTo(rx, ry);
        ctx.lineTo(rx - 5, ry + 18);
      }
      ctx.stroke();
    }

    if (nitroActive) {
      ctx.strokeStyle = 'rgba(0, 245, 212, 0.4)';
      ctx.lineWidth = 2;
      for (let i = 0; i < 14; i++) {
        const ang = (i / 14) * Math.PI * 2 + (timeSec * 4) % 1;
        const r0 = Math.min(w, h) * 0.36;
        const r1 = Math.max(w, h) * 0.72;
        ctx.beginPath();
        ctx.moveTo(w * 0.5 + Math.cos(ang) * r0, h * 0.5 + Math.sin(ang) * r0);
        ctx.lineTo(w * 0.5 + Math.cos(ang) * r1, h * 0.5 + Math.sin(ang) * r1);
        ctx.stroke();
      }
    }

    drawEffects(ctx, w, h, state);
    ctx.restore();
  }

  function renderCarPreview(canvas, carId, cfg, timeSec) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const carDef = HD_DATA.CARS.find((c) => c.id === carId) || HD_DATA.CARS[0];

    const grad = ctx.createRadialGradient(w * 0.5, h * 0.75, 10, w * 0.5, h * 0.75, w * 0.48);
    grad.addColorStop(0, 'rgba(112, 145, 157, 0.12)');
    grad.addColorStop(0.6, 'rgba(184, 126, 103, 0.08)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(255, 42, 133, 0.28)';
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 + i * 20, h * 0.52);
      ctx.lineTo(w * 0.5 + i * 68, h);
      ctx.stroke();
    }

    const scale = Math.min(1.45, w / 230);
    const bob = Math.sin(timeSec * 3.2) * 2;
    drawPlayerCarExterior(ctx, w * 0.5, h * 0.78, scale, carDef, cfg, {
      steer: Math.sin(timeSec * 1.1) * 0.25,
      driftAngle: 0,
      nitroActive: false,
      braking: false,
      bounce: bob
    });
  }

  function renderInteriorPreview(canvas, carId, cfg, timeSec) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const carDef = HD_DATA.CARS.find((c) => c.id === carId) || HD_DATA.CARS[0];

    const bg = ctx.createLinearGradient(0, 0, 0, h * 0.55);
    bg.addColorStop(0, '#120833');
    bg.addColorStop(1, '#ff2a85');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    drawInteriorCockpit(
      ctx,
      w,
      h,
      carDef,
      cfg,
      {
        steer: Math.sin(timeSec * 1.3) * 0.18,
        driftAngle: 0,
        speedKmh: 168 + Math.round(Math.sin(timeSec * 2) * 14),
        nitroActive: false,
        braking: false
      },
      HD_DATA.ROADS[0],
      timeSec,
      true
    );
  }

  return {
    renderGame,
    renderCarPreview,
    renderInteriorPreview,
    getRadioHitBox
  };
})();
