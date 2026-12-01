// game.js — inti logika Kebun Warna Pak Beni.
// State kebun, alat (benih/siram/panen/cangkul), ganti hari, pesanan tetangga,
// toko benih, koin dan target musim. Tanpa jaringan, tanpa penyimpanan luar.
import { CROPS, CROP_ORDER, sellValue, isRipe } from './crops.js';
import { SEASONS, seasonAt, dayInSeason, seasonTarget, yearAt } from './seasons.js';
import * as audio from './audio.js';

export const TOOLS = ['seed', 'water', 'harvest', 'hoe'];
export const TOOL_NAMES = { seed: 'Benih', water: 'Siram', harvest: 'Panen', hoe: 'Cangkul' };

export function emptyPlot() {
  return { crop: null, age: 0, water: 0 };
}

export function newGame() {
  const plots = [];
  for (let i = 0; i < 24; i++) plots.push(emptyPlot());
  const seeds = {};
  const harvest = {};
  for (const id of CROP_ORDER) {
    seeds[id] = id === 'tomat' || id === 'wortel' ? 3 : 0;
    harvest[id] = 0;
  }
  return {
    day: 0,
    coins: 30,
    seasonCoins: 0,
    plots,
    seeds,
    harvest,
    selectedCrop: 'tomat',
    tool: 'seed',
    hover: null,
    cursor: 0,
    mouse: { x: 0, y: 0, inside: false },
    wateringAnim: 0,
    message: 'Selamat datang di Kebun Warna! Pilih benih, klik bedeng untuk menanam.',
    messageKind: 'info',
    order: null,
    orderTimer: 0,
    totalHarvested: 0,
    totalEarned: 0,
    seasonDone: false,
    gameOver: false,
    muted: false,
  };
}

/** Pesanan baru Bu Sari: tanaman acak + jumlah + hadiah koin. */
export function makeOrder(day) {
  const id = CROP_ORDER[(day * 7 + 3) % CROP_ORDER.length];
  const qty = 2 + (day % 3);
  return { crop: id, qty, reward: 25 + qty * 8, done: false };
}

export function setMessage(state, text, kind) {
  state.message = text;
  state.messageKind = kind || 'info';
}

/** Klik bedeng: tanam / siram / panen / cangkul sesuai alat aktif. */
export function actOnPlot(state, index) {
  const plot = state.plots[index];
  if (!plot) return;
  if (state.tool === 'seed') {
    if (plot.crop) {
      setMessage(state, 'Bedeng ini sudah ada tanaman. Cangkul dulu bila mau ganti.', 'warn');
      audio.playError();
      return;
    }
    const crop = CROPS[state.selectedCrop];
    if (state.seeds[state.selectedCrop] <= 0) {
      setMessage(state, `Benih ${crop.name} habis! Beli di Toko Benih.`, 'warn');
      audio.playError();
      return;
    }
    state.seeds[state.selectedCrop]--;
    plot.crop = state.selectedCrop;
    plot.age = 0;
    plot.water = 1;
    audio.playPlant();
    setMessage(state, `${crop.name} ditanam! Siram tiap hari biar cepat tumbuh.`, 'good');
  } else if (state.tool === 'water') {
    if (!plot.crop) {
      setMessage(state, 'Tidak ada tanaman di sini untuk disiram.', 'warn');
      audio.playError();
      return;
    }
    if (plot.water >= 2) {
      setMessage(state, 'Tanah ini sudah cukup basah.', 'warn');
      return;
    }
    plot.water = 2;
    state.wateringAnim = 18;
    audio.playWater();
    setMessage(state, 'Disiram! Tanaman tumbuh semalaman bila tanah basah.', 'good');
  } else if (state.tool === 'harvest') {
    if (!plot.crop) {
      setMessage(state, 'Tidak ada yang bisa dipanen di sini.', 'warn');
      audio.playError();
      return;
    }
    if (!isRipe(plot.crop, plot.age)) {
      const crop = CROPS[plot.crop];
      setMessage(state, `${crop.name} belum matang (${plot.age}/${crop.growDays} hari). Sabar ya!`, 'warn');
      audio.playError();
      return;
    }
    harvestPlot(state, index);
  } else if (state.tool === 'hoe') {
    if (!plot.crop) {
      setMessage(state, 'Bedeng ini sudah kosong.', 'warn');
      return;
    }
    const crop = CROPS[plot.crop];
    state.plots[index] = emptyPlot();
    audio.playPlant();
    setMessage(state, `${crop.name} dicabut. Bedeng siap ditanami lagi.`, 'info');
  }
}

