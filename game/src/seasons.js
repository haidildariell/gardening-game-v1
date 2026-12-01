// seasons.js — kalender musim Kebun Warna Pak Beni.
// Setahun kebun = 4 musim, tiap musim 7 hari. Musim menentukan warna langit,
// tanaman bonus, dan target koin yang harus dicapai sebelum musim berganti.
export const SEASONS = [
  {
    id: 'semi',
    name: 'Semi',
    icon: '🌸',
    days: 7,
    target: 90,
    sky: '#aee9ff',
    grass: '#7ed957',
    soil: '#8b5a2b',
    tint: '#fff3f0',
  },
  {
    id: 'panas',
    name: 'Panas',
    icon: '☀️',
    days: 7,
    target: 140,
    sky: '#8fd8ff',
    grass: '#5ec24a',
    soil: '#7a4a22',
    tint: '#fff8e1',
  },
  {
    id: 'gugur',
    name: 'Gugur',
    icon: '🍂',
    days: 7,
    target: 180,
    sky: '#ffd9a0',
    grass: '#c9a227',
    soil: '#6e4423',
    tint: '#fff1d6',
  },
  {
    id: 'dingin',
    name: 'Dingin',
    icon: '❄️',
    days: 7,
    target: 220,
    sky: '#cfe8ff',
    grass: '#9ccb8e',
    soil: '#5d4037',
    tint: '#eef6ff',
  },
];

export const DAYS_PER_SEASON = 7;
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON;

/** Musim dari nomor hari absolut (0-based). */
export function seasonAt(day) {
  const index = Math.floor(day / DAYS_PER_SEASON) % SEASONS.length;
  return SEASONS[index];
}

/** Hari ke-berapa di dalam musim (1-based). */
export function dayInSeason(day) {
  return (day % DAYS_PER_SEASON) + 1;
}

/** Nomor musim (0-based) dari hari absolut. */
export function seasonIndexAt(day) {
  return Math.floor(day / DAYS_PER_SEASON) % SEASONS.length;
}

/** Tahun ke-berapa (1-based) dari hari absolut. */
export function yearAt(day) {
  return Math.floor(day / TOTAL_DAYS) + 1;
}

/** Target koin musim yang sedang berjalan. */
export function seasonTarget(day) {
  return seasonAt(day).target;
}

/** Daftar 7 hari untuk strip kalender musim berjalan. */
export function calendarStrip(day) {
  const season = seasonAt(day);
  const start = Math.floor(day / DAYS_PER_SEASON) * DAYS_PER_SEASON;
  const out = [];
  for (let i = 0; i < DAYS_PER_SEASON; i++) {
    out.push({
      day: start + i + 1,
      current: start + i === day,
      done: start + i < day,
      season: season.id,
    });
  }
  return out;
}
