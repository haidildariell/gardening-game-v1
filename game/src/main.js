// main.js — wiring Kebun Warna Pak Beni: HUD DOM, loop gambar, input.
// Membaca ?scene=plant|grow|harvest|autumn untuk membuka state demo yang
// sama setiap kali (dipakai screenshot); tanpa param, permainan baru.
import { CROPS, CROP_ORDER } from './crops.js';
import { SEASONS, seasonAt, dayInSeason, seasonTarget, yearAt, calendarStrip } from './seasons.js';
import {
  newGame, demoState, actOnPlot, buySeeds, endDay, fulfillOrder, restart,
  TOOLS, TOOL_NAMES,
} from './game.js';
import { drawBackground, drawPlot, drawGardener, drawNeighbor, drawCursorCan, plotRect, plotAt, PLOT_COLS, PLOT_ROWS } from './render.js';
import * as audio from './audio.js';

const params = new URLSearchParams(window.location.search);
const scene = params.get('scene');
const state = scene ? demoState(scene) : newGame();
if (!scene) state.order = { crop: 'tomat', qty: 3, reward: 49, done: false };

const canvas = document.getElementById('garden');
const ctx = canvas.getContext('2d');
const W = canvas.width;
const H = canvas.height;

const $ = (id) => document.getElementById(id);

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}

/** Strip kalender: 7 hari musim berjalan + nama musim + tahun. */
function renderCalendar() {
  const box = $('calendar');
  box.innerHTML = '';
  const season = seasonAt(state.day);
  const head = el('span', 'cal-season', `${season.icon} ${season.name} · Tahun ${yearAt(state.day)}`);
  box.appendChild(head);
  for (const d of calendarStrip(state.day)) {
    const cell = el('span', 'cal-day' + (d.current ? ' current' : '') + (d.done ? ' done' : ''), String(d.day));
    box.appendChild(cell);
  }
  const next = SEASONS[(SEASONS.indexOf(season) + 1) % SEASONS.length];
  box.appendChild(el('span', 'cal-next', `→ ${next.icon} ${next.name}`));
}

/** Panel alat: 4 alat + pilihan benih. */
function renderTools() {
  const box = $('tools');
  box.innerHTML = '';
  for (const tool of TOOLS) {
    const b = el('button', 'tool' + (state.tool === tool ? ' active' : ''), TOOL_NAMES[tool]);
    b.title = tool === 'seed' ? 'Tanam benih (1)' : tool === 'water' ? 'Siram tanaman (2)' : tool === 'harvest' ? 'Panen (3)' : 'Cabut tanaman (4)';
    b.addEventListener('click', () => {
      state.tool = tool;
      renderAll();
    });
    box.appendChild(b);
  }
  const seeds = el('div', 'seed-row');
  seeds.appendChild(el('span', 'seed-label', 'Benih:'));
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const b = el(
      'button',
      'seed-chip' + (state.selectedCrop === id ? ' active' : ''),
      `${crop.name} ×${state.seeds[id]}`,
    );
    b.addEventListener('click', () => {
      state.selectedCrop = id;
      state.tool = 'seed';
      renderAll();
    });
    seeds.appendChild(b);
  }
  box.appendChild(seeds);
}

/** Panel inventory: benih + hasil panen + koin + target musim. */
function renderInventory() {
  const box = $('inventory');
  box.innerHTML = '';
  const season = seasonAt(state.day);
  const target = seasonTarget(state.day);
  const pct = Math.min(100, Math.round((state.seasonCoins / target) * 100));
  box.appendChild(el('div', 'inv-title', '🎒 Inventory'));
  const coinRow = el('div', 'inv-row');
  coinRow.appendChild(el('span', '', `🪙 Koin: ${state.coins}`));
  coinRow.appendChild(el('span', '', `🌱 Panen: ${state.totalHarvested}`));
  box.appendChild(coinRow);
  const targetBox = el('div', 'target-box');
  targetBox.appendChild(el('div', 'target-label', `Target musim ${season.name}: ${state.seasonCoins}/${target} koin`));
  const bar = el('div', 'target-bar');
  bar.appendChild(el('div', 'target-fill'));
  bar.firstChild.style.width = `${pct}%`;
  targetBox.appendChild(bar);
  box.appendChild(targetBox);
  const seedList = el('div', 'inv-list');
  seedList.appendChild(el('div', 'inv-head', 'Benih'));
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    seedList.appendChild(el('div', 'inv-item', `${crop.name}: ${state.seeds[id]} kantong`));
  }
  box.appendChild(seedList);
  const harvList = el('div', 'inv-list');
  harvList.appendChild(el('div', 'inv-head', 'Hasil Panen (siap jual / serahkan)'));
  let anyHarvest = false;
  for (const id of CROP_ORDER) {
    if (state.harvest[id] > 0) {
      harvList.appendChild(el('div', 'inv-item', `${CROPS[id].name}: ${state.harvest[id]}`));
      anyHarvest = true;
    }
  }
  if (!anyHarvest) harvList.appendChild(el('div', 'inv-item dim', 'Belum ada panen.'));
  box.appendChild(harvList);
}

/** Toko benih: beli 1 atau 5 kantong tiap tanaman. */
function renderShop() {
  const box = $('shop');
  box.innerHTML = '';
  box.appendChild(el('div', 'inv-title', '🛒 Toko Benih'));
  for (const id of CROP_ORDER) {
    const crop = CROPS[id];
    const row = el('div', 'shop-row');
    const bonus = crop.bestSeason === seasonAt(state.day).id ? ' ★ musim ini x2' : '';
    row.appendChild(el('span', 'shop-name', `${crop.name} — ${crop.seedPrice} koin${bonus}`));
    const b1 = el('button', 'buy', 'Beli 1');
    b1.addEventListener('click', () => {
      buySeeds(state, id, 1);
      renderAll();
    });
    const b5 = el('button', 'buy', 'Beli 5');
    b5.addEventListener('click', () => {
      buySeeds(state, id, 5);
      renderAll();
    });
    row.appendChild(b1);
    row.appendChild(b5);
    box.appendChild(row);
  }
}

