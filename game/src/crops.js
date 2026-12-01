// crops.js — definisi tanaman Kebun Warna Pak Beni.
// Setiap tanaman punya jadwal tumbuh sendiri, harga benih, harga jual,
// dan musim favorit yang memberi bonus panen. Semua nama dan angka asli.
export const CROPS = {
  tomat: {
    id: 'tomat',
    name: 'Tomat Ceria',
    seedPrice: 6,
    sellPrice: 18,
    growDays: 3,
    bestSeason: 'panas',
    stages: 4,
    colors: ['#7ec850', '#ff8a5c', '#e63946'],
    fruit: '#e63946',
    leaf: '#2a9d3a',
  },
  wortel: {
    id: 'wortel',
    name: 'Wortel Jingga',
    seedPrice: 4,
    sellPrice: 12,
    growDays: 2,
    bestSeason: 'semi',
    stages: 3,
    colors: ['#7ec850', '#ffb703', '#fb8500'],
    fruit: '#fb8500',
    leaf: '#2a9d3a',
  },
  stroberi: {
    id: 'stroberi',
    name: 'Stroberi Manis',
    seedPrice: 10,
    sellPrice: 30,
    growDays: 4,
    bestSeason: 'semi',
    stages: 4,
    colors: ['#7ec850', '#ff8fa3', '#ff0a54'],
    fruit: '#ff0a54',
    leaf: '#2a9d3a',
  },
  labu: {
    id: 'labu',
    name: 'Labu Kuning',
    seedPrice: 14,
    sellPrice: 45,
    growDays: 5,
    bestSeason: 'gugur',
    stages: 4,
    colors: ['#7ec850', '#ffd60a', '#ff9f1c'],
    fruit: '#ff9f1c',
    leaf: '#2a9d3a',
  },
  bunga: {
    id: 'bunga',
    name: 'Bunga Matahari',
    seedPrice: 8,
    sellPrice: 22,
    growDays: 2,
    bestSeason: 'panas',
    stages: 3,
    colors: ['#7ec850', '#ffd60a', '#ffb703'],
    fruit: '#ffd60a',
    leaf: '#2a9d3a',
  },
  kubis: {
    id: 'kubis',
    name: 'Kubis Hijau',
    seedPrice: 5,
    sellPrice: 15,
    growDays: 3,
    bestSeason: 'gugur',
    stages: 3,
    colors: ['#7ec850', '#90be6d', '#43aa8b'],
    fruit: '#43aa8b',
    leaf: '#2a9d3a',
  },
};

export const CROP_ORDER = ['tomat', 'wortel', 'stroberi', 'labu', 'bunga', 'kubis'];

/** Harga jual satu hasil panen; dua kali lipat bila musim sedang favoritnya. */
export function sellValue(cropId, seasonId) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  return crop.bestSeason === seasonId ? crop.sellPrice * 2 : crop.sellPrice;
}

/** Tahap tumbuh 0..stages-1 dari umur dalam hari. */
export function growthStage(cropId, ageDays) {
  const crop = CROPS[cropId];
  if (!crop) return 0;
  const ratio = Math.min(1, ageDays / crop.growDays);
  return Math.min(crop.stages - 1, Math.floor(ratio * crop.stages));
}

/** Benar bila tanaman sudah bisa dipanen. */
export function isRipe(cropId, ageDays) {
  const crop = CROPS[cropId];
  return !!crop && ageDays >= crop.growDays;
}