/** Panen satu bedeng: masuk inventory, jual otomatis, cek pesanan Bu Sari. */
export function harvestPlot(state, index) {
  const plot = state.plots[index];
  const crop = CROPS[plot.crop];
  const season = seasonAt(state.day);
  const value = sellValue(plot.crop, season.id);
  state.harvest[plot.crop]++;
  state.totalHarvested++;
  state.coins += value;
  state.seasonCoins += value;
  state.totalEarned += value;
  state.plots[index] = emptyPlot();
  audio.playHarvest();
  audio.playCoin();
  let msg = `${crop.name} dipanen! +${value} koin.`;
  if (crop.bestSeason === season.id) msg += ' Bonus musim ganda!';
  setMessage(state, msg, 'good');
  checkOrder(state);
}

/** Bila hasil panen sudah cukup untuk pesanan Bu Sari, beri tahu pemain. */
export function checkOrder(state) {
  const order = state.order;
  if (!order || order.done) return;
  if (state.harvest[order.crop] >= order.qty) {
    setMessage(state, `Pesanan Bu Sari sudah cukup (${order.qty}x ${CROPS[order.crop].name})! Klik Serahkan Pesanan.`, 'good');
  }
}

/** Beli benih dari toko; gagal bila koin kurang. */
export function buySeeds(state, cropId, qty) {
  const crop = CROPS[cropId];
  const cost = crop.seedPrice * qty;
  if (state.coins < cost) {
    setMessage(state, `Koin kurang! ${qty}x ${crop.name} butuh ${cost} koin.`, 'warn');
    audio.playError();
    return false;
  }
  state.coins -= cost;
  state.seeds[cropId] += qty;
  audio.playCoin();
  setMessage(state, `Beli ${qty}x benih ${crop.name} (-${cost} koin).`, 'good');
  return true;
}

/** Serahkan hasil panen ke Bu Sari bila jumlahnya cukup. */
export function fulfillOrder(state) {
  const order = state.order;
  if (!order || order.done) return false;
  if (state.harvest[order.crop] < order.qty) {
    setMessage(state, `Butuh ${order.qty}x ${CROPS[order.crop].name} di inventory panen.`, 'warn');
    audio.playError();
    return false;
  }
  state.harvest[order.crop] -= order.qty;
  state.coins += order.reward;
  state.seasonCoins += order.reward;
  state.totalEarned += order.reward;
  order.done = true;
  audio.playCoin();
  setMessage(state, `Bu Sari senang! Pesanan selesai, +${order.reward} koin.`, 'good');
  return true;
}

/** Akhiri hari: tanaman berair tumbuh, tanah mengering, musim bisa berganti. */
export function endDay(state) {
  if (state.gameOver) return;
  const before = seasonAt(state.day);
  for (const plot of state.plots) {
    if (plot.crop && plot.water > 0) {
      plot.age++;
      plot.water--;
    } else if (plot.crop) {
      plot.water = 0;
    }
  }
  state.day++;
  const after = seasonAt(state.day);
  if (state.day % 7 === 0 || before.id !== after.id) {
    audio.playSeason();
  } else {
    audio.playDay();
  }
  // pesanan baru tiap 3 hari
  if (state.day % 3 === 0 || !state.order) {
    state.order = makeOrder(state.day);
  }
  const target = seasonTarget(state.day);
  const ripeCount = state.plots.filter((p) => p.crop && isRipe(p.crop, p.age)).length;
  if (before.id !== after.id) {
    const met = state.seasonCoins >= before.target;
    setMessage(
      state,
      met
        ? `Musim ${before.name} selesai — target ${before.target} koin TERCAPAI! Kini musim ${after.name}.`
        : `Musim ${before.name} selesai — target ${before.target} koin belum tercapai (${state.seasonCoins}). Musim ${after.name} dimulai, target baru ${after.target}.`,
      met ? 'good' : 'warn',
    );
    state.seasonCoins = 0;
  } else {
    setMessage(
      state,
      `Hari ${dayInSeason(state.day)} musim ${after.name}. ${ripeCount} tanaman siap panen. Target musim: ${target} koin.`,
      'info',
    );
  }
  if (state.day >= 28) {
    state.gameOver = true;
    setMessage(
      state,
      `Setahun berkebun selesai! Total panen ${state.totalHarvested}, total koin ${state.totalEarned}. Main lagi dari awal ya!`,
      'good',
    );
  }
}

export function restart(state) {
  const fresh = newGame();
  Object.assign(state, fresh);
  setMessage(state, 'Kebun baru dimulai! Tanam benih pertamamu.', 'info');
}

