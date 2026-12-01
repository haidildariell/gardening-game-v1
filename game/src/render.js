// render.js — semua gambar Kebun Warna Pak Beni digambar prosedural di canvas.
// Tanpa aset gambar eksternal: langit, rumput, bedeng tanah, tanaman di tiap
// tahap tumbuh, tukang kebun Pak Beni dengan watering can, dan tetangga Bu Sari.
import { CROPS, growthStage, isRipe } from './crops.js';
import { seasonAt } from './seasons.js';

export const PLOT_COLS = 6;
export const PLOT_ROWS = 4;
export const PLOT_W = 132;
export const PLOT_H = 104;
export const PLOT_GAP = 14;
export const GARDEN_X = 24;
export const GARDEN_Y = 26;

export function plotRect(col, row) {
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP),
    w: PLOT_W,
    h: PLOT_H,
  };
}

export function plotAt(px, py) {
  for (let r = 0; r < PLOT_ROWS; r++) {
    for (let c = 0; c < PLOT_COLS; c++) {
      const rect = plotRect(c, r);
      if (px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h) {
        return { col: c, row: r };
      }
    }
  }
  return null;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Latar kebun: langit musim, rumput, pagar, dan jalan batu. */
export function drawBackground(ctx, w, h, day) {
  const season = seasonAt(day);
  const sky = ctx.createLinearGradient(0, 0, 0, 150);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(1, '#e8f9e0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, 150);
  drawSun(ctx, w - 90, 52);
  drawCloud(ctx, 120, 46);
  drawCloud(ctx, 330, 30);
  drawCloud(ctx, 560, 58);
  ctx.fillStyle = season.grass;
  ctx.fillRect(0, 150, w, h - 150);
  // bercak rumput
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 40; i++) {
    const x = (i * 173) % w;
    const y = 170 + ((i * 97) % (h - 190));
    ctx.beginPath();
    ctx.ellipse(x, y, 26, 9, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // pagar kayu atas
  ctx.fillStyle = '#a4713b';
  ctx.fillRect(0, 138, w, 10);
  for (let x = 8; x < w; x += 46) {
    ctx.fillRect(x, 122, 8, 26);
  }
  // jalan batu bawah
  ctx.fillStyle = '#d9c9a8';
  ctx.fillRect(0, h - 46, w, 46);
  ctx.fillStyle = '#b8a67e';
  for (let x = 0; x < w; x += 64) {
    ctx.fillRect(x + 8, h - 38, 48, 30);
  }
  drawFlowerStrip(ctx, w, h);
}

/** Strip bunga hias di antara bedeng dan jalan batu, biar tak ada ruang kosong. */
export function drawFlowerStrip(ctx, w, h) {
  const colors = ['#ff5d8f', '#ffd60a', '#ff8fa3', '#c77dff', '#ff9f1c'];
  const y = h - 66;
  for (let i = 0; i < 22; i++) {
    const x = 150 + i * 38 + ((i * 29) % 17);
    if (x > w - 20) break;
    const color = colors[i % colors.length];
    ctx.strokeStyle = '#2a9d3a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x, y + 14);
    ctx.lineTo(x, y + 2);
    ctx.stroke();
    ctx.fillStyle = color;
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * 5, y + Math.sin(a) * 5, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(x, y, 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // semak hijau di ujung kanan
  ctx.fillStyle = '#3f9d4e';
  ctx.beginPath();
  ctx.arc(w - 30, y + 8, 18, 0, Math.PI * 2);
  ctx.arc(w - 55, y + 12, 13, 0, Math.PI * 2);
  ctx.fill();
}

function drawSun(ctx, x, y) {
  ctx.fillStyle = '#ffd60a';
  ctx.beginPath();
  ctx.arc(x, y, 26, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffb703';
  ctx.lineWidth = 4;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(x + Math.cos(a) * 32, y + Math.sin(a) * 32);
    ctx.lineTo(x + Math.cos(a) * 42, y + Math.sin(a) * 42);
    ctx.stroke();
  }
}

function drawCloud(ctx, x, y) {
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.arc(x, y, 18, 0, Math.PI * 2);
  ctx.arc(x + 22, y - 6, 22, 0, Math.PI * 2);
  ctx.arc(x + 46, y, 18, 0, Math.PI * 2);
  ctx.fill();
}

/** Satu bedeng tanah; warna gelap = baru disiram, kering = terang berdebu. */
export function drawPlot(ctx, rect, plot, hovered, time) {
  const wet = plot.water > 0;
  ctx.fillStyle = wet ? '#6b4226' : '#8b5a2b';
  roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 12);
  ctx.fill();
  ctx.strokeStyle = hovered ? '#ffd60a' : '#5d3a1a';
  ctx.lineWidth = hovered ? 4 : 2;
  ctx.stroke();
  // garis garu tanah
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 2;
  for (let i = 1; i <= 3; i++) {
    const y = rect.y + (rect.h / 4) * i;
    ctx.beginPath();
    ctx.moveTo(rect.x + 10, y);
    ctx.lineTo(rect.x + rect.w - 10, y);
    ctx.stroke();
  }
  if (wet) {
    ctx.fillStyle = 'rgba(80,160,255,0.35)';
    ctx.beginPath();
    ctx.ellipse(rect.x + rect.w / 2, rect.y + rect.h - 14, 34, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (plot.crop) {
    drawPlant(ctx, rect, plot, time);
  }
}

/** Tanaman di tahap tumbuhnya: kecambah, daun, kuncup, lalu buah matang. */
export function drawPlant(ctx, rect, plot, time) {
  const crop = CROPS[plot.crop];
  if (!crop) return;
  const cx = rect.x + rect.w / 2;
  const baseY = rect.y + rect.h - 12;
  const stage = growthStage(plot.crop, plot.age);
  const ripe = isRipe(plot.crop, plot.age);
  const pulse = ripe ? 1 + Math.sin(time / 240) * 0.06 : 1;
  const h = [16, 30, 46, 58][stage] * pulse;
  // batang
  ctx.strokeStyle = crop.leaf;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(cx, baseY);
  ctx.quadraticCurveTo(cx + 6, baseY - h / 2, cx, baseY - h);
  ctx.stroke();
  // daun
  ctx.fillStyle = crop.leaf;
  const leafY = baseY - h * 0.55;
  ctx.beginPath();
  ctx.ellipse(cx - 12, leafY, 13, 6, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx + 12, leafY - 4, 13, 6, 0.5, 0, Math.PI * 2);
  ctx.fill();
  if (stage === 0) {
    // kecambah: dua daun mungil
    ctx.beginPath();
    ctx.ellipse(cx - 5, baseY - 12, 7, 4, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx + 5, baseY - 12, 7, 4, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 2) {
    // kuncup / bunga kecil
    ctx.fillStyle = '#fff';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 6, baseY - h - 4 + Math.sin(a) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.arc(cx, baseY - h - 4, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  if (stage >= 3 || (crop.stages === 3 && stage === 2)) {
    // buah matang
    const fruits = crop.id === 'labu' ? 1 : 3;
    for (let i = 0; i < fruits; i++) {
      const fx = cx - 16 + i * 16;
      const fy = baseY - 14 - (i % 2) * 12;
      ctx.fillStyle = crop.fruit;
      ctx.beginPath();
      ctx.arc(fx, fy, crop.id === 'labu' ? 15 : 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.beginPath();
      ctx.arc(fx - 3, fy - 3, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.id === 'bunga') {
      ctx.fillStyle = '#ffd60a';
      ctx.beginPath();
      ctx.arc(cx, baseY - h - 6, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a4a22';
      ctx.beginPath();
      ctx.arc(cx, baseY - h - 6, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (ripe) {
    // kilau panen + label SIAP
    ctx.fillStyle = '#ffd60a';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('★ SIAP PANEN', cx, rect.y + 16);
    drawSparkle(ctx, rect.x + 12, rect.y + 12, time);
    drawSparkle(ctx, rect.x + rect.w - 12, rect.y + 30, time + 300);
  }
}

function drawSparkle(ctx, x, y, time) {
  const s = 4 + Math.sin(time / 200) * 2;
  ctx.fillStyle = '#fff7ae';
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.lineTo(x + s * 0.4, y - s * 0.4);
  ctx.lineTo(x + s, y);
  ctx.lineTo(x + s * 0.4, y + s * 0.4);
  ctx.lineTo(x, y + s);
  ctx.lineTo(x - s * 0.4, y + s * 0.4);
  ctx.lineTo(x - s, y);
  ctx.lineTo(x - s * 0.4, y - s * 0.4);
  ctx.closePath();
  ctx.fill();
}

/** Pak Beni, tukang kebun: topi jerami, baju hijau, watering can di tangan. */
export function drawGardener(ctx, x, y, watering, time) {
  const bob = Math.sin(time / 300) * 2;
  // bayangan
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 78, 34, 8, 0, 0, Math.PI * 2);
  ctx.fill();
  // badan
  ctx.fillStyle = '#2a9d3a';
  roundRect(ctx, x - 20, y + 22 + bob, 40, 52, 12);
  ctx.fill();
  ctx.fillStyle = '#1b6b28';
  ctx.fillRect(x - 20, y + 48 + bob, 40, 6);
  // kepala
  ctx.fillStyle = '#ffcf9e';
  ctx.beginPath();
  ctx.arc(x, y + 6 + bob, 17, 0, Math.PI * 2);
  ctx.fill();
  // mata + senyum
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x - 6, y + 4 + bob, 2, 0, Math.PI * 2);
  ctx.arc(x + 6, y + 4 + bob, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + 9 + bob, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // topi jerami
  ctx.fillStyle = '#e9c46a';
  ctx.beginPath();
  ctx.ellipse(x, y - 6 + bob, 26, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(x, y - 8 + bob, 13, Math.PI, 0);
  ctx.fill();
  // lengan + watering can di tangan kanan
  ctx.strokeStyle = '#2a9d3a';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 16, y + 34 + bob);
  ctx.lineTo(x + 34, y + 46 + bob);
  ctx.stroke();
  drawWateringCan(ctx, x + 40, y + 40 + bob, watering, time);
  // kaki
  ctx.fillStyle = '#5d3a1a';
  ctx.fillRect(x - 14, y + 72, 11, 8);
  ctx.fillRect(x + 3, y + 72, 11, 8);
}

/** Watering can biru dengan tetesan air saat menyiram. */
export function drawWateringCan(ctx, x, y, watering, time) {
  ctx.fillStyle = '#3a86ff';
  roundRect(ctx, x, y, 34, 24, 6);
  ctx.fill();
  ctx.fillStyle = '#2b6fd6';
  ctx.fillRect(x + 6, y - 6, 12, 8);
  // moncong
  ctx.strokeStyle = '#2b6fd6';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(x + 32, y + 8);
  ctx.lineTo(x + 48, y + 2);
  ctx.stroke();
  // gagang
  ctx.strokeStyle = '#2b6fd6';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(x + 2, y + 12, 9, Math.PI * 0.6, Math.PI * 1.5);
  ctx.stroke();
  if (watering) {
    ctx.fillStyle = '#7ec8ff';
    for (let i = 0; i < 7; i++) {
      const dx = 50 + ((time / 14 + i * 13) % 34);
      const dy = 4 + ((time / 9 + i * 19) % 46);
      ctx.beginPath();
      ctx.arc(x + dx, y + dy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Bu Sari, tetangga pengunjung: gaun ungu, keranjang, balon pesanan. */
export function drawNeighbor(ctx, x, y, order, time, canvasW) {
  const bob = Math.sin(time / 320 + 1) * 2;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath();
  ctx.ellipse(x, y + 76, 30, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  // gaun
  ctx.fillStyle = '#9b5de5';
  ctx.beginPath();
  ctx.moveTo(x, y + 20 + bob);
  ctx.lineTo(x - 22, y + 74);
  ctx.lineTo(x + 22, y + 74);
  ctx.closePath();
  ctx.fill();
  // kepala + sanggul
  ctx.fillStyle = '#ffcf9e';
  ctx.beginPath();
  ctx.arc(x, y + 6 + bob, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#4a2c14';
  ctx.beginPath();
  ctx.arc(x, y - 4 + bob, 10, Math.PI, 0);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - 12 + bob, 6, 0, Math.PI * 2);
  ctx.fill();
  // mata + senyum
  ctx.fillStyle = '#222';
  ctx.beginPath();
  ctx.arc(x - 5, y + 4 + bob, 2, 0, Math.PI * 2);
  ctx.arc(x + 5, y + 4 + bob, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#222';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y + 9 + bob, 5, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
  // keranjang
  ctx.fillStyle = '#b07d4f';
  roundRect(ctx, x + 20, y + 52, 22, 14, 4);
  ctx.fill();
  if (order) {
    drawOrderBubble(ctx, x - 8, y - 66, order, canvasW || 960);
  }
}

/** Balon bicara pesanan Bu Sari — selalu dijepit di dalam canvas. */
export function drawOrderBubble(ctx, x, y, order, canvasW) {
  const crop = CROPS[order.crop];
  const bw = 200;
  const bh = 46;
  const cx = Math.max(bw / 2 + 4, Math.min(canvasW - bw / 2 - 4, x));
  const bx = cx - bw / 2;
  const by = Math.max(4, y - 8);
  ctx.fillStyle = '#fff';
  roundRect(ctx, bx, by, bw, bh, 12);
  ctx.fill();
  ctx.strokeStyle = '#9b5de5';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(cx - 8, by + bh);
  ctx.lineTo(cx - 2, by + bh + 10);
  ctx.lineTo(cx + 8, by + bh);
  ctx.closePath();
  ctx.fillStyle = '#fff';
  ctx.fill();
  ctx.fillStyle = '#333';
  ctx.font = 'bold 12px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`Bu Sari: ${order.qty}x ${crop.name} ya!`, cx, by + 20);
  ctx.fillStyle = '#e63946';
  ctx.font = '12px sans-serif';
  ctx.fillText(`Hadiah +${order.reward} koin`, cx, by + 36);
}

/** Kursor watering can yang mengikuti mouse di atas kebun. */
export function drawCursorCan(ctx, x, y, tool, watering, time) {
  if (tool !== 'water') return;
  drawWateringCan(ctx, x - 12, y - 30, watering, time);
}