/** Kartu pesanan Bu Sari + tombol serahkan. */
function renderOrder() {
  const box = $('order');
  box.innerHTML = '';
  const order = state.order;
  if (!order) {
    box.appendChild(el('div', 'inv-title', '👵 Bu Sari'));
    box.appendChild(el('div', 'inv-item dim', 'Bu Sari belum mampir.'));
    return;
  }
  const crop = CROPS[order.crop];
  box.appendChild(el('div', 'inv-title', '👵 Pesanan Bu Sari'));
  if (order.done) {
    box.appendChild(el('div', 'inv-item good', 'Pesanan selesai! Terima kasih!'));
    return;
  }
  const have = state.harvest[order.crop];
  box.appendChild(el('div', 'inv-item', `Minta: ${order.qty}x ${crop.name} (punya ${have})`));
  box.appendChild(el('div', 'inv-item', `Hadiah: +${order.reward} koin`));
  const b = el('button', 'buy big', have >= order.qty ? 'Serahkan Pesanan' : 'Belum Cukup');
  b.disabled = have < order.qty;
  b.addEventListener('click', () => {
    fulfillOrder(state);
    renderAll();
  });
  box.appendChild(b);
}

function renderHeader() {
  $('coins').textContent = `🪙 ${state.coins} koin`;
  const season = seasonAt(state.day);
  $('daylabel').textContent = `${season.icon} Hari ${dayInSeason(state.day)} · Musim ${season.name} · Tahun ${yearAt(state.day)}`;
  $('endday').textContent = state.gameOver ? '🔄 Main Lagi' : '🌙 Akhiri Hari (N)';
  $('mutebtn').textContent = state.muted ? '🔇 Suara Mati' : '🔊 Suara Nyala';
  const msg = $('message');
  msg.textContent = state.message;
  msg.className = `message ${state.messageKind}`;
}

function renderAll() {
  renderHeader();
  renderCalendar();
  renderTools();
  renderInventory();
  renderShop();
  renderOrder();
}

$('endday').addEventListener('click', () => {
  if (state.gameOver) {
    restart(state);
  } else {
    endDay(state);
  }
  renderAll();
});
$('mutebtn').addEventListener('click', () => {
  state.muted = !state.muted;
  audio.setMuted(state.muted);
  renderAll();
});

canvas.addEventListener('mousemove', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * W;
  const y = ((e.clientY - r.top) / r.height) * H;
  state.mouse = { x, y, inside: true };
  const hit = plotAt(x, y);
  state.hover = hit ? hit.row * PLOT_COLS + hit.col : null;
  if (hit) state.cursor = state.hover;
});
canvas.addEventListener('mouseleave', () => {
  state.mouse.inside = false;
  state.hover = null;
});
canvas.addEventListener('click', (e) => {
  const r = canvas.getBoundingClientRect();
  const x = ((e.clientX - r.left) / r.width) * W;
  const y = ((e.clientY - r.top) / r.height) * H;
  const hit = plotAt(x, y);
  if (hit) {
    actOnPlot(state, hit.row * PLOT_COLS + hit.col);
    renderAll();
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === '1') state.tool = 'seed';
  else if (e.key === '2') state.tool = 'water';
  else if (e.key === '3') state.tool = 'harvest';
  else if (e.key === '4') state.tool = 'hoe';
  else if (e.key === 'n' || e.key === 'N') {
    if (state.gameOver) restart(state);
    else endDay(state);
  } else if (e.key === 'm' || e.key === 'M') {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
  } else if (e.key === 'r' || e.key === 'R') {
    restart(state);
  } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    moveCursor(-1, 0);
  } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    moveCursor(1, 0);
  } else if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
    moveCursor(0, -1);
  } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
    moveCursor(0, 1);
  } else if (e.key === ' ' || e.key === 'Enter') {
    e.preventDefault();
    actOnPlot(state, state.cursor);
  } else return;
  renderAll();
});

/** Geser kursor keyboard antar bedeng (tetap di dalam grid 6x4). */
function moveCursor(dc, dr) {
  const col = (state.cursor % PLOT_COLS) + dc;
  const row = Math.floor(state.cursor / PLOT_COLS) + dr;
  if (col < 0 || col >= PLOT_COLS || row < 0 || row >= PLOT_ROWS) return;
  state.cursor = row * PLOT_COLS + col;
  state.hover = state.cursor;
}

let last = performance.now();
function frame(now) {
  const time = now;
  drawBackground(ctx, W, H, state.day);
  for (let r = 0; r < PLOT_ROWS; r++) {
    for (let c = 0; c < PLOT_COLS; c++) {
      const idx = r * PLOT_COLS + c;
      drawPlot(ctx, plotRect(c, r), state.plots[idx], state.hover === idx, time);
    }
  }
  // Pak Beni di kiri bawah kebun, Bu Sari di kanan atas
  drawGardener(ctx, 60, H - 150, state.tool === 'water' || state.wateringAnim > 0, time);
  drawNeighbor(ctx, W - 90, 100, state.order && !state.order.done ? state.order : null, time, W);
  if (state.mouse.inside) {
    drawCursorCan(ctx, state.mouse.x, state.mouse.y, state.tool, state.wateringAnim > 0, time);
  }
  if (state.wateringAnim > 0) state.wateringAnim--;
  last = now;
  requestAnimationFrame(frame);
}

renderAll();
requestAnimationFrame(frame);