/** State demo deterministik untuk screenshot (?scene=...). */
export function demoState(scene) {
  const state = newGame();
  state.coins = 186;
  state.seasonCoins = 96;
  if (scene === 'plant') {
    state.day = 0;
    state.message = 'Hari 1 musim Semi. Tanam benih Tomat dan Wortel di bedeng kosong!';
    state.order = { crop: 'tomat', qty: 3, reward: 49, done: false };
    state.seeds.tomat = 5;
    state.seeds.wortel = 4;
    state.seeds.stroberi = 2;
    state.plots[0] = { crop: 'tomat', age: 0, water: 1 };
    state.plots[1] = { crop: 'wortel', age: 0, water: 1 };
    state.plots[6] = { crop: 'tomat', age: 0, water: 0 };
    state.tool = 'seed';
    state.selectedCrop = 'stroberi';
  } else if (scene === 'grow') {
    state.day = 2;
    state.message = 'Hari 3 musim Semi. Siram bedeng yang kering biar tanaman terus tumbuh!';
    state.order = { crop: 'wortel', qty: 2, reward: 41, done: false };
    state.seeds.tomat = 2;
    state.seeds.wortel = 3;
    state.seeds.stroberi = 2;
    state.seeds.bunga = 3;
    state.harvest.wortel = 2;
    state.plots[0] = { crop: 'tomat', age: 2, water: 2 };
    state.plots[1] = { crop: 'tomat', age: 1, water: 0 };
    state.plots[2] = { crop: 'wortel', age: 2, water: 2 };
    state.plots[3] = { crop: 'stroberi', age: 1, water: 1 };
    state.plots[6] = { crop: 'wortel', age: 1, water: 0 };
    state.plots[7] = { crop: 'bunga', age: 2, water: 2 };
    state.plots[8] = { crop: 'tomat', age: 2, water: 1 };
    state.plots[13] = { crop: 'stroberi', age: 3, water: 1 };
    state.tool = 'water';
    state.wateringAnim = 12;
    state.hover = 1;
  } else if (scene === 'harvest') {
    state.day = 4;
    state.message = 'Hari 5 musim Semi. Banyak tanaman matang — panen dan jual semuanya!';
    state.order = { crop: 'stroberi', qty: 2, reward: 41, done: false };
    state.seeds.tomat = 4;
    state.seeds.wortel = 2;
    state.seeds.labu = 1;
    state.seeds.bunga = 2;
    state.harvest.tomat = 5;
    state.harvest.wortel = 4;
    state.harvest.stroberi = 3;
    state.harvest.bunga = 2;
    state.totalHarvested = 14;
    state.totalEarned = 212;
    state.plots[0] = { crop: 'tomat', age: 3, water: 1 };
    state.plots[1] = { crop: 'tomat', age: 3, water: 0 };
    state.plots[2] = { crop: 'wortel', age: 2, water: 1 };
    state.plots[3] = { crop: 'stroberi', age: 4, water: 2 };
    state.plots[6] = { crop: 'wortel', age: 2, water: 0 };
    state.plots[7] = { crop: 'bunga', age: 2, water: 1 };
    state.plots[8] = { crop: 'labu', age: 3, water: 1 };
    state.plots[9] = { crop: 'stroberi', age: 2, water: 1 };
    state.plots[12] = { crop: 'tomat', age: 1, water: 2 };
    state.plots[13] = { crop: 'bunga', age: 2, water: 2 };
    state.tool = 'harvest';
  } else if (scene === 'autumn') {
    state.day = 14;
    state.coins = 342;
    state.seasonCoins = 128;
    state.message = 'Hari 1 musim Gugur! Labu dan Kubis panen ganda musim ini.';
    state.order = { crop: 'labu', qty: 2, reward: 41, done: false };
    state.seeds.labu = 3;
    state.seeds.kubis = 4;
    state.seeds.tomat = 2;
    state.harvest.labu = 3;
    state.harvest.kubis = 4;
    state.harvest.tomat = 2;
    state.totalHarvested = 26;
    state.totalEarned = 418;
    state.plots[0] = { crop: 'labu', age: 5, water: 1 };
    state.plots[1] = { crop: 'kubis', age: 3, water: 2 };
    state.plots[2] = { crop: 'labu', age: 2, water: 1 };
    state.plots[3] = { crop: 'kubis', age: 1, water: 0 };
    state.plots[6] = { crop: 'tomat', age: 2, water: 1 };
    state.plots[7] = { crop: 'kubis', age: 3, water: 0 };
    state.plots[8] = { crop: 'labu', age: 4, water: 2 };
    state.plots[13] = { crop: 'kubis', age: 2, water: 1 };
    state.tool = 'water';
  } else {
    state.order = makeOrder(0);
  }
  return state;
}

export { SEASONS, seasonAt, dayInSeason, seasonTarget, yearAt };
